import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Page } from "@/components/ui";
import { PrintButton } from "@/components/PrintButton";
import { PoDocument, PO_DOC_SELECT, toPoDoc } from "@/components/PoDocument";

export default async function VendorPo({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: po } = await supabase.from("purchase_orders").select(PO_DOC_SELECT).eq("id", id).maybeSingle();
  if (!po) notFound(); // also what another vendor sees: the database returns nothing
  await supabase.rpc("mark_po_opened", { p_po: id });
  const { data: lines } = await supabase.from("po_lines").select("id, item, quantity, rate, gst_rate").eq("purchase_order_id", id).order("position");
  return (
    <Page title={`Purchase order ${po.po_number}`} back={{ href: "/vendor", label: "My purchase orders" }} action={<PrintButton />}>
      <PoDocument po={toPoDoc(po, lines)} />
    </Page>
  );
}
