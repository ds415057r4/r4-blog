begin;

create schema if not exists blog_private;
revoke all on schema blog_private from public, anon, authenticated;
grant usage on schema blog_private to anon, authenticated;

-- Register the blog owner's Auth user ID in the SQL Editor. With no row,
-- even a signed-in user cannot write posts or upload images.
create table blog_private.owner_account (
  singleton boolean primary key default true check (singleton),
  user_id uuid not null references auth.users(id) on delete cascade
);
alter table blog_private.owner_account enable row level security;
revoke all on blog_private.owner_account from public, anon, authenticated;

create function blog_private.is_owner()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from blog_private.owner_account
    where user_id = (select auth.uid())
  );
$$;
revoke all on function blog_private.is_owner() from public, anon;
grant execute on function blog_private.is_owner() to authenticated;

drop policy if exists "Owner can read own drafts" on public.posts;
create policy "Owner can read own drafts" on public.posts
  for select to authenticated
  using ((select blog_private.is_owner()) and author_id = (select auth.uid()));

drop policy if exists "Owner can insert posts" on public.posts;
create policy "Owner can insert posts" on public.posts
  for insert to authenticated
  with check ((select blog_private.is_owner()) and author_id = (select auth.uid()));

drop policy if exists "Owner can update own posts" on public.posts;
create policy "Owner can update own posts" on public.posts
  for update to authenticated
  using ((select blog_private.is_owner()) and author_id = (select auth.uid()))
  with check ((select blog_private.is_owner()) and author_id = (select auth.uid()));

drop policy if exists "Owner can delete own posts" on public.posts;
create policy "Owner can delete own posts" on public.posts
  for delete to authenticated
  using ((select blog_private.is_owner()) and author_id = (select auth.uid()));

-- Both current app links and legacy Storage URLs refer to the same object keys.
create function blog_private.post_image_paths(markdown text)
returns text[]
language sql
immutable
set search_path = ''
as $$
  select coalesce(array_agg(distinct match[1]), '{}')
  from regexp_matches(
    markdown,
    '(?:/api/post-images/|/storage/v1/object/public/post-images/)([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/[A-Za-z0-9_-]+\.[A-Za-z0-9]+)(?![A-Za-z0-9_./%-])',
    'g'
  ) as match;
$$;
revoke all on function blog_private.post_image_paths(text) from public;
grant execute on function blog_private.post_image_paths(text) to anon, authenticated;

create index idx_posts_published_image_paths
  on public.posts using gin (blog_private.post_image_paths(content))
  where status = 'published';

update storage.buckets set public = false where id = 'post-images';

drop policy if exists "Public can read post images" on storage.objects;
create policy "Readers can download published post images" on storage.objects
  for select to anon, authenticated
  using (
    bucket_id = 'post-images'
    and storage.allow_only_operation('object.get_authenticated')
    and exists (
      select 1 from public.posts as post
      where post.status = 'published'
        and post.author_id::text = split_part(storage.objects.name, '/', 1)
        and blog_private.post_image_paths(post.content) @> array[storage.objects.name]
    )
  );

create policy "Owner can read own post images" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'post-images' and (select blog_private.is_owner())
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "Owner can upload post images" on storage.objects;
create policy "Owner can upload post images" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'post-images' and (select blog_private.is_owner())
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "Owner can update own post images" on storage.objects;
create policy "Owner can update own post images" on storage.objects
  for update to authenticated
  using (
    bucket_id = 'post-images' and (select blog_private.is_owner())
    and (storage.foldername(name))[1] = (select auth.uid())::text
  )
  with check (
    bucket_id = 'post-images' and (select blog_private.is_owner())
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "Owner can delete own post images" on storage.objects;
create policy "Owner can delete own post images" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'post-images' and (select blog_private.is_owner())
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

commit;
