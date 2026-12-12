begin;

alter table public.posts add column series_format text
  check (series_format in ('short', 'long'));

create function blog_private.check_series_format()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.series_format is not null and not exists (
    select 1 from public.series_posts where post_id = new.id
  ) then
    raise invalid_parameter_value using message = 'Only a series episode can have a format';
  end if;
  return new;
end;
$$;
revoke all on function blog_private.check_series_format() from public, anon, authenticated;

create trigger trg_check_series_format
  before insert or update of series_format on public.posts
  for each row execute function blog_private.check_series_format();

create function public.create_series_child(
  p_root_id uuid, p_child_id uuid, p_post jsonb, p_series_format text
)
returns setof public.posts
language plpgsql
security definer
set search_path = ''
as $$
declare
  child public.posts;
begin
  if p_series_format is null or p_series_format not in ('short', 'long') then
    raise invalid_parameter_value using message = 'Invalid series episode format';
  end if;

  -- The existing function checks the owner, links the child, and serializes retries.
  select * into strict child from public.create_series_child(p_root_id, p_child_id, p_post);
  if child.series_format is null then
    update public.posts set series_format = p_series_format
    where id = p_child_id and series_format is null
    returning * into child;
    if not found then
      select * into strict child from public.posts where id = p_child_id;
    end if;
  end if;

  return next child;
end;
$$;

revoke all on function public.create_series_child(uuid, uuid, jsonb, text) from public, anon, authenticated;
grant execute on function public.create_series_child(uuid, uuid, jsonb, text) to authenticated;
notify pgrst, 'reload schema';

commit;
