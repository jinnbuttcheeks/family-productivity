-- Huddle database. Paste into Supabase → SQL Editor → Run (once, on a new project).
create extension if not exists pg_net;

-- ── Tables ────────────────────────────────────────────────────────────────
create table public.families (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 60),
  code text not null unique default upper(substr(md5(gen_random_uuid()::text), 1, 8)),
  created_at timestamptz not null default now()
);

create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  family_id uuid references public.families on delete set null,
  name text not null default '' check (char_length(name) <= 40),
  emoji text not null default '🦊' check (char_length(emoji) <= 8),
  color text not null default '#FF5A36' check (color ~ '^#[0-9A-Fa-f]{6}$'),
  push_token text,
  -- Random, unguessable ntfy topic (anyone who knows it can read it), never editable from the app.
  ntfy_topic text not null default 'huddle-' || replace(gen_random_uuid()::text, '-', ''),
  created_at timestamptz not null default now()
);

create table public.lists (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families on delete cascade,
  title text not null check (char_length(title) between 1 and 80),
  assigned_to uuid not null references public.profiles on delete cascade,
  created_by uuid not null default auth.uid() references public.profiles on delete cascade,
  created_at timestamptz not null default now()
);

create table public.items (
  id uuid primary key default gen_random_uuid(),
  list_id uuid not null references public.lists on delete cascade,
  text text not null check (char_length(text) between 1 and 200),
  position int not null default 0,
  done boolean not null default false,
  done_by uuid references public.profiles on delete set null,
  done_at timestamptz
);
create index on public.items (list_id);
create index on public.items (done_at) where done;

create table public.events (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families on delete cascade,
  title text not null check (char_length(title) between 1 and 80),
  date date not null,
  time time,
  end_time time,
  repeat text not null default 'none',
  repeat_until date,
  member_ids uuid[] not null default '{}',
  created_by uuid not null default auth.uid() references public.profiles on delete cascade,
  created_at timestamptz not null default now()
);
create index on public.events (family_id, date);


-- ── Row-level security: everyone sees only their own family ───────────────
create function public.my_family() returns uuid
language sql stable security definer set search_path = '' as $$
  select family_id from public.profiles where id = auth.uid()
$$;

alter table public.families enable row level security;
alter table public.profiles enable row level security;
alter table public.lists enable row level security;
alter table public.items enable row level security;
alter table public.events enable row level security;

create policy "read own family" on public.families for select using (id = public.my_family());

create policy "read family members" on public.profiles for select
  using (id = auth.uid() or family_id = public.my_family());
create policy "update self" on public.profiles for update using (id = auth.uid());
-- family_id only changes through create_family / join_family below.
revoke update on public.profiles from anon, authenticated;
grant update (name, emoji, color, push_token) on public.profiles to authenticated;

create policy "read family lists" on public.lists for select using (family_id = public.my_family());
create policy "send lists in family" on public.lists for insert with check (
  family_id = public.my_family() and created_by = auth.uid()
  and assigned_to in (select id from public.profiles where family_id = public.my_family())
);
create policy "sender or assignee deletes" on public.lists for delete
  using (family_id = public.my_family() and auth.uid() in (created_by, assigned_to));

create policy "family items" on public.items for all
  using (exists (select 1 from public.lists l where l.id = list_id and l.family_id = public.my_family()))
  with check (
    exists (select 1 from public.lists l where l.id = list_id and l.family_id = public.my_family())
    and (not done or done_by = auth.uid()) -- no ticking items off in someone else's name
  );

create policy "family events" on public.events for all
  using (family_id = public.my_family())
  with check (family_id = public.my_family());

-- ── RPCs ──────────────────────────────────────────────────────────────────
create function public.create_family(p_name text) returns void
language plpgsql security definer set search_path = '' as $$
declare fid uuid;
begin
  if auth.uid() is null then raise exception 'Not signed in'; end if;
  insert into public.families (name) values (trim(p_name)) returning id into fid;
  update public.profiles set family_id = fid where id = auth.uid();
end $$;

create function public.join_family(p_code text) returns void
language plpgsql security definer set search_path = '' as $$
declare fid uuid;
begin
  if auth.uid() is null then raise exception 'Not signed in'; end if;
  select id into fid from public.families where code = upper(trim(p_code));
  if fid is null then raise exception 'No family with that code'; end if;
  update public.profiles set family_id = fid where id = auth.uid();
