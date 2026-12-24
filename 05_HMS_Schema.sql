-- =====================================================================
-- Happy Men Shipping Platform - Backend schema (PostgreSQL / Supabase)
-- Document 05 companion. Version 1.0, December 2026.
-- Apply in order. Designed for Supabase (auth.users, auth.uid()).
-- Money is stored as integer minor units (pence / pesewas) + currency.
-- =====================================================================

create extension if not exists pgcrypto with schema extensions;
create extension if not exists pg_trgm with schema extensions;

-- ---------------------------------------------------------------------
-- 1. Enumerations
-- ---------------------------------------------------------------------
create type app_role as enum ('super_admin','ops_manager','uk_warehouse','gh_warehouse','rider','support','finance');
create type freight_mode as enum ('air','sea','undecided');
create type currency_code as enum ('GBP','GHS');
create type quote_status as enum ('new','in_review','awaiting_approval','sent','accepted','rejected','expired','converted');
create type booking_status as enum ('submitted','returned','approved','cancelled');
create type collection_method as enum ('dropoff','pickup');
create type delivery_method as enum ('home_delivery','branch_pickup');
create type shipment_status as enum ('booking_received','received_uk','inspected','dispatched','in_transit','arrived_gh','customs_clearance','ready_for_collection','out_for_delivery','delivered','on_hold','delivery_failed','cancelled');
create type consignment_status as enum ('planned','loading','closed','dispatched','in_transit','arrived','completed','delayed');
create type delivery_status as enum ('assigned','out','delivered','failed','rescheduled','cancelled');
create type invoice_status as enum ('draft','issued','part_paid','paid','void');
create type payment_method as enum ('uk_bank_transfer','gh_bank_transfer','mobile_money','card','cash','online_gateway');
create type payment_status as enum ('pending','succeeded','failed','refunded','partially_refunded');
create type refund_status as enum ('requested','approved','declined','processed');
create type notification_channel as enum ('email','whatsapp','sms','in_app');
create type notification_status as enum ('queued','sending','sent','delivered','failed','skipped');
create type ticket_status as enum ('open','pending_customer','resolved','closed');
create type content_status as enum ('draft','submitted','approved','published','returned','archived');
create type document_kind as enum ('customs_declaration','commercial_invoice','insurance','id_document','purchase_invoice','payment_proof','shippers_inventory','spn_certificate','other');
create type approval_kind as enum ('content','refund','discount','status_override','manual_payment','restore','quote_price');
create type approval_status as enum ('pending','approved','declined','cancelled');

-- ---------------------------------------------------------------------
-- 2. Reference and identity
-- ---------------------------------------------------------------------
create table branches (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code in ('uk','gh')),
  name text not null,
  address text not null,
  phone text,
  opening_hours jsonb not null default '{"mon_sat":"08:00-17:00"}',
  timezone text not null default 'Europe/London'
);

create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  kind text not null check (kind in ('staff','customer')),
  full_name text not null,
  phone text,
  email text,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  last_seen_at timestamptz
);

create table staff_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  role app_role not null,
  branch_id uuid references branches(id),
  granted_by uuid references profiles(id),
  created_at timestamptz not null default now()
);
create unique index staff_roles_unique on staff_roles (user_id, role, coalesce(branch_id, '00000000-0000-0000-0000-000000000000'::uuid));
create index staff_roles_user on staff_roles (user_id);

create table customers (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid unique references profiles(id) on delete set null,
  kind text not null default 'guest' check (kind in ('guest','registered')),
  full_name text not null,
  phone text,
  email text,
  company_name text,
  created_at timestamptz not null default now(),
  anonymised_at timestamptz
);
create index customers_phone on customers (phone);
create index customers_email on customers (lower(email));
create index customers_name_trgm on customers using gin (full_name extensions.gin_trgm_ops);

create table addresses (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references customers(id) on delete cascade,
  label text,
  line1 text not null,
  line2 text,
  city text not null,
  region text,
  postcode text,
  country text not null default 'GB' check (country in ('GB','GH')),
  landmark text,
  digital_address text,
  created_at timestamptz not null default now()
);
create index addresses_customer on addresses (customer_id);

create table recipients (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references customers(id) on delete cascade,
  full_name text not null,
  phone text not null,
  whatsapp text,
  address_line text not null,
  city text not null,
  region text,
  landmark text,
  digital_address text,
  created_at timestamptz not null default now()
);
create index recipients_customer on recipients (customer_id);

-- ---------------------------------------------------------------------
-- 3. Policies, consent and terms
-- ---------------------------------------------------------------------
create table policy_versions (
  id uuid primary key default gen_random_uuid(),
  slug text not null,
  version int not null,
  title text not null,
  body_md text not null,
  status content_status not null default 'draft',
  requires_reaccept boolean not null default false,
  approved_by uuid references profiles(id),
  published_at timestamptz,
  created_by uuid references profiles(id),
  created_at timestamptz not null default now(),
  unique (slug, version)
);

create table consents (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references customers(id) on delete cascade,
  channel notification_channel not null,
  purpose text not null default 'service_updates' check (purpose in ('service_updates','marketing')),
  granted boolean not null,
  wording_version text not null,
  source text not null check (source in ('quote_form','booking_form','portal','staff_recorded','inbound_message')),
  created_at timestamptz not null default now()
);
create index consents_lookup on consents (customer_id, channel, purpose, created_at desc);

-- ---------------------------------------------------------------------
-- 4. Quotes and bookings
-- ---------------------------------------------------------------------
create sequence quote_ref_seq start 1000;
create sequence booking_ref_seq start 1000;
create sequence ticket_ref_seq start 1000;

