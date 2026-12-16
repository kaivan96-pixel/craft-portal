import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Badge, Button, Card, CardTitle, Empty, LinkButton, Notice, Page, PO_STATUS, inputClass } from "@/components/ui";
import { PoLines } from "@/components/PoLines";
import { DocumentList, type Doc } from "@/components/DocumentList";
import { day, dayTime, inr, todayIST } from "@/lib/format";
import { PAYMENT_DAYS, addDays } from "@/lib/due";
import { cancelPo, setReceived, uncancelPo } from "../actions";

const SOURCE = { created_in_app: "Created here", signed_po: "Signed PO upload", whatsapp_approval: "WhatsApp approval" };

export default async function PoDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: po } = await supabase.from("po_overview").select("*").eq("id", id).maybeSingle();
  if (!po) notFound();

  const [{ data: lines }, { data: docs }, { data: invoices }] = await Promise.all([
    supabase.from("po_lines").select("id, item, quantity, rate, gst_rate").eq("purchase_order_id", id).order("position"),
    supabase.from("documents").select("id, type, file, file_name, uploaded_at, status, extracted").eq("purchase_order_id", id).order("uploaded_at", { ascending: false }),
    supabase.from("invoice_status").select("document_id").eq("purchase_order_id", id),
  ]);
  const docIds = (invoices ?? []).map((i) => i.document_id);
  const { data: payments } = docIds.length
    ? await supabase.from("payments").select("id, paid_on, amount, utr, document_id").in("document_id", docIds).order("paid_on")
    : { data: [] as { id: string; paid_on: string; amount: number; utr: string; document_id: string }[] };

  const files = [...(docs ?? []).map((d) => d.file), ...(po.source_file ? [po.source_file] : [])];
  const { data: signed } = files.length ? await supabase.storage.from("po-files").createSignedUrls(files, 3600) : { data: [] };
  const urlOf = (f: string) => signed?.find((s) => s.path === f)?.signedUrl ?? null;

  const s = PO_STATUS[po.status] ?? PO_STATUS.open;
  const cancelled = !!po.cancelled_at;

  return (
    <Page title={po.po_number} back={{ href: "/pos", label: "Purchase orders" }} action={<div className="flex items-center gap-2"><Badge tone={s.tone}>{s.label}</Badge><LinkButton kind="secondary" href={`/pos/${id}/print`}>Download PO</LinkButton></div>}>
      {cancelled && <Notice tone="red">Cancelled on {dayTime(po.cancelled_at)}. The vendor can no longer upload against it.</Notice>}

      <Card>
        <dl className="grid gap-x-6 gap-y-4 text-sm sm:grid-cols-3">
          <Item k="Vendor" v={po.vendor_name} />
          <Item k="Billing company" v={po.company_name} />
          <Item k="PO value" v={<span className="font-semibold">{inr(po.amount)}</span>} />
          <Item k="PO date" v={day(po.po_date)} />
          <Item k="Approved by" v={po.approved_by} />
          <Item k="Source" v={<>{SOURCE[po.source as keyof typeof SOURCE]}{po.source_file && <a className="ml-2 text-accent hover:underline" href={urlOf(po.source_file) ?? "#"} target="_blank" rel="noreferrer">Original</a>}</>} />
          <Item k="Emailed to vendor" v={po.emailed_at ? dayTime(po.emailed_at) : "Not yet"} />
          <Item k="First opened by vendor" v={po.first_opened_at ? dayTime(po.first_opened_at) : "Not yet"} />
          <Item k="Invoiced so far" v={<span className={po.invoiced_total > po.amount ? "text-[#b42318]" : ""}>{inr(po.invoiced_total)}</span>} />
        </dl>
      </Card>

      <Card>
        <CardTitle>Received at Bhiwandi</CardTitle>
        <form action={setReceived.bind(null, id)} className="flex flex-wrap items-center gap-3">
          {po.delivery_date ? (
            <>
              <span className="text-sm">Received on <b>{day(po.delivery_date)}</b> · payment due <b>{day(addDays(po.delivery_date, PAYMENT_DAYS))}</b>. Change:</span>
              <input type="date" name="delivery_date" defaultValue={po.delivery_date} className={inputClass.replace("w-full", "w-44")} />
              <Button kind="secondary">Save date</Button>
            </>
          ) : (
            <>
              <input type="hidden" name="delivery_date" value={todayIST()} />
              <Button disabled={cancelled}>Received today</Button>
              <span className="text-sm text-muted">Payment is due 25 days after this date.</span>
            </>
          )}
        </form>
      </Card>

      <Card>
        <CardTitle>Lines</CardTitle>
        <PoLines lines={(lines ?? []).map((l) => ({ ...l, quantity: Number(l.quantity), rate: Number(l.rate), gst_rate: Number(l.gst_rate) }))} total={Number(po.amount)} />
      </Card>

      <Card>
        <CardTitle>Documents from vendor</CardTitle>
        <DocumentList docs={(docs ?? []).map((d) => ({ ...d, url: urlOf(d.file) })) as Doc[]} />
      </Card>

      <Card>
        <CardTitle>Payments</CardTitle>
        {(payments ?? []).length === 0 ? <Empty>No payments yet.</Empty> : (
          <ul className="divide-y divide-line text-sm">
            {payments!.map((p) => (
              <li key={p.id} className="flex justify-between py-2.5">
                <span>{day(p.paid_on)} · UTR {p.utr || "—"}</span>
                <span className="tabular-nums">{inr(p.amount)}</span>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <div className="no-print flex justify-end">
        <form action={(cancelled ? uncancelPo : cancelPo).bind(null, id)}>
          <Button kind={cancelled ? "secondary" : "danger"}>{cancelled ? "Restore PO" : "Cancel PO"}</Button>
        </form>
      </div>
    </Page>
  );
}

function Item({ k, v }: { k: string; v: React.ReactNode }) {
  return (
    <div>
      <dt className="text-xs text-muted">{k}</dt>
      <dd className="mt-0.5">{v}</dd>
    </div>
  );
}
