-- MYREL security hardening
-- Public JB Edge Functions HMAC the client bucket key with the server-only
-- service-role secret before calling this function. Only service_role may call it.

create or replace function public.myrel_check_rate_limit(
  p_key text,
  p_limit integer,
  p_window_seconds integer
) returns boolean
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_hash text;
  v_now timestamptz := pg_catalog.clock_timestamp();
  v_started timestamptz;
  v_count integer;
begin
  if p_key is null or pg_catalog.length(p_key) < 1 or pg_catalog.length(p_key) > 500
     or p_limit is null or p_limit < 1 or p_limit > 1000
     or p_window_seconds is null or p_window_seconds < 1 or p_window_seconds > 86400 then
    return false;
  end if;

  v_hash := pg_catalog.md5(p_key);
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(v_hash, 0));

  select window_started_at, request_count
    into v_started, v_count
  from public.myrel_rate_limits
  where key_hash = v_hash
  for update;

  if not found then
    insert into public.myrel_rate_limits(key_hash, window_started_at, request_count)
    values (v_hash, v_now, 1);
    return true;
  end if;

  if v_started <= v_now - pg_catalog.make_interval(secs => p_window_seconds) then
    update public.myrel_rate_limits
      set window_started_at = v_now, request_count = 1
    where key_hash = v_hash;
    return true;
  end if;

  if v_count >= p_limit then
    return false;
  end if;

  update public.myrel_rate_limits
    set request_count = request_count + 1
  where key_hash = v_hash;

  if pg_catalog.mod(pg_catalog.txid_current(), 100) = 0 then
    delete from public.myrel_rate_limits
    where window_started_at < v_now - interval '2 days';
  end if;

  return true;
end;
$function$;

revoke all on function public.myrel_check_rate_limit(text, integer, integer) from public, anon, authenticated;
grant execute on function public.myrel_check_rate_limit(text, integer, integer) to service_role;

-- Keep the legacy shop-admin feature functional without SECURITY DEFINER.
-- The policy reveals only the caller's own membership row.
grant select (user_id) on public.toko_admins to authenticated;
drop policy if exists "MYREL admins can read own toko membership" on public.toko_admins;
create policy "MYREL admins can read own toko membership"
on public.toko_admins for select to authenticated
using (user_id = (select auth.uid()));

create or replace function public.toko_is_admin()
returns boolean
language sql
stable
security invoker
set search_path = ''
as $function$
  select exists (
    select 1
    from public.toko_admins
    where user_id = (select auth.uid())
  );
$function$;
revoke all on function public.toko_is_admin() from public;
grant execute on function public.toko_is_admin() to authenticated;