create table quotes (
  id uuid primary key default gen_random_uuid(),
  ref text not null unique default ('Q-' || nextval('quote_ref_seq')),
  customer_id uuid references customers(id),
  contact_name text not null,
  contact_phone text not null,
  contact_email text,
  origin_city text not null,
  destination_city text not null,
  destination_region text,
  freight_mode freight_mode not null default 'undecided',
  item_description text not null,
  quantity int,
  est_weight_kg numeric(10,2),
  est_dimensions text,
  notes text,
  status quote_status not null default 'new',
  owner_id uuid references profiles(id),
  price_minor bigint check (price_minor is null or price_minor >= 0),
  currency currency_code,
  price_note text,
  expires_at timestamptz,
  follow_up_at timestamptz,
  sent_at timestamptz,
  accepted_at timestamptz,
  decline_reason text,
  access_token_hash text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index quotes_status on quotes (status, created_at desc);
create index quotes_owner on quotes (owner_id) where status in ('new','in_review','awaiting_approval');
create index quotes_followup on quotes (follow_up_at) where status = 'sent';
create index quotes_search on quotes using gin ((contact_name || ' ' || contact_phone || ' ' || item_description) extensions.gin_trgm_ops);

create table quote_files (
  id uuid primary key default gen_random_uuid(),
  quote_id uuid not null references quotes(id) on delete cascade,
  storage_path text not null,
  mime_type text not null,
  created_at timestamptz not null default now()
);

create table quote_notes (
  id uuid primary key default gen_random_uuid(),
  quote_id uuid not null references quotes(id) on delete cascade,
  author_id uuid references profiles(id),
  body text not null,
  created_at timestamptz not null default now()
);

create table terms_acceptances (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid references customers(id) on delete set null,
  policy_version_id uuid not null references policy_versions(id),
  context text not null check (context in ('quote','booking')),
  quote_id uuid references quotes(id) on delete set null,
  booking_id uuid,
  ip_hash text,
  accepted_at timestamptz not null default now()
);

create table bookings (
  id uuid primary key default gen_random_uuid(),
  ref text not null unique default ('B-' || nextval('booking_ref_seq')),
  quote_id uuid references quotes(id),
  customer_id uuid not null references customers(id),
  recipient_id uuid not null references recipients(id),
  sender_name text not null,
  sender_phone text not null,
  sender_email text,
  pickup_address_id uuid references addresses(id),
  collection_method collection_method not null,
  collection_window tstzrange,
  collector_id uuid references profiles(id),
  freight_mode freight_mode not null default 'undecided',
  status booking_status not null default 'submitted',
  return_reason text,
  approved_by uuid references profiles(id),
  approved_at timestamptz,
  guest_token_hash text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index bookings_status on bookings (status, created_at desc);
create index bookings_customer on bookings (customer_id);
alter table terms_acceptances add constraint terms_acceptances_booking_fk foreign key (booking_id) references bookings(id) on delete set null;

-- ---------------------------------------------------------------------
-- 5. Consignments, shipments and packages
-- ---------------------------------------------------------------------
create table consignments (
  id uuid primary key default gen_random_uuid(),
  ref text not null unique,
  mode freight_mode not null check (mode in ('air','sea')),
  status consignment_status not null default 'planned',
  carrier_reference text,
  planned_departure date,
  departed_at timestamptz,
  eta_date date,
  arrived_at timestamptz,
  delay_reason text,
  spn_code text,
  spn_validated_at timestamptz,
  spn_validated_by uuid references profiles(id),
  created_by uuid references profiles(id),
  created_at timestamptz not null default now(),
  check (spn_validated_at is null or spn_code is not null)
);
create index consignments_status on consignments (status, planned_departure);

create table shipments (
  id uuid primary key default gen_random_uuid(),
  tracking_no text not null unique,
  booking_id uuid not null references bookings(id),
  customer_id uuid not null references customers(id),
  recipient_id uuid not null references recipients(id),
  consignment_id uuid references consignments(id),
  freight_mode freight_mode not null default 'undecided',
  delivery_method delivery_method not null default 'home_delivery',
  status shipment_status not null default 'booking_received',
  hold_resume_status shipment_status,
  estimated_arrival date,
  release_approved_by uuid references profiles(id),
  release_approved_at timestamptz,
  storage_fee_flagged_at timestamptz,
  delivered_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (hold_resume_status is null or status = 'on_hold')
);
create index shipments_status on shipments (status, updated_at desc);
create index shipments_customer on shipments (customer_id);
create index shipments_consignment on shipments (consignment_id);
create index shipments_booking on shipments (booking_id);

create table shipment_services (
  shipment_id uuid not null references shipments(id) on delete cascade,
  service text not null check (service in ('repacking','inspection','consolidation','insurance','procurement','customs_assistance','storage')),
  notes text,
  primary key (shipment_id, service)
);

create table packages (
  id uuid primary key default gen_random_uuid(),
  shipment_id uuid not null references shipments(id) on delete cascade,
  seq int not null,
  label_code text not null unique,
  description text not null,
  category text not null check (category in ('documents','clothing_personal','electronics','household','food_non_perishable','commercial','machinery_tools','vehicle_parts','fragile_high_value','oversized','other')),
  declared_value_minor bigint,
  declared_currency currency_code,
  weight_kg numeric(10,2),
  length_cm numeric(8,1),
  width_cm numeric(8,1),
  height_cm numeric(8,1),
  volumetric_kg numeric(10,2) generated always as (round((length_cm * width_cm * height_cm) / 5000.0, 2)) stored,
  shelf_location text,
  condition text not null default 'ok' check (condition in ('ok','damaged','missing')),
  received_at timestamptz,
  received_by uuid references profiles(id),
  gh_checked_in_at timestamptz,
  gh_checked_in_by uuid references profiles(id),
  notes text,
  created_at timestamptz not null default now(),
  unique (shipment_id, seq)
);
create index packages_shipment on packages (shipment_id);
create index packages_desc_trgm on packages using gin (description extensions.gin_trgm_ops);

create table package_photos (
  id uuid primary key default gen_random_uuid(),
  package_id uuid not null references packages(id) on delete cascade,
  stage text not null check (stage in ('intake','loading','gh_arrival','handover')),
  storage_path text not null,
  taken_by uuid references profiles(id),
  taken_at timestamptz not null default now()
);
create index package_photos_package on package_photos (package_id);

-- Structured shipper's inventory (itemised contents per package), required by Ghana customs practice
create table inventory_items (
  id uuid primary key default gen_random_uuid(),
  package_id uuid not null references packages(id) on delete cascade,
  description text not null,
  quantity numeric(10,2) not null default 1 check (quantity > 0),
  unit_value_minor bigint check (unit_value_minor is null or unit_value_minor >= 0),
  currency currency_code,
  condition text check (condition is null or condition in ('new','used')),
  created_at timestamptz not null default now()
);
create index inventory_items_package on inventory_items (package_id);

create table status_transitions (
  from_status shipment_status not null,
  to_status shipment_status not null,
  allowed_roles app_role[] not null,
  primary key (from_status, to_status)
);

create table status_history (
  id bigint generated always as identity primary key,
  shipment_id uuid not null references shipments(id) on delete cascade,
  from_status shipment_status,
  to_status shipment_status not null,
  at timestamptz not null default now(),
  place text,
  public_place text,
  user_id uuid references profiles(id),
  note text,
  is_override boolean not null default false,
  override_reason text,
  consignment_id uuid references consignments(id),
  check (not is_override or override_reason is not null)
);
create index status_history_shipment on status_history (shipment_id, at);

create table documents (
  id uuid primary key default gen_random_uuid(),
  shipment_id uuid references shipments(id) on delete cascade,
  invoice_id uuid,
  kind document_kind not null,
  storage_path text not null,
  restricted boolean not null default false,
  uploaded_by uuid references profiles(id),
  delete_after date,
  created_at timestamptz not null default now(),
  check (kind <> 'id_document' or restricted)
);
create index documents_shipment on documents (shipment_id);

-- ---------------------------------------------------------------------
-- 6. Delivery and proof of delivery
-- ---------------------------------------------------------------------
create table delivery_assignments (
  id uuid primary key default gen_random_uuid(),
  shipment_id uuid not null references shipments(id) on delete cascade,
  rider_id uuid not null references profiles(id),
  status delivery_status not null default 'assigned',
  planned_for date,
  sequence int,
  assigned_by uuid references profiles(id),
  assigned_at timestamptz not null default now(),
  started_at timestamptz,
  completed_at timestamptz,
  failure_reason text check (failure_reason is null or failure_reason in ('not_home','wrong_address','refused','other')),
  reschedule_note text,
  recipient_pin_hash text
);
create index delivery_rider_day on delivery_assignments (rider_id, planned_for, status);
create unique index delivery_one_active on delivery_assignments (shipment_id) where status in ('assigned','out','rescheduled');

create table proofs_of_delivery (
  id uuid primary key default gen_random_uuid(),
  assignment_id uuid not null unique references delivery_assignments(id) on delete cascade,
  recipient_name text not null,
  recipient_phone text not null,
  signature_path text,
  typed_name_fallback text,
  photo_path text not null,
  delivered_at timestamptz not null,
  rider_id uuid not null references profiles(id),
  client_event_id uuid not null unique,
  synced_at timestamptz not null default now(),
  scanned_package_ids uuid[] not null default '{}',
  pin_verified boolean not null default false,
  review_flag text,
  check (signature_path is not null or typed_name_fallback is not null)
);

-- ---------------------------------------------------------------------
-- 7. Money
-- ---------------------------------------------------------------------
create sequence invoice_number_seq start 1000;
create sequence receipt_number_seq start 1000;

create table invoices (
  id uuid primary key default gen_random_uuid(),
  number text unique,
  shipment_id uuid not null references shipments(id),
  customer_id uuid not null references customers(id),
  currency currency_code not null,
  status invoice_status not null default 'draft',
  subtotal_minor bigint not null default 0 check (subtotal_minor >= 0),
  discount_minor bigint not null default 0 check (discount_minor >= 0),
  total_minor bigint generated always as (greatest(subtotal_minor - discount_minor, 0)) stored,
  payment_rule text not null default 'before_dispatch' check (payment_rule in ('at_collection','before_dispatch','on_arrival','deposit_then_balance')),
  deposit_minor bigint check (deposit_minor is null or deposit_minor >= 0),
  due_at timestamptz,
  pdf_path text,
  created_by uuid references profiles(id),
  issued_at timestamptz,
  created_at timestamptz not null default now()
);
create index invoices_customer on invoices (customer_id);
create index invoices_shipment on invoices (shipment_id);
create index invoices_open on invoices (status) where status in ('issued','part_paid');
alter table documents add constraint documents_invoice_fk foreign key (invoice_id) references invoices(id) on delete cascade;

create table invoice_lines (
  id uuid primary key default gen_random_uuid(),
  invoice_id uuid not null references invoices(id) on delete cascade,
  description text not null,
  quantity numeric(10,2) not null default 1 check (quantity > 0),
  unit_minor bigint not null check (unit_minor >= 0),
  amount_minor bigint generated always as (round(quantity * unit_minor)::bigint) stored
);
create index invoice_lines_invoice on invoice_lines (invoice_id);

create table payments (
  id uuid primary key default gen_random_uuid(),
  invoice_id uuid not null references invoices(id),
  method payment_method not null,
  provider text not null default 'manual' check (provider in ('manual','stripe','paystack')),
  provider_ref text,
  provider_event_id text unique,
  status payment_status not null default 'pending',
  amount_minor bigint not null check (amount_minor > 0),
  currency currency_code not null,
  fx_pair text,
  fx_rate numeric(14,6),
  reference text,
  proof_path text,
  recorded_by uuid references profiles(id),
  approved_by uuid references profiles(id),
  paid_at timestamptz,
  created_at timestamptz not null default now(),
  check (provider = 'manual' or recorded_by is null),
  check ((fx_pair is null) = (fx_rate is null))
);
create index payments_invoice on payments (invoice_id);
create unique index payments_provider_ref on payments (provider, provider_ref) where provider_ref is not null;

create table receipts (
  id uuid primary key default gen_random_uuid(),
  number text not null unique default ('R-' || nextval('receipt_number_seq')),
  payment_id uuid not null unique references payments(id),
  pdf_path text,
  created_at timestamptz not null default now()
);

create table refunds (
  id uuid primary key default gen_random_uuid(),
  payment_id uuid not null references payments(id),
  amount_minor bigint not null check (amount_minor > 0),
  reason text not null,
  status refund_status not null default 'requested',
  requested_by uuid not null references profiles(id),
  approved_by uuid references profiles(id),
  decided_at timestamptz,
  provider_ref text,
  processed_at timestamptz,
  created_at timestamptz not null default now(),
  check (approved_by is null or approved_by <> requested_by)
);

create view invoice_balances as
select i.id as invoice_id, i.shipment_id, i.customer_id, i.currency, i.total_minor,
       coalesce(sum(p.amount_minor) filter (where p.status in ('succeeded','partially_refunded')), 0)
         - coalesce((select sum(r.amount_minor) from refunds r join payments p2 on p2.id = r.payment_id
                     where p2.invoice_id = i.id and r.status = 'processed'), 0) as paid_minor,
       i.total_minor
         - (coalesce(sum(p.amount_minor) filter (where p.status in ('succeeded','partially_refunded')), 0)
         - coalesce((select sum(r.amount_minor) from refunds r join payments p2 on p2.id = r.payment_id
                     where p2.invoice_id = i.id and r.status = 'processed'), 0)) as balance_minor
from invoices i
left join payments p on p.invoice_id = i.id
where i.status in ('issued','part_paid','paid')
group by i.id;

-- ---------------------------------------------------------------------
-- 8. Notifications, support, content, operations
-- ---------------------------------------------------------------------
create table notification_outbox (
  id uuid primary key default gen_random_uuid(),
  event text not null,
  shipment_id uuid references shipments(id) on delete cascade,
  customer_id uuid references customers(id) on delete cascade,
  to_address text,
  channel notification_channel not null,
  template text not null,
  payload jsonb not null default '{}',
  status notification_status not null default 'queued',
  attempts int not null default 0,
  next_attempt_at timestamptz not null default now(),
  provider_ref text,
  last_error text,
  needs_call boolean not null default false,
  created_at timestamptz not null default now(),
  sent_at timestamptz,
  delivered_at timestamptz
);
create index outbox_due on notification_outbox (next_attempt_at) where status in ('queued','failed') and attempts < 5;
create index outbox_needs_call on notification_outbox (created_at) where needs_call;
create index outbox_shipment on notification_outbox (shipment_id);

create table tickets (
  id uuid primary key default gen_random_uuid(),
  ref text not null unique default ('T-' || nextval('ticket_ref_seq')),
  customer_id uuid not null references customers(id),
  shipment_id uuid references shipments(id),
  category text not null check (category in ('delay','damage','missing_item','payment','other')),
  status ticket_status not null default 'open',
  assigned_to uuid references profiles(id),
  created_at timestamptz not null default now(),
  closed_at timestamptz
);
create index tickets_status on tickets (status, created_at desc);

create table ticket_messages (
  id uuid primary key default gen_random_uuid(),
  ticket_id uuid not null references tickets(id) on delete cascade,
  author_kind text not null check (author_kind in ('customer','staff','system')),
  author_id uuid references profiles(id),
  body text not null,
  attachments jsonb not null default '[]',
  channel text not null default 'portal' check (channel in ('portal','whatsapp','email')),
  created_at timestamptz not null default now()
);
create index ticket_messages_ticket on ticket_messages (ticket_id, created_at);

create table content_items (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('page','service','faq','announcement','testimonial','gallery','rate_guidance')),
  slug text not null,
  draft jsonb not null default '{}',
  published jsonb,
  status content_status not null default 'draft',
  submitted_by uuid references profiles(id),
  approved_by uuid references profiles(id),
  review_comment text,
  published_at timestamptz,
  sort_order int not null default 0,
  updated_at timestamptz not null default now(),
  unique (kind, slug)
);
create index content_public on content_items (kind, sort_order) where status = 'published';

create table departures (
  id uuid primary key default gen_random_uuid(),
  mode freight_mode not null check (mode in ('air','sea')),
  departs_on date not null,
  book_by date,
  note text,
  active boolean not null default true
);

create table settings (
  key text primary key,
  value jsonb not null,
  description text,
  updated_by uuid references profiles(id),
  updated_at timestamptz not null default now()
);

create table approvals (
  id uuid primary key default gen_random_uuid(),
  kind approval_kind not null,
  entity text not null,
  entity_id text not null,
  requested_by uuid not null references profiles(id),
  approver_id uuid references profiles(id),
  status approval_status not null default 'pending',
  reason text,
  decision_note text,
  created_at timestamptz not null default now(),
  decided_at timestamptz,
  check (approver_id is null or approver_id <> requested_by)
);
create index approvals_pending on approvals (kind, created_at) where status = 'pending';

create table audit_log (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  actor_id uuid,
  action text not null,
  entity text not null,
  entity_id text,
  before jsonb,
  after jsonb,
  ip_hash text,
  user_agent text
);
create index audit_entity on audit_log (entity, entity_id, at desc);
create index audit_actor on audit_log (actor_id, at desc);

create table data_requests (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid references customers(id) on delete set null,
  kind text not null check (kind in ('deletion','export','withdraw_consent','correction')),
  status text not null default 'open' check (status in ('open','in_progress','completed','refused')),
  note text,
  handled_by uuid references profiles(id),
  created_at timestamptz not null default now(),
  completed_at timestamptz
);

create table backup_runs (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('daily','restore_test','restore')),
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  status text not null default 'running' check (status in ('running','ok','failed')),
  location text,
  verified_at timestamptz,
  note text
);