end $$;

-- Atomic: list + items in one transaction, so the push below can count items.
create function public.send_list(p_title text, p_assigned_to uuid, p_items text[]) returns uuid
language plpgsql security invoker set search_path = '' as $$
declare lid uuid;
begin
  insert into public.lists (family_id, title, assigned_to)
    values (public.my_family(), trim(p_title), p_assigned_to) returning id into lid;
  insert into public.items (list_id, text, position)
    select lid, trim(t), ord from unnest(p_items) with ordinality as u(t, ord) where trim(t) <> '';
  return lid;
end $$;

revoke execute on function public.create_family, public.join_family, public.send_list from anon;

-- ── Notifications: ntfy app (free, iPhone + Android) and Expo Push, sent from the database ──
create function public.push(p_user uuid, p_title text, p_body text, p_data jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare tok text; topic text;
begin
  select push_token, ntfy_topic into tok, topic from public.profiles where id = p_user;
  if topic is not null then
    perform net.http_post(
      url := 'https://ntfy.sh',
      body := jsonb_build_object('topic', topic, 'title', p_title, 'message', p_body, 'priority', 4)
        || case when p_data ? 'listId'
             then jsonb_build_object('click', 'huddle://list/' || (p_data->>'listId')) else '{}' end,
      headers := '{"Content-Type": "application/json"}'::jsonb
    );
  end if;
  if tok is not null then
    perform net.http_post(
      url := 'https://exp.host/--/api/v2/push/send',
      body := jsonb_build_object('to', tok, 'title', p_title, 'body', p_body, 'sound', 'default', 'data', p_data),
      headers := '{"Content-Type": "application/json"}'::jsonb
    );
  end if;
end $$;
revoke execute on function public.push from public, anon, authenticated;

-- "Send me a test" button in the Family tab.
create function public.send_test_notification() returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Not signed in'; end if;
  perform public.push(auth.uid(), 'Huddle test 🔔', 'Notifications are working on this phone.', '{}'::jsonb);
end $$;
revoke execute on function public.send_test_notification from public, anon;
grant execute on function public.send_test_notification to authenticated;

-- "Mum sent you a to-do list"
create function public.on_list_sent() returns trigger
language plpgsql security definer set search_path = '' as $$
declare n int; sender text;
begin
  if new.assigned_to = new.created_by then return null; end if;
  select count(*) into n from public.items where list_id = new.id;
  select name into sender from public.profiles where id = new.created_by;
  perform public.push(new.assigned_to, sender || ' sent you a to-do list',
    new.title || ' · ' || n || case when n = 1 then ' item' else ' items' end,
    jsonb_build_object('listId', new.id));
  return null;
end $$;
-- Deferred to commit so send_list's items exist when we count them.
create constraint trigger list_sent after insert on public.lists
  deferrable initially deferred for each row execute function public.on_list_sent();

-- "Sam finished your list 🎉"
create function public.on_item_done() returns trigger
language plpgsql security definer set search_path = '' as $$
declare l public.lists; doer text;
begin
  if not new.done or old.done then return null; end if;
  if exists (select 1 from public.items where list_id = new.list_id and not done) then return null; end if;
  select * into l from public.lists where id = new.list_id;
  if l.created_by = new.done_by then return null; end if;
  select name into doer from public.profiles where id = new.done_by;
  perform public.push(l.created_by, doer || ' finished your list 🎉', l.title, jsonb_build_object('listId', l.id));
  return null;
end $$;
create trigger item_done after update of done on public.items
  for each row execute function public.on_item_done();

-- Profile row for every new account.
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, name) values (new.id, coalesce(left(new.raw_user_meta_data->>'name', 40), ''));
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ── Realtime: live updates on every phone ─────────────────────────────────
alter publication supabase_realtime add table public.profiles, public.lists, public.items, public.events;

-- ── Recurring events ──────────────────────────────────────────────────────
alter table public.events add constraint events_repeat_check
  check (repeat in ('none', 'daily', 'weekly', 'monthly', 'yearly'));
alter table public.events add constraint events_end_time_check
  check (end_time is null or (time is not null and end_time > time));
alter table public.events add constraint events_repeat_until_check
  check (repeat_until is null or repeat_until >= date);
