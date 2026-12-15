// Tries to break the access rules through the same public API a browser uses.
// Run against a test database only:  node --env-file=.env.local scripts/test-security.mjs
import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const pub = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const admin = createClient(url, process.env.SUPABASE_SECRET_KEY, { auth: { persistSession: false } });
const PO = (n) => `33333333-0000-0000-0000-00000000000${n}`;
let pass = 0, fail = 0;
const check = (name, ok, extra = "") => {
  if (ok) pass++; else fail++;
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${ok ? "" : "  " + extra}`);
};
async function login(email, password) {
  const c = createClient(url, pub, { auth: { persistSession: false } });
  const { error } = await c.auth.signInWithPassword({ email, password });
  if (error) throw error;
  return c;
}
const pdf = new Blob(["%PDF-1.4\n%test\n"], { type: "application/pdf" });
const rnd = () => Math.random().toString(36).slice(2);

const sunrise = await login("sunrise@example.com", "vendor-pass-123"); // owns PO 1, 3, 5
const mehta = await login("mehta@example.com", "vendor-pass-123");     // owns PO 2
const team = await login("team@example.com", "team-pass-123");
const anon = createClient(url, pub, { auth: { persistSession: false } });

// --- Reading ---
{
  const { data } = await sunrise.from("purchase_orders").select("id");
  const ids = (data ?? []).map((r) => r.id).sort();
  check("vendor sees only own POs", JSON.stringify(ids) === JSON.stringify([PO(1), PO(3), PO(5)]), JSON.stringify(ids));
  const { data: l } = await sunrise.from("po_lines").select("id").eq("purchase_order_id", PO(2));
  check("vendor cannot read another vendor's PO lines", l?.length === 0);
  const { data: v } = await sunrise.from("vendors").select("name");
  check("vendor sees only own vendor record", v?.length === 1 && v[0].name === "Sunrise Packaging Works", JSON.stringify(v));
  const { data: o } = await sunrise.from("po_overview").select("id");
  check("vendor overview view also filtered", o?.length === 3, String(o?.length));
  const { data: a } = await anon.from("purchase_orders").select("id");
  check("not logged in: sees no POs", !a || a.length === 0);
  const { data: t } = await team.from("purchase_orders").select("id");
  check("team sees all POs", t?.length === 6, String(t?.length));
}

// --- Vendor cannot change POs or lines ---
{
  await sunrise.from("purchase_orders").update({ amount: 1, delivery_date: "2020-01-01" }).eq("id", PO(1));
  const { data } = await admin.from("purchase_orders").select("amount, delivery_date").eq("id", PO(1)).single();
  check("vendor cannot edit own PO", Number(data.amount) > 1 && data.delivery_date === "2026-12-02", JSON.stringify(data));
  const { error } = await sunrise.from("purchase_orders").insert({ company_id: "11111111-0000-0000-0000-000000000001", vendor_id: "22222222-0000-0000-0000-000000000001", po_number: "X", po_date: "2026-12-01", source: "signed_po", approved_by: "me" });
  check("vendor cannot create PO", !!error);
  const { error: e2 } = await sunrise.from("po_lines").insert({ purchase_order_id: PO(1), item: "x", quantity: 1, rate: 1, gst_rate: 0 });
  check("vendor cannot add PO line", !!e2);
  await sunrise.from("po_lines").delete().eq("purchase_order_id", PO(1));
  const { count } = await admin.from("po_lines").select("id", { count: "exact", head: true }).eq("purchase_order_id", PO(1));
  check("vendor cannot delete PO lines", count === 2, String(count));
  const { error: e3 } = await sunrise.rpc("create_po", { p_company: "11111111-0000-0000-0000-000000000001", p_vendor: "22222222-0000-0000-0000-000000000001", p_approved_by: "x", p_lines: [{ item: "a", quantity: 1, rate: 1, gst_rate: 0 }] });
  check("vendor cannot call create_po", !!e3);
  await sunrise.from("companies").update({ next_po_number: 999 }).neq("id", "00000000-0000-0000-0000-000000000000");
  const { data: c } = await admin.from("companies").select("next_po_number").eq("po_prefix", "CE").single();
  check("vendor cannot change company settings", c.next_po_number !== 999);
  const { error: e4 } = await sunrise.from("payments").insert({ document_id: "00000000-0000-0000-0000-000000000000", paid_on: "2026-12-01", amount: 5 });
  check("vendor cannot add payments", !!e4);
  // Trying to promote yourself: user_metadata is user-editable, app_metadata is not.
  await sunrise.auth.updateUser({ data: { role: "team" } });
  await sunrise.auth.refreshSession();
  const { data: again } = await sunrise.from("purchase_orders").select("id");
  check("vendor cannot make themselves team", again?.length === 3, String(again?.length));
}

// --- Uploads ---
let mehtaPath;
{
  mehtaPath = `${PO(2)}/docs/${rnd()}.pdf`;
  const { error } = await mehta.storage.from("po-files").upload(mehtaPath, pdf);
  check("vendor can upload to own PO", !error, error?.message);
}
let sunrisePath = `${PO(1)}/docs/${rnd()}.pdf`;
{
  const { error } = await sunrise.storage.from("po-files").upload(sunrisePath, pdf);
  check("vendor can upload to own PO (2)", !error, error?.message);
  const { error: e1 } = await sunrise.storage.from("po-files").upload(`${PO(2)}/docs/${rnd()}.pdf`, pdf);
  check("vendor cannot upload to another vendor's PO", !!e1);
  const { error: e2 } = await sunrise.storage.from("po-files").upload(`${PO(1)}/source/${rnd()}.pdf`, pdf);
  check("vendor cannot upload outside the docs folder", !!e2);
  const { error: e3 } = await sunrise.storage.from("po-files").upload(sunrisePath, pdf, { upsert: true });
  check("vendor cannot overwrite an uploaded file", !!e3);
  await sunrise.storage.from("po-files").remove([sunrisePath]);
  const { data: still } = await admin.storage.from("po-files").list(`${PO(1)}/docs`);
  check("vendor cannot delete an uploaded file", still?.some((f) => sunrisePath.endsWith(f.name)));
  const { error: e4 } = await sunrise.storage.from("po-files").download(mehtaPath);
  check("vendor cannot download another vendor's file", !!e4);
  const exe = new Blob(["MZ"], { type: "application/x-msdownload" });
  const { error: e5 } = await sunrise.storage.from("po-files").upload(`${PO(1)}/docs/${rnd()}.exe`, exe);
  check("only PDF and photos accepted", !!e5);
}

// --- Document rows ---
let docId;
{
  const before = Date.now();
  const { error: e1 } = await sunrise.from("documents").insert({ purchase_order_id: PO(1), type: "invoice", file: sunrisePath, uploaded_at: "2020-01-01T00:00:00Z" });
  check("vendor cannot set uploaded_at", !!e1);
  const { error: e2 } = await sunrise.from("documents").insert({ purchase_order_id: PO(1), type: "invoice", file: sunrisePath, status: "approved" });
  check("vendor cannot set status", !!e2);
  const { error: e3 } = await sunrise.from("documents").insert({ purchase_order_id: PO(1), type: "invoice", file: sunrisePath, extracted: { total: 1 } });
  check("vendor cannot set values read from the file", !!e3);
  const { error: e4 } = await sunrise.from("documents").insert({ purchase_order_id: PO(2), type: "invoice", file: mehtaPath });
  check("vendor cannot add document to another vendor's PO", !!e4);
  const { error: e5 } = await sunrise.from("documents").insert({ purchase_order_id: PO(1), type: "invoice", file: `${PO(1)}/docs/does-not-exist.pdf` });
  check("document must point at a real uploaded file", !!e5);
  const { data, error } = await sunrise.from("documents").insert({ purchase_order_id: PO(1), type: "invoice", file: sunrisePath, file_name: "inv.pdf" }).select().single();
  check("vendor can add document to own PO", !error, error?.message);
  docId = data?.id;
  const t = new Date(data?.uploaded_at).getTime();
  check("uploaded_at stamped by server", Math.abs(t - before) < 60000 && data?.status === "reading", data?.uploaded_at);
  await sunrise.from("documents").update({ type: "proof_of_delivery" }).eq("id", docId);
  const { error: e6 } = await sunrise.from("documents").update({ status: "approved" }).eq("id", docId);
  const { data: d2 } = await admin.from("documents").select("type,status").eq("id", docId).single();
  check("vendor cannot change a document after upload", d2.type === "invoice" && d2.status === "reading", JSON.stringify({ d2, e6: e6?.message }));
  await sunrise.from("documents").delete().eq("id", docId);
  const { data: d3 } = await admin.from("documents").select("id").eq("id", docId);
  check("vendor cannot delete a document", d3?.length === 1);
}

// --- Team ---
{
  const { error: e1 } = await team.from("documents").update({ uploaded_at: "2020-01-01T00:00:00Z" }).eq("id", docId);
  check("team cannot change uploaded_at either", !!e1);
  const { error: e2 } = await team.from("documents").update({ extracted: { total: 5 } }).eq("id", docId);
  check("team cannot type over values read from the file", !!e2);
  const { error: e3 } = await admin.from("documents").update({ uploaded_at: "2020-01-01T00:00:00Z" }).eq("id", docId);
  check("even the server cannot change uploaded_at", !!e3);
  const { error: e4 } = await team.from("documents").update({ status: "approved" }).eq("id", docId);
  check("team can approve a document", !e4, e4?.message);
  const { data: id, error } = await team.rpc("create_po", {
    p_company: "11111111-0000-0000-0000-000000000001", p_vendor: "22222222-0000-0000-0000-000000000003",
    p_approved_by: "Director A", p_lines: [{ item: "Box", quantity: 10, rate: 100, gst_rate: 18 }, { item: "Card", quantity: 10, rate: 10, gst_rate: 5 }],
  });
  check("team can create a PO", !error, error?.message);
  const { data: po } = await team.from("purchase_orders").select("po_number, amount").eq("id", id).single();
  check("PO number comes from the company's series", po?.po_number === "CE/26-27/0004", po?.po_number);
  check("PO amount = lines incl. GST", Number(po?.amount) === 1285, String(po?.amount));
  const { data: id2 } = await team.rpc("create_po", { p_company: "11111111-0000-0000-0000-000000000001", p_vendor: "22222222-0000-0000-0000-000000000003", p_approved_by: "Director A", p_lines: [{ item: "Box", quantity: 1, rate: 1, gst_rate: 0 }] });
  const { data: po2 } = await team.from("purchase_orders").select("po_number").eq("id", id2).single();
  check("next PO takes the next number", po2?.po_number === "CE/26-27/0005", po2?.po_number);
}

// --- First opened ---
{
  await sunrise.rpc("mark_po_opened", { p_po: PO(2) });
  const { data: a } = await admin.from("purchase_orders").select("first_opened_at").eq("id", PO(2)).single();
  check("vendor cannot mark someone else's PO as opened", a.first_opened_at === null);
  await sunrise.rpc("mark_po_opened", { p_po: PO(3) });
  const { data: b } = await admin.from("purchase_orders").select("first_opened_at").eq("id", PO(3)).single();
  check("opening own PO records first_opened_at", !!b.first_opened_at);
}

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
