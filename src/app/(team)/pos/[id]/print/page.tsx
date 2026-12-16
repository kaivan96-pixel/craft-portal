import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Page } from "@/components/ui";
import { PrintButton } from "@/components/PrintButton";
import { PoDocument, PO_DOC_SELECT, toPoDoc } from "@/components/PoDocument";

// Team copy of the PO for saving as PDF. Does not count as the vendor opening it.
export default async function TeamPoPrint({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: po } = await supabase.from("purchase_orders").select(PO_DOC_SELECT).eq("id", id).maybeSingle();
  if (!po) notFound();
  const { data: lines } = await supabase.from("po_lines").select("id, item, quantity, rate, gst_rate").eq("purchase_order_id", id).order("position");
  return (
    <Page title={`Purchase order ${po.po_number}`} back={{ href: `/pos/${id}`, label: po.po_number }} action={<PrintButton />}>
      <PoDocument po={toPoDoc(po, lines)} />
      <p className="no-print text-center text-sm text-muted">Tip: in the print window, choose “Save as PDF” as the printer.</p>
    </Page>
  );
}
