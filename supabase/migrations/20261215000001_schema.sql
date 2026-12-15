-- Craft Enterprises vendor portal: schema, security rules and file storage.
-- One shared database for all three companies.
--
-- Who is who:
--   * Team login: auth user whose app_metadata.role = 'team'. app_metadata can only be
--     set with the server's secret key, never from a browser.
--   * Vendor login: auth user linked from vendors.user_id.
-- Every rule below is enforced inside Postgres (row-level security, column grants and
-- triggers), so it holds even if someone bypasses the web pages.

-- ---------------------------------------------------------------------------
-- Types
-- ---------------------------------------------------------------------------
create type public.po_source as enum ('created_in_app', 'signed_po', 'whatsapp_approval');
create type public.document_type as enum ('invoice', 'proof_of_delivery');
create type public.document_status as enum ('reading', 'clean', 'held', 'approved', 'sent_back');

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------
create table public.companies (
  id               uuid primary key default gen_random_uuid(),
  name             text not null unique,
  address          text not null default '',
  gstin            text not null default '',
  po_prefix        text not null unique,          -- e.g. CE  ->  CE/26-27/0001
  next_po_number   integer not null default 1 check (next_po_number >= 1),
  po_series_fy     text,                          -- financial year the counter belongs to, e.g. 26-27
  sending_email    text not null default '',
  created_at       timestamptz not null default now()
);

create table public.vendors (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  gstin       text not null default '',
  email       text not null,
  user_id     uuid unique references auth.users (id) on delete set null,
  created_at  timestamptz not null default now()
);
create unique index vendors_email_key on public.vendors (lower(email));

create table public.purchase_orders (
  id               uuid primary key default gen_random_uuid(),
  company_id       uuid not null references public.companies (id),
  vendor_id        uuid not null references public.vendors (id),
  po_number        text not null,
  po_date          date not null,
  amount           numeric(14,2) not null default 0,   -- kept equal to the sum of its lines incl. GST
  source           public.po_source not null,
  approved_by      text not null,
  source_file      text,                               -- storage path of the signed PO / screenshot
  delivery_date    date,                               -- day goods were received at Bhiwandi
  emailed_at       timestamptz,
  first_opened_at  timestamptz,
  cancelled_at     timestamptz,
  created_at       timestamptz not null default now(),
  unique (company_id, po_number)
);
create index on public.purchase_orders (vendor_id);

create table public.po_lines (
  id                 uuid primary key default gen_random_uuid(),
  purchase_order_id  uuid not null references public.purchase_orders (id) on delete cascade,
  position           smallint not null default 1,
  item               text not null check (length(trim(item)) > 0),
  quantity           numeric(12,3) not null check (quantity > 0),
  rate               numeric(14,2) not null check (rate >= 0),
  gst_rate           numeric(5,2) not null check (gst_rate between 0 and 100)
);
create index on public.po_lines (purchase_order_id);

create table public.documents (
  id                 uuid primary key default gen_random_uuid(),
  purchase_order_id  uuid not null references public.purchase_orders (id),
  type               public.document_type not null,
  file               text not null unique,              -- storage path in bucket po-files
  file_name          text not null default '',           -- original name, for display
  uploaded_at        timestamptz not null default now(), -- always stamped by the database
  uploaded_by        uuid default auth.uid(),
  extracted          jsonb,  -- what was read: number, date, gstin, taxable, gst, total, lines[]
  line_results       jsonb,  -- per line: matched po_line id and 'matched' / 'differs' + detail
  status             public.document_status not null default 'reading'
);
create index on public.documents (purchase_order_id);

create table public.payments (
  id           uuid primary key default gen_random_uuid(),
  document_id  uuid not null references public.documents (id),
  paid_on      date not null,
  amount       numeric(14,2) not null check (amount > 0),
  utr          text not null default '',
  created_at   timestamptz not null default now()
);
create index on public.payments (document_id);

-- ---------------------------------------------------------------------------
-- Helper functions used by the rules
-- ---------------------------------------------------------------------------
create or replace function public.is_team() returns boolean
language sql stable
set search_path = ''
as $$
  select coalesce(auth.jwt() -> 'app_metadata' ->> 'role', '') = 'team'
$$;

-- Vendor row of the logged-in user (null for team / not logged in).
create or replace function public.my_vendor_id() returns uuid
language sql stable security definer
set search_path = ''
as $$
  select v.id from public.vendors v where v.user_id = auth.uid()
$$;

-- True if the PO belongs to the logged-in vendor.
create or replace function public.is_my_po(p_po uuid) returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.purchase_orders po
    join public.vendors v on v.id = po.vendor_id
    where po.id = p_po and v.user_id = auth.uid()
  )
