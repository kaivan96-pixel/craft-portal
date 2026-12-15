import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Card, Page } from "@/components/ui";
import { PoLines } from "@/components/PoLines";
import { PrintButton } from "@/components/PrintButton";
import { day } from "@/lib/format";

export default async function VendorPo({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: po } = await supabase.from("purchase_orders")
    .select("id, po_number, po_date, amount, approved_by, cancelled_at, companies(name, address, gstin), vendors(name, gstin)")
    .eq("id", id).maybeSingle();
  if (!po) notFound(); // also what another vendor sees: the database returns nothing
  await supabase.rpc("mark_po_opened", { p_po: id });
  const { data: lines } = await supabase.from("po_lines").select("id, item, quantity, rate, gst_rate").eq("purchase_order_id", id).order("position");
  const c = po.companies as unknown as { name: string; address: string; gstin: string };
  const v = po.vendors as unknown as { name: string; gstin: string };

  return (
    <Page title={`Purchase order ${po.po_number}`} back={{ href: "/vendor", label: "My purchase orders" }} action={<PrintButton />}>
      <Card>
        <div className="mb-6 border-b border-line pb-5">
          <div className="text-lg font-semibold">{c.name}</div>
          <div className="whitespace-pre-line text-sm text-muted">{c.address}</div>
          {c.gstin && <div className="text-sm text-muted">GSTIN {c.gstin}</div>}
        </div>
        <dl className="mb-6 grid gap-4 text-sm sm:grid-cols-3">
          <div><dt className="text-xs text-muted">To</dt><dd>{v.name}{v.gstin && <div className="text-muted">GSTIN {v.gstin}</div>}</dd></div>
          <div><dt className="text-xs text-muted">PO number</dt><dd>{po.po_number}</dd></div>
          <div><dt className="text-xs text-muted">PO date</dt><dd>{day(po.po_date)}</dd></div>
        </dl>
        <PoLines lines={(lines ?? []).map((l) => ({ ...l, quantity: Number(l.quantity), rate: Number(l.rate), gst_rate: Number(l.gst_rate) }))} total={Number(po.amount)} />
        <p className="mt-6 text-sm text-muted">Deliver to: Craft Enterprises warehouse, Bhiwandi. Please quote the PO number on your invoice.</p>
      </Card>
    </Page>
  );
}
