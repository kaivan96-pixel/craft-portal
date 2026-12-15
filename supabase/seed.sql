-- Made-up sample data for testing. Addresses, GSTINs, vendors and POs are all fictional.
-- Logins are created separately by scripts/create-users.mjs.

insert into public.companies (id, name, address, gstin, po_prefix, next_po_number, po_series_fy, sending_email) values
  ('11111111-0000-0000-0000-000000000001', 'Craft Enterprises',
   'Unit 4, Sample Industrial Estate, Bhiwandi, Thane, Maharashtra 421302',
   '27AAAAA0000A1Z5', 'CE', 4, '26-27', 'po@example.com'),
  ('11111111-0000-0000-0000-000000000002', 'Craft Enterprises Corporate Gifting Solutions LLP',
   'Unit 4, Sample Industrial Estate, Bhiwandi, Thane, Maharashtra 421302',
   '27BBBBB1111B1Z6', 'CGS', 3, '26-27', 'po@example.com'),
  ('11111111-0000-0000-0000-000000000003', 'Pavaki Enterprises',
   'Unit 4, Sample Industrial Estate, Bhiwandi, Thane, Maharashtra 421302',
   '27CCCCC2222C1Z7', 'PE', 2, '26-27', 'po@example.com');

insert into public.vendors (id, name, gstin, email) values
  ('22222222-0000-0000-0000-000000000001', 'Sunrise Packaging Works', '27DDDDD3333D1Z8', 'sunrise@example.com'),
  ('22222222-0000-0000-0000-000000000002', 'Mehta Brass & Gifts',     '24EEEEE4444E1Z9', 'mehta@example.com'),
  ('22222222-0000-0000-0000-000000000003', 'Konkan Leather Crafts',   '27FFFFF5555F1Z1', 'konkan@example.com'),
  ('22222222-0000-0000-0000-000000000004', 'Delhi Print House',       '07GGGGG6666G1Z2', 'delhiprint@example.com');

insert into public.purchase_orders (id, company_id, vendor_id, po_number, po_date, source, approved_by, delivery_date, emailed_at, first_opened_at) values
  ('33333333-0000-0000-0000-000000000001', '11111111-0000-0000-0000-000000000001', '22222222-0000-0000-0000-000000000001',
   'CE/26-27/0001', '2026-11-20', 'created_in_app', 'Director A', '2026-12-02', '2026-11-20 11:05+05:30', '2026-11-20 13:40+05:30'),
  ('33333333-0000-0000-0000-000000000002', '11111111-0000-0000-0000-000000000001', '22222222-0000-0000-0000-000000000002',
   'CE/26-27/0002', '2026-11-28', 'signed_po', 'Director B', null, '2026-11-28 16:00+05:30', null),
  ('33333333-0000-0000-0000-000000000003', '11111111-0000-0000-0000-000000000001', '22222222-0000-0000-0000-000000000001',
   'CE/26-27/0003', '2026-12-10', 'created_in_app', 'Director A', null, null, null),
  ('33333333-0000-0000-0000-000000000004', '11111111-0000-0000-0000-000000000002', '22222222-0000-0000-0000-000000000003',
   'CGS/26-27/0001', '2026-11-15', 'whatsapp_approval', 'Director A', '2026-11-25', '2026-11-15 10:00+05:30', '2026-11-15 10:30+05:30'),
  ('33333333-0000-0000-0000-000000000005', '11111111-0000-0000-0000-000000000002', '22222222-0000-0000-0000-000000000001',
   'CGS/26-27/0002', '2026-12-05', 'created_in_app', 'Director B', null, '2026-12-05 12:00+05:30', null),
  ('33333333-0000-0000-0000-000000000006', '11111111-0000-0000-0000-000000000003', '22222222-0000-0000-0000-000000000004',
   'PE/26-27/0001', '2026-12-01', 'created_in_app', 'Director A', null, null, null);

insert into public.po_lines (purchase_order_id, position, item, quantity, rate, gst_rate) values
  ('33333333-0000-0000-0000-000000000001', 1, 'Kraft gift box 10x10x4 in', 500, 42.00, 18),
  ('33333333-0000-0000-0000-000000000001', 2, 'Tissue paper, ivory', 1000, 3.50, 12),
  ('33333333-0000-0000-0000-000000000002', 1, 'Brass diya set of 2', 200, 310.00, 12),
  ('33333333-0000-0000-0000-000000000003', 1, 'Rigid box with magnetic lid', 300, 95.00, 18),
  ('33333333-0000-0000-0000-000000000003', 2, 'Satin ribbon, 1 inch, gold', 50, 120.00, 5),
  ('33333333-0000-0000-0000-000000000004', 1, 'Leather card holder, tan', 150, 260.00, 12),
  ('33333333-0000-0000-0000-000000000004', 2, 'Debossing with logo', 150, 15.00, 18),
  ('33333333-0000-0000-0000-000000000005', 1, 'Corrugated shipper box', 400, 28.00, 18),
  ('33333333-0000-0000-0000-000000000006', 1, 'Printed greeting card A6', 1000, 9.00, 18);