create table webhook_events (
  provider text not null,
  event_id text not null,
  received_at timestamptz not null default now(),
  processed_at timestamptz,
  payload jsonb not null,
  primary key (provider, event_id)
);

create table idempotency_keys (
  key text primary key,
  scope text not null,
  response jsonb,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- 9. Helper functions
-- ---------------------------------------------------------------------
create or replace function public.my_roles() returns app_role[]
language sql stable security definer set search_path = public as $$
  select coalesce(array_agg(distinct role), '{}'::app_role[]) from staff_roles where user_id = auth.uid()
$$;

create or replace function public.has_role(r app_role) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from staff_roles where user_id = auth.uid() and role = r)
$$;

create or replace function public.has_any_role(rs app_role[]) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from staff_roles where user_id = auth.uid() and role = any (rs))
$$;

create or replace function public.is_staff() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from staff_roles sr join profiles p on p.id = sr.user_id where sr.user_id = auth.uid() and p.active)
$$;

create or replace function public.my_customer_ids() returns setof uuid
language sql stable security definer set search_path = public as $$
  select id from customers where profile_id = auth.uid()
$$;

-- Branch-aware visibility: UK warehouse sees pre-arrival work, Ghana branch sees arrival onwards.
create or replace function public.branch_can_see(s shipment_status) returns boolean
language sql stable security definer set search_path = public as $$
  select
    has_any_role(array['super_admin','ops_manager','support','finance']::app_role[])
    or (has_role('uk_warehouse') and s in ('booking_received','received_uk','inspected','dispatched','in_transit','on_hold','cancelled'))
    or (has_role('gh_warehouse') and s in ('dispatched','in_transit','arrived_gh','customs_clearance','ready_for_collection','out_for_delivery','delivered','delivery_failed','on_hold'))
