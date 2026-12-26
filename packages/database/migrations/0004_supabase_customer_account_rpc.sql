-- =====================================================================
-- 0004_supabase_customer_account_rpc.sql
-- Supabase-compatible RPC used by the web app to ensure a signed-in user
-- has profile + customer rows and to claim guest records by verified email.
-- =====================================================================

create or replace function public.ensure_customer_account(p_phone text default null)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user auth.users%rowtype;
  v_full_name text;
  v_phone text;
  v_customer_id uuid;
  v_guest record;
begin
  select * into v_user from auth.users where id = auth.uid();
  if not found then
    raise exception 'not_authenticated';
  end if;

  v_full_name := coalesce(
    nullif(trim(v_user.raw_user_meta_data ->> 'full_name'), ''),
    nullif(split_part(coalesce(v_user.email, ''), '@', 1), ''),
    'Customer'
  );
  v_phone := nullif(trim(coalesce(p_phone, v_user.phone, v_user.raw_user_meta_data ->> 'phone', '')), '');

  insert into public.profiles (id, kind, full_name, phone, email, last_seen_at)
  values (v_user.id, 'customer', v_full_name, v_phone, v_user.email, now())
  on conflict (id) do update
    set email = coalesce(excluded.email, public.profiles.email),
        phone = coalesce(public.profiles.phone, excluded.phone),
        full_name = case
          when public.profiles.full_name is null or btrim(public.profiles.full_name) = '' then excluded.full_name
          else public.profiles.full_name
        end,
        last_seen_at = now();

  select id into v_customer_id
    from public.customers
   where profile_id = v_user.id
   limit 1;

  if v_customer_id is null then
    insert into public.customers (profile_id, kind, full_name, phone, email)
    values (v_user.id, 'registered', v_full_name, v_phone, v_user.email)
    returning id into v_customer_id;
  else
    update public.customers
       set kind = 'registered',
           email = coalesce(v_user.email, email),
           phone = coalesce(phone, v_phone)
     where id = v_customer_id;
  end if;

  if v_user.email is not null and v_user.email_confirmed_at is not null then
    for v_guest in
      select id
        from public.customers
       where profile_id is null
         and anonymised_at is null
         and id <> v_customer_id
         and lower(email) = lower(v_user.email)
    loop
      update public.quotes set customer_id = v_customer_id where customer_id = v_guest.id;
      update public.bookings set customer_id = v_customer_id where customer_id = v_guest.id;
      update public.shipments set customer_id = v_customer_id where customer_id = v_guest.id;
      update public.invoices set customer_id = v_customer_id where customer_id = v_guest.id;
      update public.recipients set customer_id = v_customer_id where customer_id = v_guest.id;
      update public.addresses set customer_id = v_customer_id where customer_id = v_guest.id;
      update public.tickets set customer_id = v_customer_id where customer_id = v_guest.id;
      update public.consents set customer_id = v_customer_id where customer_id = v_guest.id;
      update public.terms_acceptances set customer_id = v_customer_id where customer_id = v_guest.id;
      update public.notification_outbox set customer_id = v_customer_id where customer_id = v_guest.id;
      update public.data_requests set customer_id = v_customer_id where customer_id = v_guest.id;
      delete from public.customers where id = v_guest.id;
    end loop;
  end if;

  return v_customer_id;
end;
$$;

revoke all on function public.ensure_customer_account(text) from public;
grant execute on function public.ensure_customer_account(text) to authenticated;
