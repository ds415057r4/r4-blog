-- Grant table privileges required alongside RLS policies on public.posts
grant usage on schema public to anon, authenticated;
grant select on table public.posts to anon;
grant select, insert, update, delete on table public.posts to authenticated;
grant execute on function public.handle_posts_timestamps() to authenticated;
