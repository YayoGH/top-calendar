-- Every row belongs to one user. RLS is the authority; the app never uses service_role.

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null default '' check (char_length(display_name) <= 120),
  created_at timestamptz not null default now()
);

create table public.calendars (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  color text not null check (color in ('cobalt', 'teal', 'plum', 'amber', 'rose')),
  created_at timestamptz not null default now(),
  unique (id, user_id)
);
create index calendars_user_id_idx on public.calendars (user_id);

create table public.events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  calendar_id uuid not null,
  title text not null check (char_length(title) between 1 and 200),
  description text not null default '' check (char_length(description) <= 5000),
  location text not null default '' check (char_length(location) <= 300),
  -- Timed events use an instant plus IANA zone; all-day events use inclusive dates.
  starts_at timestamptz,
  ends_at timestamptz,
  timezone text,
  start_date date,
  end_date date,
  rrule text check (rrule ~ '^FREQ=(DAILY|WEEKLY|MONTHLY);INTERVAL=[1-9][0-9]?$'),
  recurrence_until date,
  -- Occurrences removed from the series, as dates in the event's own zone.
  excluded_dates date[] not null default '{}',
  reminder_minutes integer check (reminder_minutes between 0 and 1440),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- The composite key stops an event from pointing at another user's calendar.
  foreign key (calendar_id, user_id) references public.calendars (id, user_id) on delete cascade,
  constraint events_when_check check (
    (starts_at is not null and ends_at is not null and timezone is not null
      and start_date is null and end_date is null and ends_at > starts_at)
    or
    (starts_at is null and ends_at is null and timezone is null
      and start_date is not null and end_date is not null and end_date >= start_date)
  ),
  constraint events_until_check check (recurrence_until is null or rrule is not null)
);
create index events_user_starts_at_idx on public.events (user_id, starts_at);
create index events_user_start_date_idx on public.events (user_id, start_date);
create index events_calendar_idx on public.events (calendar_id, user_id);

create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 200),
  -- Due dates are floating local time: "Friday at 9" stays so when the user travels.
  due_date date,
  due_time time,
  reminder_minutes integer check (reminder_minutes between 0 and 1440),
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint tasks_time_needs_date check (due_time is null or due_date is not null),
  constraint tasks_reminder_needs_time check (reminder_minutes is null or due_time is not null)
);
create index tasks_user_due_idx on public.tasks (user_id, due_date);

create function public.set_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;
create trigger events_updated_at before update on public.events
  for each row execute function public.set_updated_at();
create trigger tasks_updated_at before update on public.tasks
  for each row execute function public.set_updated_at();

-- A new account starts with a profile and one calendar.
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, left(coalesce(new.raw_user_meta_data ->> 'full_name', ''), 120));
  insert into public.calendars (user_id, name, color) values (new.id, 'Personal', 'cobalt');
  return new;
end $$;
revoke all on function public.handle_new_user() from public, anon, authenticated;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

alter table public.profiles enable row level security;
alter table public.calendars enable row level security;
alter table public.events enable row level security;
alter table public.tasks enable row level security;

revoke all on public.profiles, public.calendars, public.events, public.tasks from anon, authenticated;
grant select, update on public.profiles to authenticated;
grant select, insert, update, delete on public.calendars, public.events, public.tasks to authenticated;

create policy "own profile: read" on public.profiles for select to authenticated
  using ((select auth.uid()) = id);
create policy "own profile: update" on public.profiles for update to authenticated
  using ((select auth.uid()) = id) with check ((select auth.uid()) = id);
create policy "own calendars" on public.calendars for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "own events" on public.events for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "own tasks" on public.tasks for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- Both functions run as the caller, so RLS still applies.
create function public.exclude_event_occurrence(p_event_id uuid, p_date date) returns void
language plpgsql security invoker set search_path = '' as $$
begin
  update public.events
  set excluded_dates = array_append(array_remove(excluded_dates, p_date), p_date)
  where id = p_event_id and rrule is not null;
  if not found then
    raise exception 'recurring event not found' using errcode = 'P0002';
  end if;
end $$;

-- Swaps one occurrence for a standalone event, atomically.
create function public.replace_event_occurrence(p_event_id uuid, p_date date, p_event jsonb) returns void
language plpgsql security invoker set search_path = '' as $$
begin
  perform public.exclude_event_occurrence(p_event_id, p_date);
  insert into public.events (calendar_id, title, description, location, starts_at, ends_at,
    timezone, start_date, end_date, reminder_minutes)
  select e.calendar_id, e.title, e.description, e.location, e.starts_at, e.ends_at,
    e.timezone, e.start_date, e.end_date, e.reminder_minutes
  from jsonb_populate_record(null::public.events, p_event) as e;
end $$;
revoke all on function public.exclude_event_occurrence(uuid, date) from public, anon;
revoke all on function public.replace_event_occurrence(uuid, date, jsonb) from public, anon;
grant execute on function public.exclude_event_occurrence(uuid, date) to authenticated;
grant execute on function public.replace_event_occurrence(uuid, date, jsonb) to authenticated;
