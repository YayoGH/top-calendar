-- Lets a signed-in user delete their own account. The app never uses service_role, so this
-- function runs as its owner, but it takes no argument: it can only delete the caller.
-- Deleting the user cascades to their profile, calendars, events and tasks.
create function public.delete_own_account() returns void
language plpgsql security definer set search_path = '' as $$
begin
  delete from auth.users where id = auth.uid();
  if not found then
    raise exception 'no account to delete' using errcode = 'P0002';
  end if;
end $$;
revoke all on function public.delete_own_account() from public, anon;
grant execute on function public.delete_own_account() to authenticated;
