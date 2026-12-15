# Craft Enterprises vendor portal

One portal for Craft Enterprises, Craft Enterprises Corporate Gifting Solutions LLP and
Pavaki Enterprises. The team sees everything; each vendor sees only their own POs.

## Round 1 (this version)
- Logins: one shared team login; vendors get an email to set their own password.
- Team: Purchase orders (list, company filter, Add PO by typing lines, PO detail with
  "Received today", cancel), Settings (company letterhead details, PO series, sending
  email; vendors with "email login").
- Vendor: open POs with "Proof of delivery" and "Invoices" upload areas, View PO, closed POs.
- Database rules (supabase/migrations) enforce who can see and change what.

PO numbers look like `CE/26-27/0001` and restart every 1 April.

## Folders
- `supabase/migrations/` database tables and security rules
- `supabase/seed.sql` made-up sample data (test only)
- `src/app/` the screens
- `scripts/setup-logins.mjs` creates the team login
- `scripts/test-security.mjs` tries 41 ways to break the access rules (test database only)