$$;

-- True if the PO belongs to the logged-in vendor and can still take uploads.
create or replace function public.is_my_open_po(p_po uuid) returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.purchase_orders po
    join public.vendors v on v.id = po.vendor_id
    where po.id = p_po and v.user_id = auth.uid() and po.cancelled_at is null
  )
$$;

-- True if the file is really in storage (so a document row can't point at nothing).
create or replace function public.stored_file_exists(p_name text) returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (select 1 from storage.objects o where o.bucket_id = 'po-files' and o.name = p_name)
$$;

-- Today's date in India.
create or replace function public.today_ist() returns date
language sql stable
set search_path = ''
as $$ select (now() at time zone 'Asia/Kolkata')::date $$;

-- Financial year label for a date, e.g. 2026-12-15 -> '26-27'.
create or replace function public.fy_label(d date) returns text
language sql immutable
set search_path = ''
as $$
  select to_char(make_date(y, 1, 1), 'YY') || '-' || to_char(make_date(y + 1, 1, 1), 'YY')
  from (select case when extract(month from d) >= 4 then extract(year from d)::int
                    else extract(year from d)::int - 1 end as y) t
$$;

-- ---------------------------------------------------------------------------
-- Triggers
-- ---------------------------------------------------------------------------

-- Keep purchase_orders.amount = sum of lines including GST.
create or replace function public.refresh_po_amount() returns trigger
language plpgsql security definer
set search_path = ''
as $$
declare
  v_po uuid := coalesce(new.purchase_order_id, old.purchase_order_id);
begin
  update public.purchase_orders po
     set amount = coalesce((
           select round(sum(l.quantity * l.rate * (1 + l.gst_rate / 100)), 2)
           from public.po_lines l where l.purchase_order_id = v_po), 0)
   where po.id = v_po;
  if tg_op = 'UPDATE' and old.purchase_order_id is distinct from new.purchase_order_id then
    update public.purchase_orders po
       set amount = coalesce((
             select round(sum(l.quantity * l.rate * (1 + l.gst_rate / 100)), 2)
             from public.po_lines l where l.purchase_order_id = old.purchase_order_id), 0)
     where po.id = old.purchase_order_id;
  end if;
  return null;
end $$;

create trigger po_lines_amount
after insert or update or delete on public.po_lines
for each row execute function public.refresh_po_amount();

-- Documents: the database stamps uploaded_at and who uploaded. A logged-in user (vendor or
-- team) can never supply what was read or the status; only the server's secret key can.
create or replace function public.documents_before_insert() returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.uploaded_at := now();
  if auth.uid() is not null then
    new.uploaded_by := auth.uid();
  end if;
  if current_user in ('authenticated', 'anon') then
    new.status := 'reading';
    new.extracted := null;
    new.line_results := null;
  end if;
  return new;
end $$;

create trigger documents_stamp
before insert on public.documents
for each row execute function public.documents_before_insert();

-- Documents can never be moved, swapped or re-dated after upload, by anyone.
create or replace function public.documents_before_update() returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.uploaded_at is distinct from old.uploaded_at
     or new.uploaded_by is distinct from old.uploaded_by
     or new.file is distinct from old.file
     or new.purchase_order_id is distinct from old.purchase_order_id then
    raise exception 'uploaded_at, uploaded_by, file and purchase_order_id cannot be changed';
  end if;
  return new;
end $$;

create trigger documents_lock
before update on public.documents
for each row execute function public.documents_before_update();

-- ---------------------------------------------------------------------------
-- Privileges: start from nothing, then grant only what each role needs.
-- Row-level security then narrows which rows.
-- ---------------------------------------------------------------------------
revoke all on public.companies, public.vendors, public.purchase_orders, public.po_lines,
              public.documents, public.payments from anon, authenticated;

grant select on public.companies, public.vendors, public.purchase_orders, public.po_lines,
                public.documents, public.payments to authenticated;

-- Writes below are further limited to team users by the policies.
grant insert, update on public.companies to authenticated;
grant insert, update, delete on public.vendors to authenticated;
grant insert, update, delete on public.purchase_orders to authenticated;
grant insert, update, delete on public.po_lines to authenticated;
grant insert, update, delete on public.payments to authenticated;

-- Documents: a logged-in user may only supply these three columns (plus the display name).
grant insert (purchase_order_id, type, file, file_name) on public.documents to authenticated;
-- Team may change only the status (approve anyway / send back).
grant update (status) on public.documents to authenticated;

alter table public.companies       enable row level security;
alter table public.vendors         enable row level security;
alter table public.purchase_orders enable row level security;
alter table public.po_lines        enable row level security;
alter table public.documents       enable row level security;
alter table public.payments        enable row level security;

-- companies: everyone logged in can read (vendors see the letterhead on their PO).
create policy companies_read on public.companies for select to authenticated using (true);
create policy companies_team_insert on public.companies for insert to authenticated with check (public.is_team());
create policy companies_team_update on public.companies for update to authenticated using (public.is_team()) with check (public.is_team());

-- vendors
create policy vendors_read on public.vendors for select to authenticated
  using (public.is_team() or user_id = auth.uid());
create policy vendors_team_insert on public.vendors for insert to authenticated with check (public.is_team());
create policy vendors_team_update on public.vendors for update to authenticated using (public.is_team()) with check (public.is_team());
create policy vendors_team_delete on public.vendors for delete to authenticated using (public.is_team());

-- purchase_orders
create policy po_read on public.purchase_orders for select to authenticated
  using (public.is_team() or vendor_id = public.my_vendor_id());
create policy po_team_insert on public.purchase_orders for insert to authenticated with check (public.is_team());
create policy po_team_update on public.purchase_orders for update to authenticated using (public.is_team()) with check (public.is_team());
create policy po_team_delete on public.purchase_orders for delete to authenticated using (public.is_team());

-- po_lines
create policy lines_read on public.po_lines for select to authenticated
  using (public.is_team() or public.is_my_po(purchase_order_id));
create policy lines_team_insert on public.po_lines for insert to authenticated with check (public.is_team());
create policy lines_team_update on public.po_lines for update to authenticated using (public.is_team()) with check (public.is_team());
create policy lines_team_delete on public.po_lines for delete to authenticated using (public.is_team());

-- documents
create policy docs_read on public.documents for select to authenticated
  using (public.is_team() or public.is_my_po(purchase_order_id));
-- Vendor: only against their own, not-cancelled PO, and only a file they uploaded into
-- that PO's folder. Team may also upload on a vendor's behalf.
create policy docs_insert on public.documents for insert to authenticated
  with check (
    split_part(file, '/', 1) = purchase_order_id::text
    and split_part(file, '/', 2) = 'docs'
    and (public.is_team() or public.is_my_open_po(purchase_order_id))
    and public.stored_file_exists(file)
  );
create policy docs_team_update on public.documents for update to authenticated
  using (public.is_team()) with check (public.is_team());
-- No delete policy: nobody deletes a document from the browser.

-- payments
create policy payments_read on public.payments for select to authenticated
  using (
    public.is_team() or exists (
      select 1 from public.documents d
      where d.id = document_id and public.is_my_po(d.purchase_order_id))
  );
create policy payments_team_insert on public.payments for insert to authenticated with check (public.is_team());
create policy payments_team_update on public.payments for update to authenticated using (public.is_team()) with check (public.is_team());
create policy payments_team_delete on public.payments for delete to authenticated using (public.is_team());

-- ---------------------------------------------------------------------------
-- Functions the app calls
-- ---------------------------------------------------------------------------

-- Create a PO typed in the app, with its lines, taking the next number of the company's
-- series in one step. Numbers restart at 0001 every 1 April.
create or replace function public.create_po(
  p_company uuid, p_vendor uuid, p_approved_by text, p_lines jsonb
) returns uuid
language plpgsql
set search_path = ''
as $$
declare
  v_today date := public.today_ist();
  v_fy text := public.fy_label(v_today);
  v_prefix text;
  v_n integer;
  v_po uuid;
  v_line jsonb;
  v_pos smallint := 0;
begin
  if not public.is_team() then
    raise exception 'Only the team can create purchase orders' using errcode = '42501';
  end if;
  if p_lines is null or jsonb_typeof(p_lines) <> 'array' or jsonb_array_length(p_lines) = 0 then
    raise exception 'Add at least one line';
  end if;
  if coalesce(trim(p_approved_by), '') = '' then
    raise exception 'Say who approved this PO';
  end if;

  select po_prefix, case when po_series_fy = v_fy then next_po_number else 1 end
    into v_prefix, v_n
    from public.companies where id = p_company for update;
  if not found then raise exception 'Company not found'; end if;

  update public.companies set next_po_number = v_n + 1, po_series_fy = v_fy where id = p_company;

  insert into public.purchase_orders (company_id, vendor_id, po_number, po_date, source, approved_by)
  values (p_company, p_vendor, v_prefix || '/' || v_fy || '/' || lpad(v_n::text, 4, '0'),
          v_today, 'created_in_app', trim(p_approved_by))
  returning id into v_po;

  for v_line in select * from jsonb_array_elements(p_lines) loop
    v_pos := v_pos + 1;
    insert into public.po_lines (purchase_order_id, position, item, quantity, rate, gst_rate)
    values (v_po, v_pos, trim(v_line ->> 'item'), (v_line ->> 'quantity')::numeric,
            (v_line ->> 'rate')::numeric, (v_line ->> 'gst_rate')::numeric);
  end loop;

  return v_po;
end $$;

-- Called when a vendor opens a PO in the portal; records the first time only.
create or replace function public.mark_po_opened(p_po uuid) returns void
language plpgsql security definer
set search_path = ''
as $$
begin
  if public.is_my_po(p_po) then
    update public.purchase_orders set first_opened_at = now()
     where id = p_po and first_opened_at is null;
  end if;
end $$;

revoke execute on all functions in schema public from public, anon;
grant execute on function public.is_team(), public.my_vendor_id(), public.is_my_po(uuid),
  public.is_my_open_po(uuid), public.stored_file_exists(text), public.today_ist(), public.fy_label(date),
  public.create_po(uuid, uuid, text, jsonb), public.mark_po_opened(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- Worked-out figures (not stored). security_invoker makes them obey the rules above.
-- ---------------------------------------------------------------------------

-- One row per invoice: amount, due date (received date + 25 days), paid so far.
create view public.invoice_status with (security_invoker = true) as
select
  d.id as document_id,
  d.purchase_order_id,
  d.status,
  nullif(d.extracted ->> 'number', '') as invoice_number,
  (d.extracted ->> 'total')::numeric as invoice_total,
  po.delivery_date + 25 as due_date,
  coalesce(p.paid, 0) as paid_amount,
  p.last_paid_on,
  (p.paid is not null and p.paid >= coalesce((d.extracted ->> 'total')::numeric, 0) - 1) as is_paid
from public.documents d
join public.purchase_orders po on po.id = d.purchase_order_id
left join (
  select document_id, sum(amount) as paid, max(paid_on) as last_paid_on
  from public.payments group by document_id
) p on p.document_id = d.id
where d.type = 'invoice';

-- One row per PO with the totals the lists need.
create view public.po_overview with (security_invoker = true) as
select
  po.*,
  c.name as company_name,
  c.po_prefix as company_prefix,
  v.name as vendor_name,
  coalesce(inv.invoiced, 0) as invoiced_total,
  coalesce(inv.paid, 0) as paid_total,
  coalesce(inv.count, 0) as invoice_count,
  case
    when po.cancelled_at is not null then 'cancelled'
    when po.amount > 0 and coalesce(inv.paid, 0) >= po.amount - 1 then 'closed'
    when coalesce(inv.count, 0) > 0 then 'invoiced'
    when po.delivery_date is not null then 'received'
    when po.first_opened_at is not null then 'seen'
    when po.emailed_at is not null then 'emailed'
    else 'open'
  end as status
from public.purchase_orders po
join public.companies c on c.id = po.company_id
join public.vendors v on v.id = po.vendor_id
left join (
  select purchase_order_id,
         sum(invoice_total) filter (where status <> 'sent_back') as invoiced,
         sum(paid_amount) as paid,
         count(*) filter (where status <> 'sent_back') as count
  from public.invoice_status group by purchase_order_id
) inv on inv.purchase_order_id = po.id;

revoke all on public.invoice_status, public.po_overview from anon, authenticated;
grant select on public.invoice_status, public.po_overview to authenticated;

-- ---------------------------------------------------------------------------
-- File storage: one private bucket. Paths: <po id>/docs/<file>  (vendor uploads)
--                                         source/<file>         (team: signed POs etc.)
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('po-files', 'po-files', false, 15728640,
        array['application/pdf', 'image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create or replace function public.storage_po_id(p_name text) returns uuid
language plpgsql immutable
set search_path = ''
as $$
begin
  return split_part(p_name, '/', 1)::uuid;
exception when others then
  return null;
end $$;
grant execute on function public.storage_po_id(text) to authenticated;

create policy po_files_read on storage.objects for select to authenticated
  using (bucket_id = 'po-files' and (
    public.is_team() or public.is_my_po(public.storage_po_id(name))));

create policy po_files_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'po-files' and (
    public.is_team()
    or (split_part(name, '/', 2) = 'docs' and public.is_my_open_po(public.storage_po_id(name)))));

-- Only the team may replace or delete stored files; vendors never can.
create policy po_files_team_update on storage.objects for update to authenticated
  using (bucket_id = 'po-files' and public.is_team());
create policy po_files_team_delete on storage.objects for delete to authenticated
  using (bucket_id = 'po-files' and public.is_team());
