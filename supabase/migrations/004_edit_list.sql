-- Lets the person who made a list edit it after sending: title, and items (add, remove, rename, reorder).
-- Run once in Supabase → SQL Editor. Running it again does no harm. Existing lists and items are untouched.
--
-- p_items is the list's items in their new order: [{"id": "<uuid>" | null, "text": "..."}].
-- Items with an id keep their ticked state; items left out are deleted; items without an id are added.
-- Security definer because the items policy stops anyone writing a row someone else ticked off,
-- and renaming such an item is part of editing. The checks below allow only the list's creator.
create or replace function public.edit_list(p_list uuid, p_title text, p_items jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare l public.lists;
begin
  if auth.uid() is null then raise exception 'Not signed in'; end if;
  select * into l from public.lists where id = p_list and family_id = public.my_family();
  if l.id is null then raise exception 'List not found'; end if;
  if l.created_by <> auth.uid() then raise exception 'Only the person who made this list can edit it'; end if;
  if jsonb_typeof(p_items) <> 'array' then raise exception 'Items must be a list'; end if;
  if not exists (select 1 from jsonb_array_elements(p_items) e where trim(e->>'text') <> '') then
    raise exception 'A list needs at least one item';
  end if;

  update public.lists set title = trim(p_title) where id = p_list;

  delete from public.items i
    where i.list_id = p_list
      and not exists (select 1 from (select nullif(e->>'id', '')::uuid as id, trim(e->>'text') as text, ord::int as ord
          from jsonb_array_elements(p_items) with ordinality as u(e, ord) where trim(e->>'text') <> '') r where r.id = i.id);

  update public.items i set text = r.text, position = r.ord
    from (select nullif(e->>'id', '')::uuid as id, trim(e->>'text') as text, ord::int as ord
          from jsonb_array_elements(p_items) with ordinality as u(e, ord) where trim(e->>'text') <> '') r
    where i.id = r.id and i.list_id = p_list;

  -- Rows with an unknown id (deleted meanwhile, or from another list) are added as new items.
  insert into public.items (list_id, text, position)
    select p_list, r.text, r.ord from (select nullif(e->>'id', '')::uuid as id, trim(e->>'text') as text, ord::int as ord
          from jsonb_array_elements(p_items) with ordinality as u(e, ord) where trim(e->>'text') <> '') r
    where r.id is null
       or not exists (select 1 from public.items i where i.id = r.id and i.list_id = p_list);
end $$;

revoke execute on function public.edit_list from public, anon;
grant execute on function public.edit_list to authenticated;