$$;

create or replace function public.set_updated_at() returns trigger
language plpgsql as $$
begin new.updated_at = now(); return new; end $$;

create trigger quotes_updated before update on quotes for each row execute function set_updated_at();
create trigger bookings_updated before update on bookings for each row execute function set_updated_at();
create trigger shipments_updated before update on shipments for each row execute function set_updated_at();
create trigger content_updated before update on content_items for each row execute function set_updated_at();

-- Tracking number: HMS- + 8 random chars from a 32-char alphabet + 1 check char
create or replace function public.gen_tracking_no() returns text
language plpgsql as $$
declare
  alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  raw bytea := extensions.gen_random_bytes(8);
  body text := '';
  acc int := 0;
  v int;
  i int;
begin
  for i in 0..7 loop
    v := get_byte(raw, i) % 32;
    body := body || substr(alphabet, v + 1, 1);
    acc := acc + v * (i + 1);
  end loop;
  return 'HMS-' || body || substr(alphabet, (acc % 32) + 1, 1);
end $$;

alter table shipments alter column tracking_no set default public.gen_tracking_no();

create or replace function public.shipment_balance_minor(p_shipment uuid) returns bigint
language sql stable security definer set search_path = public as $$
  select coalesce(sum(balance_minor), 0)::bigint from invoice_balances where shipment_id = p_shipment
$$;

-- ---------------------------------------------------------------------
-- 10. Audit trail (append-only)
-- ---------------------------------------------------------------------
create or replace function public.log_audit() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  rec jsonb := to_jsonb(case when tg_op = 'DELETE' then old else new end);
begin
  insert into audit_log (actor_id, action, entity, entity_id, before, after)
  values (auth.uid(), lower(tg_op), tg_table_name,
          coalesce(rec ->> 'id', rec ->> 'key'),
          case when tg_op in ('UPDATE','DELETE') then to_jsonb(old) end,
          case when tg_op in ('INSERT','UPDATE') then to_jsonb(new) end);
  return coalesce(new, old);
end $$;

create trigger audit_settings after insert or update or delete on settings for each row execute function log_audit();
create trigger audit_staff_roles after insert or update or delete on staff_roles for each row execute function log_audit();
create trigger audit_payments after insert or update or delete on payments for each row execute function log_audit();
create trigger audit_refunds after insert or update or delete on refunds for each row execute function log_audit();
create trigger audit_invoices after insert or update or delete on invoices for each row execute function log_audit();
create trigger audit_content after insert or update or delete on content_items for each row execute function log_audit();
create trigger audit_policies after insert or update or delete on policy_versions for each row execute function log_audit();
create trigger audit_quotes_price after update of price_minor, currency, status on quotes for each row execute function log_audit();
create trigger audit_approvals after insert or update on approvals for each row execute function log_audit();

create or replace function public.block_audit_changes() returns trigger
language plpgsql as $$
begin raise exception 'audit_log is append-only'; end $$;
create trigger audit_log_immutable before update or delete on audit_log for each row execute function block_audit_changes();

-- ---------------------------------------------------------------------
-- 11. Shipment state machine
-- ---------------------------------------------------------------------
insert into status_transitions (from_status, to_status, allowed_roles) values
 ('booking_received','received_uk','{uk_warehouse,ops_manager,support,super_admin}'),
 ('booking_received','cancelled','{support,ops_manager,super_admin}'),
 ('received_uk','inspected','{uk_warehouse,ops_manager,support,super_admin}'),
 ('received_uk','dispatched','{uk_warehouse,ops_manager,super_admin}'),
 ('inspected','dispatched','{uk_warehouse,ops_manager,super_admin}'),
 ('dispatched','in_transit','{uk_warehouse,ops_manager,super_admin}'),
 ('dispatched','arrived_gh','{gh_warehouse,ops_manager,super_admin}'),
 ('in_transit','arrived_gh','{gh_warehouse,ops_manager,super_admin}'),
 ('arrived_gh','customs_clearance','{gh_warehouse,support,ops_manager,super_admin}'),
 ('arrived_gh','ready_for_collection','{gh_warehouse,ops_manager,super_admin}'),
 ('customs_clearance','ready_for_collection','{gh_warehouse,support,ops_manager,super_admin}'),
 ('ready_for_collection','out_for_delivery','{gh_warehouse,rider,ops_manager,support,super_admin}'),
 ('ready_for_collection','delivered','{gh_warehouse,ops_manager,super_admin}'),
 ('out_for_delivery','delivered','{rider,gh_warehouse,ops_manager,super_admin}'),
 ('out_for_delivery','delivery_failed','{rider,gh_warehouse,ops_manager,super_admin}'),
 ('delivery_failed','out_for_delivery','{gh_warehouse,rider,ops_manager,support,super_admin}'),
 ('delivery_failed','ready_for_collection','{gh_warehouse,ops_manager,support,super_admin}');

create or replace function public.enqueue_shipment_notification(p_shipment uuid, p_event text) returns void
language plpgsql security definer set search_path = public as $$
begin
  insert into notification_outbox (event, shipment_id, customer_id, to_address, channel, template, payload)
  select p_event, s.id, c.id,
         case ch when 'email' then c.email else c.phone end,
         ch, p_event,
         jsonb_build_object('tracking_no', s.tracking_no, 'status', s.status)
  from shipments s
  join customers c on c.id = s.customer_id
  cross join unnest(array['email','whatsapp','sms']::notification_channel[]) as ch
  where s.id = p_shipment
    and (
      (ch = 'email' and c.email is not null)
      or (ch in ('whatsapp','sms') and c.phone is not null and coalesce((
            select k.granted from consents k
            where k.customer_id = c.id and k.channel = ch and k.purpose = 'service_updates'
            order by k.created_at desc limit 1), false))
    );
