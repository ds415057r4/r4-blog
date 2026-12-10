begin;

-- The existing post and image policies use this check for private owner access.
create or replace function blog_private.is_owner()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((select auth.jwt()) ->> 'aal' = 'aal2', false)
    and exists (
      select 1 from blog_private.owner_account
      where user_id = (select auth.uid())
    );
$$;

commit;
