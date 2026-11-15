-- Free instant notifications through the ntfy app (iPhone and Android), alongside Expo push.
-- Run once in Supabase → SQL Editor. Running it again does no harm.

-- Each person gets a random, unguessable ntfy topic. Anyone who knows a topic name can read it,
-- so it is generated here and never editable from the app.
alter table public.profiles add column if not exists ntfy_topic text not null
  default 'huddle-' || replace(gen_random_uuid()::text, '-', '');

-- Send to ntfy (if the person has a topic) and to Expo push (if their phone registered a token).
create or replace function public.push(p_user uuid, p_title text, p_body text, p_data jsonb) returns void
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
create or replace function public.send_test_notification() returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Not signed in'; end if;
  perform public.push(auth.uid(), 'Huddle test 🔔', 'Notifications are working on this phone.', '{}'::jsonb);
end $$;
revoke execute on function public.send_test_notification from public, anon;
grant execute on function public.send_test_notification to authenticated;