end $$;

create or replace function public.transition_shipment(
  p_shipment uuid, p_to shipment_status, p_place text default null,
  p_public_place text default null, p_note text default null, p_override_reason text default null)
returns shipments
language plpgsql security definer set search_path = public as $$
declare
  s shipments;
  roles app_role[] := my_roles();
  is_override boolean := false;
  allowed boolean;
  is_manager boolean := roles && array['ops_manager','super_admin']::app_role[];
begin
  if auth.uid() is null or not (is_staff()) then
    raise exception 'not_permitted';
  end if;

  select * into s from shipments where id = p_shipment for update;
  if not found then raise exception 'shipment_not_found'; end if;
  if s.status = p_to then return s; end if;
  if s.status in ('delivered','cancelled') then raise exception 'shipment_is_final'; end if;

  if 'rider' = any (roles) and not (roles && array['gh_warehouse','ops_manager','super_admin','support']::app_role[]) then
    if not exists (select 1 from delivery_assignments d where d.shipment_id = s.id and d.rider_id = auth.uid() and d.status in ('assigned','out','rescheduled')) then
      raise exception 'not_assigned_to_you';
    end if;
  end if;

  if p_to = 'on_hold' then
    allowed := roles && array['uk_warehouse','gh_warehouse','ops_manager','support','super_admin']::app_role[];
    if not allowed then raise exception 'not_permitted'; end if;
    update shipments set hold_resume_status = s.status, status = 'on_hold' where id = s.id;
  elsif s.status = 'on_hold' then
    if p_to is distinct from s.hold_resume_status then
      if p_override_reason is null or not is_manager then raise exception 'must_resume_to_previous_status'; end if;
      is_override := true;
    elsif not (roles && array['ops_manager','support','super_admin']::app_role[]) then
      raise exception 'not_permitted';
    end if;
    update shipments set status = p_to, hold_resume_status = null where id = s.id;
  else
    select exists (select 1 from status_transitions t where t.from_status = s.status and t.to_status = p_to and t.allowed_roles && roles) into allowed;
    if not allowed then
      if p_override_reason is null or not is_manager then raise exception 'transition_not_allowed'; end if;
      is_override := true;
    end if;
    if p_to = 'out_for_delivery' and shipment_balance_minor(s.id) > 0 and s.release_approved_at is null then
      if p_override_reason is null or not is_manager then raise exception 'balance_due_release_not_approved'; end if;
      is_override := true;
    end if;
    if p_to in ('dispatched','in_transit') and s.consignment_id is not null
       and coalesce((select value from settings where key = 'spn_gate_enabled'), 'true'::jsonb) = 'true'::jsonb
       and exists (select 1 from consignments c where c.id = s.consignment_id and c.mode = 'sea' and c.spn_validated_at is null) then
      if p_override_reason is null or not is_manager then raise exception 'spn_required_for_sea_consignment'; end if;
      is_override := true;
    end if;
    update shipments set status = p_to, delivered_at = case when p_to = 'delivered' then now() else delivered_at end where id = s.id;
  end if;

  insert into status_history (shipment_id, from_status, to_status, place, public_place, user_id, note, is_override, override_reason, consignment_id)
  values (s.id, s.status, p_to, p_place, p_public_place, auth.uid(), p_note, is_override, p_override_reason, s.consignment_id);

  if is_override then
    insert into audit_log (actor_id, action, entity, entity_id, before, after)
    values (auth.uid(), 'status_override', 'shipments', s.id::text,
            jsonb_build_object('status', s.status), jsonb_build_object('status', p_to, 'reason', p_override_reason));
  end if;

  perform enqueue_shipment_notification(s.id, 'status_' || p_to::text);
  select * into s from shipments where id = p_shipment;
  return s;
end $$;

-- Bulk update for a consignment: every shipment moves with one call
create or replace function public.transition_consignment(p_consignment uuid, p_to shipment_status, p_place text default null, p_public_place text default null)
returns int language plpgsql security definer set search_path = public as $$
declare r record; n int := 0;
begin
  for r in select id from shipments where consignment_id = p_consignment and status not in ('delivered','cancelled','on_hold') loop
    perform transition_shipment(r.id, p_to, p_place, p_public_place, 'consignment update');
    n := n + 1;
  end loop;
  return n;
end $$;

-- ---------------------------------------------------------------------
-- 12. Public tracking (status only, no personal data)
-- ---------------------------------------------------------------------
create or replace function public.public_track(p_tracking_no text) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'trackingNo', s.tracking_no,
    'currentStatus', s.status,
    'freightMode', s.freight_mode,
    'estimatedArrival', s.estimated_arrival,
    'history', coalesce((
      select jsonb_agg(jsonb_build_object('status', h.to_status, 'at', h.at, 'place', h.public_place) order by h.at)
      from status_history h where h.shipment_id = s.id), '[]'::jsonb))
  from shipments s
  join bookings b on b.id = s.booking_id
  where s.tracking_no = upper(trim(p_tracking_no))
    and s.status <> 'cancelled'
    and (s.status <> 'booking_received' or b.status = 'approved')
$$;
revoke all on function public.public_track(text) from public;
grant execute on function public.public_track(text) to anon, authenticated;

-- ---------------------------------------------------------------------
-- 13. Outbox worker helper and data-subject deletion
-- ---------------------------------------------------------------------
create or replace function public.claim_outbox(p_limit int default 50) returns setof notification_outbox
language sql security definer set search_path = public as $$
  update notification_outbox o
     set status = 'sending', attempts = attempts + 1
   where o.id in (
     select id from notification_outbox
      where status in ('queued','failed') and attempts < 5 and next_attempt_at <= now()
      order by next_attempt_at
      limit p_limit for update skip locked)
  returning o.*
$$;
revoke all on function public.claim_outbox(int) from public, anon, authenticated;

create or replace function public.mark_outbox_failed(p_id uuid, p_error text) returns void
language plpgsql security definer set search_path = public as $$
declare a int;
begin
  select attempts into a from notification_outbox where id = p_id;
  update notification_outbox
     set status = 'failed', last_error = p_error,
         next_attempt_at = now() + (interval '2 minutes' * power(3, least(a, 4))),
         needs_call = (a >= 5)
   where id = p_id;
end $$;
revoke all on function public.mark_outbox_failed(uuid, text) from public, anon, authenticated;

