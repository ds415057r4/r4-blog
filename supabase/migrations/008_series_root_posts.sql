begin;

alter table public.series
  add column root_post_id uuid references public.posts(id) on delete set null;

with first_episodes as (
  select distinct on (series_id) series_id, post_id
  from public.series_posts
  order by series_id, position
)
update public.series as series
set root_post_id = first_episodes.post_id
from first_episodes
where series.id = first_episodes.series_id;

delete from public.series_posts as episode
using public.series as series
where episode.series_id = series.id and episode.post_id = series.root_post_id;

create index idx_series_root_post on public.series (root_post_id);

drop policy "Readers can see series with published episodes" on public.series;
create policy "Readers can see series with a published root" on public.series
  for select to anon, authenticated
  using (exists (
    select 1 from public.posts as post
    where post.id = series.root_post_id and post.status = 'published'
  ));

drop policy "Readers can see published episodes" on public.series_posts;
create policy "Readers can see published episodes in public series" on public.series_posts
  for select to anon, authenticated
  using (
    exists (
      select 1 from public.series as series where series.id = series_posts.series_id
    )
    and exists (
      select 1 from public.posts as post
      where post.id = series_posts.post_id and post.status = 'published'
    )
  );

drop function public.save_series(uuid, integer, text, text, uuid[]);

create function public.save_series(
  p_series_id uuid,
  p_expected_version integer,
  p_title text,
  p_description text,
  p_root_post_id uuid,
  p_post_ids uuid[]
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  saved_id uuid;
  owner_id uuid := (select auth.uid());
  episode_ids uuid[] := coalesce(p_post_ids, '{}'::uuid[]);
begin
  if not (select blog_private.is_owner()) then
    raise insufficient_privilege using message = 'Owner MFA is required to edit a series';
  end if;

  if not exists (
    select 1 from public.posts where id = p_root_post_id and author_id = owner_id
  ) or p_root_post_id = any(episode_ids) then
    raise invalid_parameter_value using message = 'The root must be an owner post distinct from the episodes';
  end if;

  if cardinality(episode_ids) <> (
    select count(*) from public.posts where id = any(episode_ids) and author_id = owner_id
  ) then
    raise invalid_parameter_value using message = 'A series can only contain distinct posts by the owner';
  end if;

  if p_series_id is null then
    insert into public.series (title, description, root_post_id)
    values (btrim(p_title), coalesce(btrim(p_description), ''), p_root_post_id)
    returning id into saved_id;
  else
    update public.series
    set title = btrim(p_title), description = coalesce(btrim(p_description), ''),
        root_post_id = p_root_post_id, version = version + 1, updated_at = now()
    where id = p_series_id and version = p_expected_version
    returning id into saved_id;

    if not found then
      raise serialization_failure using message = 'Series was changed by another request';
    end if;

    delete from public.series_posts where series_id = saved_id;
  end if;

  insert into public.series_posts (series_id, post_id, position)
  select saved_id, episode.post_id, episode.position::integer
  from unnest(episode_ids) with ordinality as episode(post_id, position);

  return saved_id;
end;
$$;

revoke all on function public.save_series(uuid, integer, text, text, uuid, uuid[]) from public, anon, authenticated;
grant execute on function public.save_series(uuid, integer, text, text, uuid, uuid[]) to authenticated;

notify pgrst, 'reload schema';
commit;
