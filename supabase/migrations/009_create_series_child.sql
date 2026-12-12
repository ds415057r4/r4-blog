begin;

create function public.create_series_child(p_root_id uuid, p_child_id uuid, p_post jsonb)
returns setof public.posts
language plpgsql
security definer
set search_path = ''
as $$
declare
  owner_id uuid := (select auth.uid());
  root_post public.posts;
  child_post public.posts;
  post_data public.posts;
  target_series_id uuid;
begin
  if not (select blog_private.is_owner()) then
    raise insufficient_privilege using message = 'Owner MFA is required to create a series child';
  end if;

  -- Serialize new children for this root, including the first series creation.
  select * into root_post from public.posts
  where id = p_root_id and author_id = owner_id
  for no key update;
  if not found then
    raise no_data_found using message = 'The root post does not exist';
  end if;

  select * into child_post from public.posts where id = p_child_id;
  if found then
    if child_post.author_id = owner_id and exists (
      select 1 from public.series_posts as episode
      join public.series as series on series.id = episode.series_id
      where series.root_post_id = p_root_id and episode.post_id = p_child_id
    ) then
      return next child_post;
      return;
    end if;
    raise unique_violation using message = 'The child post ID is already in use';
  end if;

  if exists (select 1 from public.series_posts where post_id = p_root_id) then
    raise invalid_parameter_value using message = 'A series child cannot be used as a root';
  end if;

  select id into target_series_id from public.series
  where root_post_id = p_root_id
  order by updated_at desc, id desc
  limit 1
  for update;
  if not found then
    insert into public.series (title, root_post_id)
    values (left(coalesce(
      nullif(btrim(root_post.title), ''),
      nullif(btrim(root_post.source_meta ->> 'title'), ''),
      nullif(btrim(root_post.source_meta ->> 'tweetText'), ''),
      '시리즈'
    ), 120), p_root_id)
    returning id into target_series_id;
  else
    update public.series set version = version + 1, updated_at = now()
    where id = target_series_id;
  end if;

  post_data := jsonb_populate_record(null::public.posts, p_post);
  insert into public.posts (
    id, author_id, title, slug, content, source_type, source_url, source_meta, tags, status
  ) values (
    p_child_id, owner_id, post_data.title, post_data.slug, post_data.content,
    post_data.source_type, post_data.source_url, post_data.source_meta, post_data.tags,
    post_data.status
  )
  returning * into child_post;

  insert into public.series_posts (series_id, post_id, position)
  select target_series_id, child_post.id, coalesce(max(position), 0) + 1
  from public.series_posts where series_id = target_series_id;

  return next child_post;
end;
$$;

revoke all on function public.create_series_child(uuid, uuid, jsonb) from public, anon, authenticated;
grant execute on function public.create_series_child(uuid, uuid, jsonb) to authenticated;
notify pgrst, 'reload schema';

commit;
