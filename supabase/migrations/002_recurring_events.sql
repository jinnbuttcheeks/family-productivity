-- Recurring events and end times. Run once in Supabase → SQL Editor if you ran schema.sql before this existed.
alter table public.events add column if not exists end_time time;
alter table public.events add column if not exists repeat text not null default 'none';
alter table public.events add column if not exists repeat_until date;

alter table public.events drop constraint if exists events_repeat_check;
alter table public.events add constraint events_repeat_check
  check (repeat in ('none', 'daily', 'weekly', 'monthly', 'yearly'));
alter table public.events drop constraint if exists events_end_time_check;
alter table public.events add constraint events_end_time_check
  check (end_time is null or (time is not null and end_time > time));
alter table public.events drop constraint if exists events_repeat_until_check;
alter table public.events add constraint events_repeat_until_check
  check (repeat_until is null or repeat_until >= date);
