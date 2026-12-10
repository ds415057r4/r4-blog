-- kdh-blog Initial Schema, Indexes, RLS Policies, and Storage Bucket Setup

create extension if not exists pg_trgm;

-- 1. Posts table
create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references auth.users(id) on delete cascade,
  title text,
  slug text unique,
  content text not null default '',
  source_type text not null check (source_type in ('text', 'youtube', 'twitter', 'github')),
  source_url text,
  source_meta jsonb not null default '{}'::jsonb,
  display_mode text not null default 'short' check (display_mode in ('short', 'long')),
  tags text[] not null default '{}',
  status text not null default 'published' check (status in ('draft', 'published')),
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint posts_text_requires_title check (
    source_type <> 'text' or (title is not null and length(trim(title)) > 0)
  )
);

-- 2. Indexes for timeline, source filtering, tags, and search
create index if not exists idx_posts_timeline
  on public.posts (status, published_at desc nulls last, created_at desc);

create index if not exists idx_posts_source_type
  on public.posts (source_type, published_at desc nulls last);

create index if not exists idx_posts_tags_gin
  on public.posts using gin (tags);

create index if not exists idx_posts_title_trgm
  on public.posts using gin (title gin_trgm_ops);

create index if not exists idx_posts_content_trgm
  on public.posts using gin (content gin_trgm_ops);

-- 3. Automatic updated_at and published_at triggers
create or replace function public.handle_posts_timestamps()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  if new.status = 'published' and new.published_at is null then
    new.published_at = now();
  end if;
  return new;
end;
$$;

drop trigger if exists trg_posts_timestamps on public.posts;
create trigger trg_posts_timestamps
before insert or update on public.posts
for each row
execute function public.handle_posts_timestamps();

-- 4. Schema / Table Grants & Row Level Security (RLS) for posts
grant usage on schema public to anon, authenticated;
grant select on table public.posts to anon;
grant select, insert, update, delete on table public.posts to authenticated;
grant execute on function public.handle_posts_timestamps() to authenticated;

alter table public.posts enable row level security;

drop policy if exists "Public can read published posts" on public.posts;
create policy "Public can read published posts"
  on public.posts
  for select
  to anon, authenticated
  using (status = 'published');

drop policy if exists "Owner can read own drafts" on public.posts;
create policy "Owner can read own drafts"
  on public.posts
  for select
  to authenticated
  using (auth.uid() = author_id);

drop policy if exists "Owner can insert posts" on public.posts;
create policy "Owner can insert posts"
  on public.posts
  for insert
  to authenticated
  with check (auth.uid() = author_id);

drop policy if exists "Owner can update own posts" on public.posts;
create policy "Owner can update own posts"
  on public.posts
  for update
  to authenticated
  using (auth.uid() = author_id)
  with check (auth.uid() = author_id);

drop policy if exists "Owner can delete own posts" on public.posts;
create policy "Owner can delete own posts"
  on public.posts
  for delete
  to authenticated
  using (auth.uid() = author_id);

-- 5. Storage bucket for markdown post images
insert into storage.buckets (id, name, public)
values ('post-images', 'post-images', true)
on conflict (id) do nothing;

drop policy if exists "Public can read post images" on storage.objects;
create policy "Public can read post images"
  on storage.objects
  for select
  to anon, authenticated
  using (bucket_id = 'post-images');

drop policy if exists "Owner can upload post images" on storage.objects;
create policy "Owner can upload post images"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'post-images'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

drop policy if exists "Owner can update own post images" on storage.objects;
create policy "Owner can update own post images"
  on storage.objects
  for update
  to authenticated
  using (
    bucket_id = 'post-images'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

drop policy if exists "Owner can delete own post images" on storage.objects;
create policy "Owner can delete own post images"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'post-images'
    and auth.uid()::text = (storage.foldername(name))[1]
  );
