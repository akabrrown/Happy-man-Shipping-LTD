-- =====================================================================
-- 0003_customer_portal_auth.sql
-- Automatic profile + customer provisioning on Supabase Auth signup/verify,
-- guest quote/booking/shipment claiming by verified email, and portal RLS.
-- =====================================================================

create or replace function public.handle_auth_user_sync()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_full_name text;
  v_phone text;
  v_customer_id uuid;
  v_guest record;
begin
  v_full_name := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
    nullif(split_part(coalesce(new.email, ''), '@', 1), ''),
    'Customer'
  );
  v_phone := nullif(trim(coalesce(new.phone, new.raw_user_meta_data ->> 'phone', '')), '');

  -- 1. Upsert profile without downgrading staff accounts
  insert into public.profiles (id, kind, full_name, phone, email, last_seen_at)
  values (new.id, 'customer', v_full_name, v_phone, new.email, now())
  on conflict (id) do update
    set email = coalesce(excluded.email, public.profiles.email),
        phone = coalesce(public.profiles.phone, excluded.phone),
        last_seen_at = now();

  -- 2. Ensure registered customer record exists for non-staff or portal users
  select id into v_customer_id
    from public.customers
   where profile_id = new.id
   limit 1;

  if v_customer_id is null then
    insert into public.customers (profile_id, kind, full_name, phone, email)
    values (new.id, 'registered', v_full_name, v_phone, new.email)
    returning id into v_customer_id;
  else
    update public.customers
       set kind = 'registered',
           email = coalesce(new.email, email)
     where id = v_customer_id;
  end if;

  -- 3. Claim unlinked guest records matching verified email
  if new.email is not null and new.email_confirmed_at is not null then
    for v_guest in
      select id
        from public.customers
       where profile_id is null
         and anonymised_at is null
         and id <> v_customer_id
         and lower(email) = lower(new.email)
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

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert or update of email, email_confirmed_at, raw_user_meta_data
  on auth.users
  for each row
  execute function public.handle_auth_user_sync();

-- Allow authenticated customers to update their own non-role profile fields, customer row, and submit data requests
drop policy if exists profiles_self_update on public.profiles;
create policy profiles_self_update on public.profiles
  for update
  using (id = auth.uid())
  with check (id = auth.uid() and kind = (select p.kind from public.profiles p where p.id = auth.uid()));

drop policy if exists customers_own_update on public.customers;
create policy customers_own_update on public.customers
  for update
  using (id in (select public.my_customer_ids()))
  with check (id in (select public.my_customer_ids()));

drop policy if exists data_requests_own_insert on public.data_requests;
create policy data_requests_own_insert on public.data_requests
  for insert
  with check (customer_id in (select public.my_customer_ids()));
