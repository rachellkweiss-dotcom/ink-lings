-- Apply to the Ink-lings database only BEFORE deploying send-prompts.
-- Copied from docs/inklings-dst-migration-review.sql. BEGIN/COMMIT omitted so
-- the Supabase migration runner can wrap this file in its own transaction.
create table public.regular_prompt_delivery_slots (
  user_id uuid not null references auth.users(id) on delete cascade,
  local_date date not null,
  claimed_at timestamptz not null default now(),
  primary key (user_id, local_date)
);
alter table public.regular_prompt_delivery_slots enable row level security;
revoke all on public.regular_prompt_delivery_slots from public, anon, authenticated;
grant select, insert on public.regular_prompt_delivery_slots to service_role;

-- A claimed slot stays claimed after success, failure or an uncertain timeout.
-- This favors no duplicate outbound sends. An uncertain claim needs operator review.
create or replace function public.claim_regular_prompt_slot(
  p_user_id uuid, p_local_date date, p_timezone text
) returns boolean
language plpgsql
security invoker
set search_path = ''
as $$
declare
  start_at timestamptz;
  end_at timestamptz;
  inserted integer;
begin
  if p_user_id is null or p_local_date is null or p_timezone is null
    or not exists (select 1 from pg_catalog.pg_timezone_names where name=p_timezone)
    or not exists (select 1 from public.user_preferences
        where user_id=p_user_id and timezone=p_timezone)
    or p_local_date <> (now() at time zone p_timezone)::date then
    raise exception 'Invalid regular prompt slot';
  end if;
  -- Exact local-day boundaries, including 23/25-hour DST transition days.
  start_at := p_local_date::timestamp at time zone p_timezone;
  end_at := (p_local_date + 1)::timestamp at time zone p_timezone;
  -- Handle a prior successful send by the old sender on cutover day.
  -- A dedicated gratitude prompt does not consume the regular slot.
  if exists (select 1 from public.prompt_history h
      where h.user_id=p_user_id and h.category_id <> '2026-gratitude'
      and h.sent_at >= start_at and h.sent_at < end_at) then
    return false;
  end if;
  insert into public.regular_prompt_delivery_slots(user_id, local_date)
    values (p_user_id,p_local_date)
    on conflict (user_id,local_date) do nothing;
  get diagnostics inserted = row_count;
  return inserted=1;
end;
$$;
revoke all on function public.claim_regular_prompt_slot(uuid,date,text) from public,anon,authenticated;
grant execute on function public.claim_regular_prompt_slot(uuid,date,text) to service_role;

-- Keep the old compatibility field for any legacy read-only consumer.
-- It represents the requested hour on the next *local* day at time of a
-- preference edit, not a permanent UTC scheduling rule. No preference rewrite.
create or replace function public.calculate_notification_time_utc()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
declare
  local_day date;
begin
  local_day := (now() at time zone NEW.timezone)::date + 1;
  NEW.notification_time_utc :=
    ((local_day + NEW.notification_time::time) at time zone NEW.timezone) at time zone 'UTC';
  return NEW;
end;
$$;
