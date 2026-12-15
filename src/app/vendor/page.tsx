import Link from "next/link";
import { requireVendor } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { Card, Empty, Notice, Page } from "@/components/ui";
import { DocumentList, type Doc } from "@/components/DocumentList";
import { day, inr } from "@/lib/format";
import { UploadArea } from "./UploadArea";

export default async function VendorHome() {
  const me = await requireVendor();
  const supabase = await createClient();
  const [{ data: pos }, { data: docs }, { data: inv }] = await Promise.all([
    supabase.from("po_overview")
      .select("id, po_number, po_date, amount, company_name, delivery_date, invoiced_total, status")
      .eq("vendor_id", me.vendorId).neq("status", "cancelled").order("po_date", { ascending: false }),
    supabase.from("documents").select("id, purchase_order_id, type, file_name, uploaded_at, status, extracted").order("uploaded_at", { ascending: false }),
    supabase.from("invoice_status").select("document_id, status, due_date, is_paid, last_paid_on"),
  ]);
  const open = (pos ?? []).filter((p) => p.status !== "closed");
  const closed = (pos ?? []).filter((p) => p.status === "closed");

  // "Due 6 Jan" / "Paid 6 Jan" for invoices that have passed checks.
  const payStatus: Record<string, string> = {};
  for (const i of inv ?? []) {
    if (i.is_paid) payStatus[i.document_id] = `Paid ${day(i.last_paid_on, false)}`;
    else if (i.due_date && (i.status === "clean" || i.status === "approved")) payStatus[i.document_id] = `Due ${day(i.due_date, false)}`;
  }

  return (
    <Page title="Open purchase orders">
      {open.length === 0 && <Card><Empty>No open purchase orders right now.</Empty></Card>}
      {open.map((p) => {
        const mine = (docs ?? []).filter((d) => d.purchase_order_id === p.id) as (Doc & { purchase_order_id: string })[];
        const over = Number(p.invoiced_total) > Number(p.amount);
        return (
          <Card key={p.id}>
            <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="text-lg font-semibold">{p.po_number}</div>
                <div className="text-sm text-muted">{day(p.po_date)} · {p.company_name}</div>
              </div>
              <Link href={`/vendor/po/${p.id}`} className="rounded-full border border-line px-4 py-1.5 text-sm hover:bg-page">View PO</Link>
            </div>

            <dl className="mb-5 grid grid-cols-2 gap-4 text-sm">
              <div>
                <dt className="text-xs text-muted">Received at Bhiwandi</dt>
                <dd className="mt-0.5">{p.delivery_date ? day(p.delivery_date) : "Not yet"}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted">Invoiced so far</dt>
                <dd className="mt-0.5 tabular-nums">{inr(p.invoiced_total)} <span className="text-muted">of {inr(p.amount)}</span></dd>
              </div>
            </dl>
            {over && <div className="mb-5"><Notice tone="red">Invoices on this PO add up to more than the PO value.</Notice></div>}

            <div className="grid gap-5 sm:grid-cols-2">
              <section>
                <h3 className="mb-2 text-sm font-medium">Proof of delivery</h3>
                <UploadArea poId={p.id} type="proof_of_delivery" label="Upload signed challan" hint="PDF or photo" />
                <DocumentList docs={mine.filter((d) => d.type === "proof_of_delivery")} />
              </section>
              <section>
                <h3 className="mb-2 text-sm font-medium">Invoices</h3>
                <UploadArea poId={p.id} type="invoice" label="Upload invoice" hint="PDF or photo · add as many as needed" />
                <DocumentList docs={mine.filter((d) => d.type === "invoice")} payStatus={payStatus} />
              </section>
            </div>
          </Card>
        );
      })}

      {closed.length > 0 && (
        <Card>
          <h2 className="mb-2 text-base font-semibold">Closed POs</h2>
          <ul className="divide-y divide-line text-sm">
            {closed.map((p) => (
              <li key={p.id} className="flex items-center justify-between py-2.5">
                <Link href={`/vendor/po/${p.id}`} className="hover:text-accent">{p.po_number}</Link>
                <span className="text-muted">{inr(p.amount)} · paid</span>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </Page>
  );
}
