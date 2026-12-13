begin;

alter table public.posts drop constraint if exists posts_source_type_check;
alter table public.posts add constraint posts_source_type_check
  check (source_type in ('text', 'youtube', 'twitter', 'github', 'image'));
alter table public.posts add constraint posts_image_requires_upload
  check (source_type <> 'image' or cardinality(blog_private.post_image_paths(content)) > 0);

notify pgrst, 'reload schema';
commit;
