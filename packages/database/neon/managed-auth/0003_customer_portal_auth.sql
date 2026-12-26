-- Customer portal support for Neon Managed Auth.
-- Managed Auth owns neon_auth.user and does not allow app triggers, so provisioning
-- runs through a narrowly scoped function that can only act on auth.uid().

create or replace function public.ensure_neon_customer_account(p_phone text default null)
returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_user_id uuid := auth.uid();
  v_name text;
  v_email text;
  v_verified boolean;
  v_customer_id uuid;
  v_guest record;
begin
  if v_user_id is null then
    raise exception 'Authentication required';
  end if;

  select u.name, u.email, u."emailVerified"
    into v_name, v_email, v_verified
    from neon_auth."user" u
   where u.id = v_user_id;

  if not found then
    raise exception 'Authenticated Neon user was not found';
  end if;

  v_name := coalesce(nullif(trim(v_name), ''), nullif(split_part(coalesce(v_email, ''), '@', 1), ''), 'Customer');

  insert into public.profiles (id, kind, full_name, phone, email, last_seen_at)
  values (v_user_id, 'customer', v_name, nullif(trim(coalesce(p_phone, '')), ''), v_email, now())
  on conflict (id) do update
    set email = coalesce(excluded.email, public.profiles.email),
        phone = coalesce(excluded.phone, public.profiles.phone),
        last_seen_at = now();

  select c.id into v_customer_id
    from public.customers c
   where c.profile_id = v_user_id
   limit 1;

  if v_customer_id is null then
    insert into public.customers (profile_id, kind, full_name, phone, email)
    values (v_user_id, 'registered', v_name, nullif(trim(coalesce(p_phone, '')), ''), v_email)
    returning id into v_customer_id;
  else
    update public.customers
       set kind = 'registered',
           email = coalesce(v_email, email),
           phone = coalesce(nullif(trim(coalesce(p_phone, '')), ''), phone)
     where id = v_customer_id;
  end if;

  if coalesce(v_verified, false) and v_email is not null then
    for v_guest in
      select c.id
        from public.customers c
       where c.profile_id is null
         and c.anonymised_at is null
         and c.id <> v_customer_id
         and lower(c.email) = lower(v_email)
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

revoke all on function public.ensure_neon_customer_account(text) from public, anonymous;
grant execute on function public.ensure_neon_customer_account(text) to authenticated;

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