create or replace function public.anonymise_customer(p_customer uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not has_role('super_admin') then raise exception 'not_permitted'; end if;
  if exists (select 1 from shipments where customer_id = p_customer and status not in ('delivered','cancelled')) then
    raise exception 'active_shipments_exist';
  end if;
  update customers set full_name = 'Deleted customer', phone = null, email = null, company_name = null,
         profile_id = null, anonymised_at = now() where id = p_customer;
  delete from addresses where customer_id = p_customer;
  delete from consents where customer_id = p_customer;
  update recipients set full_name = 'Deleted recipient', phone = 'removed', whatsapp = null,
         address_line = 'removed', landmark = null, digital_address = null where customer_id = p_customer;
  update quotes set contact_name = 'Deleted customer', contact_phone = 'removed', contact_email = null, notes = null where customer_id = p_customer;
  update bookings set sender_name = 'Deleted customer', sender_phone = 'removed', sender_email = null where customer_id = p_customer;
  delete from documents where kind = 'id_document' and shipment_id in (select id from shipments where customer_id = p_customer);
  insert into audit_log (actor_id, action, entity, entity_id) values (auth.uid(), 'anonymise', 'customers', p_customer::text);
end $$;

-- ---------------------------------------------------------------------
-- 13a. Ghana Smart Port Note (SPN) and proof-of-delivery scan rule
-- Ghana Shippers' Authority notice: sea cargo needs a valid SPN issued and
-- validated at the port of loading, with the code on the bill of lading.
-- The gate is on by default; switch off with settings.spn_gate_enabled only
-- if the requirement is confirmed not to apply.
-- ---------------------------------------------------------------------
create or replace function public.record_spn(p_consignment uuid, p_code text) returns consignments
language plpgsql security definer set search_path = public as $$
declare c consignments;
begin
  if not has_any_role(array['uk_warehouse','ops_manager','super_admin']::app_role[]) then raise exception 'not_permitted'; end if;
  if p_code is null or length(trim(p_code)) < 4 then raise exception 'invalid_spn_code'; end if;
  update consignments set spn_code = trim(p_code), spn_validated_at = now(), spn_validated_by = auth.uid()
   where id = p_consignment and mode = 'sea' returning * into c;
  if not found then raise exception 'sea_consignment_not_found'; end if;
  insert into audit_log (actor_id, action, entity, entity_id, after)
  values (auth.uid(), 'spn_recorded', 'consignments', p_consignment::text, jsonb_build_object('spn_code', c.spn_code));
  return c;
end $$;
revoke execute on function public.record_spn(uuid, text) from public, anon;
grant execute on function public.record_spn(uuid, text) to authenticated;

create or replace function public.check_pod_scan() returns trigger
language plpgsql security definer set search_path = public as $$
declare ship uuid; missing int;
begin
  if coalesce((select value from settings where key = 'pod_require_scan'), 'true'::jsonb) <> 'true'::jsonb then return new; end if;
  select shipment_id into ship from delivery_assignments where id = new.assignment_id;
  select count(*) into missing from packages p where p.shipment_id = ship and p.condition <> 'missing' and not (p.id = any (new.scanned_package_ids));
  if missing > 0 then raise exception 'all_packages_must_be_scanned'; end if;
  return new;
end $$;
create trigger pod_scan_rule before insert on proofs_of_delivery for each row execute function check_pod_scan();
revoke execute on function public.check_pod_scan() from public, anon, authenticated;

-- ---------------------------------------------------------------------
-- 13b. Invoicing rules
-- ---------------------------------------------------------------------
create or replace function public.issue_invoice(p_invoice uuid) returns invoices
language plpgsql security definer set search_path = public as $$
declare i invoices;
begin
  if not has_any_role(array['finance','super_admin']::app_role[]) then raise exception 'not_permitted'; end if;
  select * into i from invoices where id = p_invoice for update;
  if not found then raise exception 'invoice_not_found'; end if;
  if i.status <> 'draft' then raise exception 'already_issued'; end if;
  if not exists (select 1 from invoice_lines where invoice_id = p_invoice) then raise exception 'no_lines'; end if;
  if i.discount_minor > 0
     and coalesce((select value from settings where key = 'discount_approval_required'), 'true'::jsonb) = 'true'::jsonb
     and not exists (select 1 from approvals a where a.kind = 'discount' and a.entity = 'invoices'
                     and a.entity_id = p_invoice::text and a.status = 'approved') then
    raise exception 'discount_needs_approval';
  end if;
  update invoices
     set subtotal_minor = (select sum(amount_minor) from invoice_lines where invoice_id = p_invoice),
         number = 'INV-' || to_char(now(), 'YYYY') || '-' || lpad(nextval('invoice_number_seq')::text, 5, '0'),
         status = 'issued', issued_at = now()
   where id = p_invoice returning * into i;
  perform enqueue_shipment_notification(i.shipment_id, 'invoice_issued');
  return i;
end $$;

create or replace function public.check_payment_currency() returns trigger
language plpgsql security definer set search_path = public as $$
declare inv_currency currency_code; inv_status invoice_status;
begin
  select currency, status into inv_currency, inv_status from invoices where id = new.invoice_id;
  if inv_status not in ('issued','part_paid') then raise exception 'invoice_not_payable'; end if;
  if inv_currency <> new.currency then raise exception 'currency_mismatch'; end if;
  return new;
end $$;
create trigger payments_currency before insert on payments for each row execute function check_payment_currency();

create or replace function public.payments_after_change() returns trigger
language plpgsql security definer set search_path = public as $$
declare t bigint; paid bigint; ship uuid;
begin
  select total_minor, shipment_id into t, ship from invoices where id = new.invoice_id;
  select coalesce(sum(amount_minor), 0) into paid from payments
   where invoice_id = new.invoice_id and status in ('succeeded','partially_refunded');
  update invoices set status = case when paid >= t and t > 0 then 'paid'::invoice_status
                                    when paid > 0 then 'part_paid'::invoice_status
                                    else 'issued'::invoice_status end
   where id = new.invoice_id and status in ('issued','part_paid','paid');
  if new.status = 'succeeded' and (tg_op = 'INSERT' or old.status is distinct from 'succeeded') then
    insert into receipts (payment_id) values (new.id) on conflict (payment_id) do nothing;
    perform enqueue_shipment_notification(ship, 'payment_received');
  end if;
  return new;
end $$;
create trigger payments_after after insert or update of status on payments for each row execute function payments_after_change();

revoke execute on function public.issue_invoice(uuid) from public, anon;
grant execute on function public.issue_invoice(uuid) to authenticated;
revoke execute on function public.check_payment_currency() from public, anon, authenticated;
revoke execute on function public.payments_after_change() from public, anon, authenticated;

-- ---------------------------------------------------------------------
-- 14. Row-level security
-- Public form submissions (quote, guest booking, tracking) go through server
-- routes with the service role after bot checks; anon has no table access.
-- ---------------------------------------------------------------------
alter table branches enable row level security;
alter table profiles enable row level security;
alter table staff_roles enable row level security;
alter table customers enable row level security;
alter table addresses enable row level security;
alter table recipients enable row level security;
alter table policy_versions enable row level security;
alter table consents enable row level security;
alter table quotes enable row level security;
alter table quote_files enable row level security;
alter table quote_notes enable row level security;
alter table terms_acceptances enable row level security;
alter table bookings enable row level security;
alter table consignments enable row level security;
alter table shipments enable row level security;
alter table shipment_services enable row level security;
alter table packages enable row level security;
alter table package_photos enable row level security;
alter table inventory_items enable row level security;
alter table status_transitions enable row level security;
alter table status_history enable row level security;
alter table documents enable row level security;
alter table delivery_assignments enable row level security;
alter table proofs_of_delivery enable row level security;
alter table invoices enable row level security;
alter table invoice_lines enable row level security;
alter table payments enable row level security;
alter table receipts enable row level security;
alter table refunds enable row level security;
alter table notification_outbox enable row level security;
alter table tickets enable row level security;
alter table ticket_messages enable row level security;
alter table content_items enable row level security;
alter table departures enable row level security;
alter table settings enable row level security;
alter table approvals enable row level security;
alter table audit_log enable row level security;
alter table data_requests enable row level security;
alter table backup_runs enable row level security;
alter table webhook_events enable row level security;
alter table idempotency_keys enable row level security;

-- Reference and public content
create policy branches_read on branches for select using (true);
create policy departures_public on departures for select using (active);
create policy content_public on content_items for select using (status = 'published');
create policy content_staff_read on content_items for select using (is_staff());
create policy content_staff_write on content_items for insert with check (has_any_role(array['support','ops_manager','super_admin']::app_role[]));
create policy content_staff_update on content_items for update using (has_any_role(array['support','ops_manager','super_admin']::app_role[]));
create policy policies_public on policy_versions for select using (status = 'published');
create policy policies_staff_read on policy_versions for select using (is_staff());
create policy policies_staff_write on policy_versions for all using (has_any_role(array['ops_manager','super_admin']::app_role[])) with check (has_any_role(array['ops_manager','super_admin']::app_role[]));

-- Identity
create policy profiles_self on profiles for select using (id = auth.uid() or has_any_role(array['super_admin','ops_manager']::app_role[]));
create policy profiles_admin_write on profiles for all using (has_role('super_admin')) with check (has_role('super_admin'));
create policy staff_roles_self on staff_roles for select using (user_id = auth.uid() or has_role('super_admin'));
create policy staff_roles_admin on staff_roles for all using (has_role('super_admin')) with check (has_role('super_admin'));

-- Customers and their data
create policy customers_own on customers for select using (id in (select my_customer_ids()));
create policy customers_staff on customers for select using (has_any_role(array['support','ops_manager','super_admin','finance']::app_role[]));
create policy customers_staff_write on customers for update using (has_any_role(array['support','ops_manager','super_admin']::app_role[]));
create policy addresses_own on addresses for all using (customer_id in (select my_customer_ids())) with check (customer_id in (select my_customer_ids()));
create policy addresses_staff on addresses for select using (has_any_role(array['support','ops_manager','super_admin']::app_role[]));
create policy recipients_own on recipients for all using (customer_id in (select my_customer_ids())) with check (customer_id in (select my_customer_ids()));
create policy recipients_staff on recipients for select using (is_staff() and not has_role('rider') or has_any_role(array['gh_warehouse','support','ops_manager','super_admin']::app_role[]));
create policy consents_own on consents for select using (customer_id in (select my_customer_ids()));
create policy consents_own_insert on consents for insert with check (customer_id in (select my_customer_ids()));
create policy consents_staff on consents for select using (has_any_role(array['support','ops_manager','super_admin']::app_role[]));
create policy terms_own on terms_acceptances for select using (customer_id in (select my_customer_ids()));
create policy terms_staff on terms_acceptances for select using (has_any_role(array['support','ops_manager','super_admin']::app_role[]));

-- Quotes
create policy quotes_own on quotes for select using (customer_id in (select my_customer_ids()));
create policy quotes_staff_read on quotes for select using (has_any_role(array['support','ops_manager','super_admin','finance']::app_role[]));
create policy quotes_staff_update on quotes for update using (has_any_role(array['support','ops_manager','super_admin']::app_role[]));
create policy quote_files_staff on quote_files for select using (has_any_role(array['support','ops_manager','super_admin']::app_role[]));
create policy quote_notes_staff on quote_notes for all using (has_any_role(array['support','ops_manager','super_admin']::app_role[])) with check (has_any_role(array['support','ops_manager','super_admin']::app_role[]));

-- Bookings, shipments, packages
create policy bookings_own on bookings for select using (customer_id in (select my_customer_ids()));
create policy bookings_own_update on bookings for update using (customer_id in (select my_customer_ids()) and status in ('submitted','returned'));
create policy bookings_staff_read on bookings for select using (has_any_role(array['support','ops_manager','super_admin','uk_warehouse','gh_warehouse','finance']::app_role[]));
create policy bookings_staff_update on bookings for update using (has_any_role(array['support','ops_manager','super_admin']::app_role[]));

create policy shipments_own on shipments for select using (customer_id in (select my_customer_ids()));
create policy shipments_staff_read on shipments for select using (is_staff() and branch_can_see(status));
create policy shipments_rider_read on shipments for select using (exists (select 1 from delivery_assignments d where d.shipment_id = shipments.id and d.rider_id = auth.uid()));
create policy shipments_staff_insert on shipments for insert with check (has_any_role(array['support','ops_manager','super_admin','uk_warehouse']::app_role[]));
create policy shipments_staff_update on shipments for update using (has_any_role(array['support','ops_manager','super_admin']::app_role[]));

create policy services_staff on shipment_services for all using (is_staff() and not has_role('rider')) with check (is_staff() and not has_role('rider'));
create policy services_own on shipment_services for select using (shipment_id in (select id from shipments where customer_id in (select my_customer_ids())));

create policy packages_own on packages for select using (shipment_id in (select id from shipments where customer_id in (select my_customer_ids())));
create policy packages_staff_read on packages for select using (shipment_id in (select id from shipments where branch_can_see(status)));
create policy packages_warehouse_write on packages for insert with check (has_any_role(array['uk_warehouse','gh_warehouse','ops_manager','super_admin']::app_role[]));
create policy packages_warehouse_update on packages for update using (has_any_role(array['uk_warehouse','gh_warehouse','ops_manager','super_admin']::app_role[]));
create policy photos_staff_read on package_photos for select using (is_staff());
create policy photos_warehouse_write on package_photos for insert with check (has_any_role(array['uk_warehouse','gh_warehouse','rider','ops_manager','super_admin']::app_role[]));

create policy inventory_own on inventory_items for select using (package_id in (select p.id from packages p join shipments s on s.id = p.shipment_id where s.customer_id in (select my_customer_ids())));
create policy inventory_staff_read on inventory_items for select using (has_any_role(array['uk_warehouse','gh_warehouse','support','ops_manager','super_admin']::app_role[]));
create policy inventory_write on inventory_items for all using (has_any_role(array['uk_warehouse','support','ops_manager','super_admin']::app_role[])) with check (has_any_role(array['uk_warehouse','support','ops_manager','super_admin']::app_role[]));
create policy transitions_read on status_transitions for select using (is_staff());
create policy history_own on status_history for select using (shipment_id in (select id from shipments where customer_id in (select my_customer_ids())));
create policy history_staff on status_history for select using (is_staff());

create policy consignments_staff_read on consignments for select using (is_staff() and not has_role('rider') or has_any_role(array['uk_warehouse','gh_warehouse','ops_manager','support','super_admin']::app_role[]));
create policy consignments_staff_write on consignments for all using (has_any_role(array['uk_warehouse','gh_warehouse','ops_manager','super_admin']::app_role[])) with check (has_any_role(array['uk_warehouse','gh_warehouse','ops_manager','super_admin']::app_role[]));

-- Documents: ID images only for super admin and (with approval) managers
create policy documents_own on documents for select using (shipment_id in (select id from shipments where customer_id in (select my_customer_ids())));
create policy documents_staff_general on documents for select using (not restricted and has_any_role(array['uk_warehouse','gh_warehouse','support','ops_manager','finance','super_admin']::app_role[]));
create policy documents_restricted on documents for select using (restricted and has_role('super_admin'));
create policy documents_staff_write on documents for insert with check (has_any_role(array['uk_warehouse','gh_warehouse','support','ops_manager','finance','super_admin']::app_role[]));

-- Delivery
create policy deliveries_rider on delivery_assignments for select using (rider_id = auth.uid());
create policy deliveries_rider_update on delivery_assignments for update using (rider_id = auth.uid());
create policy deliveries_staff on delivery_assignments for all using (has_any_role(array['gh_warehouse','ops_manager','support','super_admin']::app_role[])) with check (has_any_role(array['gh_warehouse','ops_manager','super_admin']::app_role[]));
create policy pod_rider_insert on proofs_of_delivery for insert with check (rider_id = auth.uid() and assignment_id in (select id from delivery_assignments where rider_id = auth.uid()));
create policy pod_rider_read on proofs_of_delivery for select using (rider_id = auth.uid());
create policy pod_staff_read on proofs_of_delivery for select using (has_any_role(array['gh_warehouse','uk_warehouse','support','ops_manager','finance','super_admin']::app_role[]));
create policy pod_own on proofs_of_delivery for select using (assignment_id in (select d.id from delivery_assignments d join shipments s on s.id = d.shipment_id where s.customer_id in (select my_customer_ids())));

-- Money
create policy invoices_own on invoices for select using (customer_id in (select my_customer_ids()) and status <> 'draft');
create policy invoices_staff_read on invoices for select using (has_any_role(array['finance','ops_manager','support','super_admin']::app_role[]));
create policy invoices_finance_write on invoices for insert with check (has_any_role(array['finance','super_admin']::app_role[]));
create policy invoices_finance_update on invoices for update using (has_any_role(array['finance','super_admin']::app_role[]) and status in ('draft','issued','part_paid'));
create policy lines_own on invoice_lines for select using (invoice_id in (select id from invoices where customer_id in (select my_customer_ids()) and status <> 'draft'));
create policy lines_staff_read on invoice_lines for select using (has_any_role(array['finance','ops_manager','support','super_admin']::app_role[]));
create policy lines_finance_write on invoice_lines for all using (has_any_role(array['finance','super_admin']::app_role[])) with check (has_any_role(array['finance','super_admin']::app_role[]));
create policy payments_own on payments for select using (invoice_id in (select id from invoices where customer_id in (select my_customer_ids())));
create policy payments_staff_read on payments for select using (has_any_role(array['finance','ops_manager','support','super_admin']::app_role[]));
create policy payments_finance_insert on payments for insert with check (has_any_role(array['finance','super_admin']::app_role[]) and provider = 'manual');
create policy receipts_own on receipts for select using (payment_id in (select p.id from payments p join invoices i on i.id = p.invoice_id where i.customer_id in (select my_customer_ids())));
create policy receipts_staff on receipts for select using (has_any_role(array['finance','ops_manager','support','super_admin']::app_role[]));
create policy refunds_staff_read on refunds for select using (has_any_role(array['finance','ops_manager','super_admin']::app_role[]));
create policy refunds_finance_request on refunds for insert with check (has_any_role(array['finance','super_admin']::app_role[]) and status = 'requested' and requested_by = auth.uid());
create policy refunds_manager_decide on refunds for update using (has_any_role(array['ops_manager','super_admin']::app_role[]));

-- Support
create policy tickets_own on tickets for select using (customer_id in (select my_customer_ids()));
create policy tickets_own_insert on tickets for insert with check (customer_id in (select my_customer_ids()));
create policy tickets_staff on tickets for all using (has_any_role(array['support','ops_manager','super_admin']::app_role[])) with check (has_any_role(array['support','ops_manager','super_admin']::app_role[]));
create policy tickets_finance_read on tickets for select using (has_role('finance'));
create policy ticket_msgs_own on ticket_messages for select using (ticket_id in (select id from tickets where customer_id in (select my_customer_ids())));
create policy ticket_msgs_own_insert on ticket_messages for insert with check (author_kind = 'customer' and ticket_id in (select id from tickets where customer_id in (select my_customer_ids())));
create policy ticket_msgs_staff on ticket_messages for all using (has_any_role(array['support','ops_manager','super_admin']::app_role[])) with check (has_any_role(array['support','ops_manager','super_admin']::app_role[]));

-- Operations and admin
create policy outbox_staff on notification_outbox for select using (has_any_role(array['support','ops_manager','super_admin']::app_role[]));
create policy settings_admin on settings for all using (has_any_role(array['super_admin']::app_role[])) with check (has_role('super_admin'));
create policy settings_manager_read on settings for select using (has_role('ops_manager'));
create policy approvals_staff_read on approvals for select using (requested_by = auth.uid() or has_any_role(array['ops_manager','super_admin']::app_role[]));
create policy approvals_insert on approvals for insert with check (is_staff() and requested_by = auth.uid());
create policy approvals_decide on approvals for update using (has_any_role(array['ops_manager','super_admin']::app_role[]) and requested_by <> auth.uid());
create policy audit_read on audit_log for select using (has_any_role(array['super_admin','ops_manager']::app_role[]));
create policy data_requests_staff on data_requests for all using (has_role('super_admin')) with check (has_role('super_admin'));
create policy data_requests_own on data_requests for select using (customer_id in (select my_customer_ids()));
create policy backups_admin on backup_runs for select using (has_any_role(array['super_admin','ops_manager']::app_role[]));
-- webhook_events and idempotency_keys: no policies, service role only.

revoke insert, update, delete on audit_log from authenticated, anon;

-- Function privileges: nothing executable by the public unless listed here.
revoke execute on function public.enqueue_shipment_notification(uuid, text) from public, anon, authenticated;
revoke execute on function public.shipment_balance_minor(uuid) from public, anon;
revoke execute on function public.transition_shipment(uuid, shipment_status, text, text, text, text) from public, anon;
revoke execute on function public.transition_consignment(uuid, shipment_status, text, text) from public, anon;
revoke execute on function public.anonymise_customer(uuid) from public, anon;
revoke execute on function public.gen_tracking_no() from public, anon, authenticated;
grant execute on function public.transition_shipment(uuid, shipment_status, text, text, text, text) to authenticated;
grant execute on function public.transition_consignment(uuid, shipment_status, text, text) to authenticated;
grant execute on function public.anonymise_customer(uuid) to authenticated;
grant execute on function public.shipment_balance_minor(uuid) to authenticated;

-- ---------------------------------------------------------------------
-- 15. Seed data
-- ---------------------------------------------------------------------
insert into branches (code, name, address, phone, timezone) values
 ('uk', 'UK warehouse and drop-off', 'Freeman''s Yard, LU7 9HL, United Kingdom', null, 'Europe/London'),
 ('gh', 'Ghana branch', 'Plot 8, 35-45 Ankwa Doboro, Nsawam Adoagyiri, Ghana', null, 'Africa/Accra');

insert into settings (key, value, description) values
 ('volumetric_auto_apply', 'false', 'If true, quotes suggest chargeable weight as the greater of actual and volumetric. Client answered no (13.3); keep false until confirmed.'),
 ('volumetric_divisor', '5000', 'Divisor for volumetric weight in cm^3 per kg'),
 ('quote_default_expiry_days', '14', 'Default quote validity'),
 ('notify_recipient_on_delivery_events', 'true', 'Message the Ghana recipient for out-for-delivery and delivered. Consent basis to be verified.'),
 ('storage_free_days', 'null', 'Free storage days at Ghana branch. Client to confirm.'),
 ('storage_fee_minor_per_day', 'null', 'Storage fee after free days. Client to confirm.'),
 ('manual_payment_approval_threshold_minor', '100000', 'Manual payments above this need manager approval (GBP minor units equivalent). Proposal.'),
 ('discount_approval_required', 'true', 'Discounts need manager approval'),
 ('retention_photos_months', 'null', 'Retention for intake and delivery photos. Needs legal review.'),
 ('retention_id_documents_days_after_clearance', 'null', 'Retention for ID images after clearance. Needs legal review.'),
 ('spn_gate_enabled', 'true', 'Block dispatch of sea consignments until a Ghana Smart Port Note code is recorded. Based on a Ghana Shippers Authority notice (effective 1 Feb 2026); confirm current status with the shipping line or forwarder.'),
 ('pod_require_scan', 'true', 'Rider must scan every package at handover before proof of delivery is accepted'),
 ('pod_pin_for_high_value', 'false', 'Optional recipient PIN at handover for high-value shipments; off until the client decides'),
 ('current_terms_slug', '"terms"', 'Policy slug customers accept before quote or booking');
