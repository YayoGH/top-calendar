-- Demo visitors are Supabase anonymous users. They use the same RLS as everyone else;
-- this adds a size limit per demo and removes each one after a day.

create function public.limit_demo_rows() returns trigger
language plpgsql security invoker set search_path = '' as $$
declare
  total integer;
begin
  if coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) then
    -- One insert at a time per demo, so parallel requests cannot slip past the limit.
    perform pg_advisory_xact_lock(hashtextextended(auth.uid()::text, 0));
    -- RLS already narrows this count to the visitor's own rows.
    execute format('select count(*) from %I.%I', tg_table_schema, tg_table_name) into total;
    if total >= tg_argv[0]::integer then
      raise exception 'demo limit reached' using errcode = 'TP001';
    end if;
  end if;
  return new;
end $$;
revoke all on function public.limit_demo_rows() from public, anon, authenticated;

create trigger calendars_demo_limit before insert on public.calendars
  for each row execute function public.limit_demo_rows('10');
create trigger events_demo_limit before insert on public.events
  for each row execute function public.limit_demo_rows('100');
create trigger tasks_demo_limit before insert on public.tasks
  for each row execute function public.limit_demo_rows('100');

create extension if not exists pg_cron;
-- Deleting the user cascades to everything they created.
select cron.schedule(
  'delete-old-demos',
  '17 * * * *',
  $$delete from auth.users where is_anonymous and created_at < now() - interval '24 hours'$$
);
