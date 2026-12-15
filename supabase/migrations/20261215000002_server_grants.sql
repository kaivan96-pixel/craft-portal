-- The server (secret key, role service_role) writes what was read from files, payments
-- from the server side, and links vendor logins. Grant it explicitly: newer Supabase
-- projects no longer give it access to new tables automatically.
grant usage on schema public to service_role;
grant all on public.companies, public.vendors, public.purchase_orders, public.po_lines,
             public.documents, public.payments to service_role;
grant select on public.invoice_status, public.po_overview to service_role;
grant execute on all functions in schema public to service_role;
