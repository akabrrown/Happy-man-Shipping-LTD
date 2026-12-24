-- =====================================================================
-- Happy Men Shipping Platform - Initial Published Policies & Content Seed
-- =====================================================================

insert into policy_versions (slug, version, title, body_md, status, requires_reaccept, published_at)
values
  ('terms', 1, 'Shipping Terms and Conditions',
   '## 1. Scope of Service\nHappy Men Shipping Ltd. (UK-registered) provides air and sea freight, UK collection, warehousing, and door-to-door delivery across all regions of Ghana.\n\n## 2. Quotations & Pricing\nQuotes are valid until the stated expiry date. Final charges may reflect verified weight, dimensions, packaging, and agreed optional services. Unless explicitly stated, Ghana-side port terminal handling, customs inspection, import duties, and taxes are payable by the receiver.\n\n## 3. Prohibited & Restricted Items\nAll liquids must be boxed or wrapped securely. Hazardous goods, undeclared batteries, aerosols, and illegal items are strictly prohibited.\n\n## 4. Liability & Claims\nReport any damage or missing items within 48 hours of delivery with supporting photos and your tracking number.',
   'published', false, now()),
  ('privacy', 1, 'Privacy Policy',
   '## Data Controller\nHappy Men Shipping Ltd. processes sender and recipient contact details, shipment records, and delivery proof under UK GDPR (Data Protection Act 2018) and the Ghana Data Protection Act, 2012 (Act 843).\n\n## Data Minimisation & Retention\nGovernment ID is collected only when legally required for customs clearance and is stored in restricted encrypted storage. You may withdraw WhatsApp/SMS consent or request account deletion from your portal settings.',
   'published', false, now()),
  ('cookies', 1, 'Cookie Notice',
   '## Essential Cookies\nWe use strictly necessary cookies for authentication, security, and session continuity. Non-essential analytics cookies are loaded only after your explicit consent.',
   'published', false, now()),
  ('prohibited-items', 1, 'Prohibited and Restricted Items Policy',
   '## Restricted (Special Packaging Required)\n- **Liquids**: Must be tightly sealed, boxed, or wrapped to prevent leakage.\n- **Electronics & Batteries (Air Freight)**: Subject to airline dangerous-goods limits.\n\n## Strictly Prohibited\n- Firearms, ammunition, explosives, flammable gases, narcotics, counterfeit currency, and perishable fresh food.',
   'published', false, now()),
  ('claims', 1, 'Damaged or Lost Package and Claims Policy',
   '## Reporting Window\nInspect packages upon handover. Note visible damage with the rider or branch staff immediately and open a support ticket with photos within 48 hours.',
   'published', false, now()),
  ('refunds', 1, 'Refund and Cancellation Policy',
   '## Before UK Warehouse Intake\nBookings may be edited or cancelled before warehouse intake. Approved refunds are processed back to the original payment method.',
   'published', false, now()),
  ('delivery-storage', 1, 'Delivery, Collection and Storage Policy',
   '## Home Delivery & Branch Pick-Up\nHome delivery across Ghana is our standard service. Uncollected branch-pickup or held packages may incur storage charges after the free holding period.',
   'published', false, now()),
  ('customs-duties', 1, 'Customs and Import Duties Responsibility',
   '## Shipper Inventory & Smart Port Note\nEvery Ghana-bound shipment requires an accurate itemised Shipper''s Inventory in English. Sea consignments require a valid Ghana Smart Port Note (SPN) prior to dispatch. Ghana customs duties and port charges remain the responsibility of the receiver unless otherwise agreed in writing.',
   'published', false, now())
on conflict (slug, version) do nothing;

insert into departures (mode, departs_on, book_by, note, active)
values
  ('sea', (current_date + interval '7 days')::date, (current_date + interval '5 days')::date, 'Weekly UK-to-Tema sea container sailing', true),
  ('air', (current_date + interval '4 days')::date, (current_date + interval '2 days')::date, 'Weekly London-to-Accra air freight consolidation', true)
on conflict do nothing;

insert into content_items (kind, slug, draft, published, status, published_at, sort_order)
values
  ('faq', 'transit-times',
   '{"question":"How often do shipments depart the UK?","answer":"Both air freight and sea freight consignments depart weekly from our UK warehouse at Freeman''s Yard, LU7 9HL. Contact us on WhatsApp for the next cut-off date.","category":"Sending"}'::jsonb,
   '{"question":"How often do shipments depart the UK?","answer":"Both air freight and sea freight consignments depart weekly from our UK warehouse at Freeman''s Yard, LU7 9HL. Contact us on WhatsApp for the next cut-off date.","category":"Sending"}'::jsonb,
   'published', now(), 1),
  ('faq', 'liquids-packaging',
   '{"question":"Can I send liquids, toiletries, or oils?","answer":"Yes, provided all liquids are securely sealed, boxed, or wrapped to protect surrounding cargo. See our Prohibited & Restricted Items policy for full guidance.","category":"Sending"}'::jsonb,
   '{"question":"Can I send liquids, toiletries, or oils?","answer":"Yes, provided all liquids are securely sealed, boxed, or wrapped to protect surrounding cargo. See our Prohibited & Restricted Items policy for full guidance.","category":"Sending"}'::jsonb,
   'published', now(), 2),
  ('faq', 'custom-quotes',
   '{"question":"Why do you provide custom quotes instead of a flat rate table?","answer":"Every shipment varies by freight mode, item category, collection postcode, and Ghana delivery region. Request a quote in under two minutes and we reply within 4 working hours.","category":"Prices"}'::jsonb,
   '{"question":"Why do you provide custom quotes instead of a flat rate table?","answer":"Every shipment varies by freight mode, item category, collection postcode, and Ghana delivery region. Request a quote in under two minutes and we reply within 4 working hours.","category":"Prices"}'::jsonb,
   'published', now(), 3),
  ('faq', 'customs-duties',
   '{"question":"Are Ghana customs duties included in my shipping quote?","answer":"Unless explicitly listed on your quote, Ghana port charges, customs inspection, and import duties are payable by the receiver upon clearance.","category":"Customs"}'::jsonb,
   '{"question":"Are Ghana customs duties included in my shipping quote?","answer":"Unless explicitly listed on your quote, Ghana port charges, customs inspection, and import duties are payable by the receiver upon clearance.","category":"Customs"}'::jsonb,
   'published', now(), 4),
  ('faq', 'payment-methods',
   '{"question":"Which payment methods do you accept?","answer":"We accept UK bank transfer (GBP), Ghana bank transfer (GHS), Mobile Money (MTN MoMo, Telecel Cash, AT), debit/credit cards, and cash at our branches.","category":"Payments"}'::jsonb,
   '{"question":"Which payment methods do you accept?","answer":"We accept UK bank transfer (GBP), Ghana bank transfer (GHS), Mobile Money (MTN MoMo, Telecel Cash, AT), debit/credit cards, and cash at our branches.","category":"Payments"}'::jsonb,
   'published', now(), 5)
on conflict (kind, slug) do nothing;
