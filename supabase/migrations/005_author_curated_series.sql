begin;

create table public.series (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(btrim(title)) between 1 and 120),
  description text not null default '' check (char_length(description) <= 1200),
  version integer not null default 1 check (version > 0),
  updated_at timestamptz not null default now()
);

create table public.series_posts (
  series_id uuid not null references public.series(id) on delete cascade,
  post_id uuid not null references public.posts(id) on delete cascade,
  position integer not null check (position > 0),
  primary key (series_id, post_id),
  unique (series_id, position)
);

create index idx_series_posts_post on public.series_posts (post_id);
create index idx_series_recent on public.series (updated_at desc, id desc);

alter table public.series enable row level security;
alter table public.series_posts enable row level security;
revoke all on public.series, public.series_posts from public, anon, authenticated;
grant select on public.series, public.series_posts to anon, authenticated;

create policy "Readers can see published episodes" on public.series_posts
  for select to anon, authenticated
  using (exists (
    select 1 from public.posts as post
    where post.id = series_posts.post_id and post.status = 'published'
  ));

create policy "Readers can see series with published episodes" on public.series
  for select to anon, authenticated
  using (exists (
    select 1 from public.series_posts as episode
    join public.posts as post on post.id = episode.post_id
    where episode.series_id = series.id and post.status = 'published'
  ));

create policy "Owner can read all series" on public.series
  for select to authenticated
  using ((select blog_private.is_owner()));

create policy "Owner can read all series episodes" on public.series_posts
  for select to authenticated
  using ((select blog_private.is_owner()));

create function public.save_series(
  p_series_id uuid,
  p_expected_version integer,
  p_title text,
  p_description text,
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

  if cardinality(episode_ids) <> (
    select count(*) from public.posts where id = any(episode_ids) and author_id = owner_id
  ) then
    raise invalid_parameter_value using message = 'A series can only contain distinct posts by the owner';
  end if;

  if p_series_id is null then
    insert into public.series (title, description)
    values (btrim(p_title), coalesce(btrim(p_description), ''))
    returning id into saved_id;
  else
    update public.series
    set title = btrim(p_title), description = coalesce(btrim(p_description), ''),
        version = version + 1, updated_at = now()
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

revoke all on function public.save_series(uuid, integer, text, text, uuid[]) from public, anon, authenticated;
grant execute on function public.save_series(uuid, integer, text, text, uuid[]) to authenticated;

commit;
