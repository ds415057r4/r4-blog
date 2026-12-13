begin;

alter table public.posts drop constraint if exists posts_text_requires_title;
alter table public.posts add constraint posts_text_requires_title
  check (
    source_type <> 'text'
    or series_format is not distinct from 'short'
    or (title is not null and length(trim(title)) > 0)
  );

create or replace function public.create_series_child(
  p_root_id uuid, p_child_id uuid, p_post jsonb, p_series_format text
)
returns setof public.posts
language plpgsql
security definer
set search_path = ''
as $$
declare
  child public.posts;
  child_input jsonb := p_post;
begin
  if p_series_format is null or p_series_format not in ('short', 'long') then
    raise invalid_parameter_value using message = 'Invalid series episode format';
  end if;

  if p_series_format = 'short' then
    -- The base function inserts the post before adding its series membership.
    child_input := p_post || jsonb_build_object('title', '단문');
  end if;

  select * into strict child from public.create_series_child(p_root_id, p_child_id, child_input);
  if child.series_format is null then
    update public.posts
    set series_format = p_series_format,
        title = case when p_series_format = 'short' then null else child.title end
    where id = p_child_id and series_format is null
    returning * into child;
    if not found then
      select * into strict child from public.posts where id = p_child_id;
    end if;
  end if;

  return next child;
end;
$$;

notify pgrst, 'reload schema';
commit;
