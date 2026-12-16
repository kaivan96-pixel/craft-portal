import { createClient } from "@/lib/supabase/server";
import { todayIST } from "@/lib/format";

export const PAYMENT_DAYS = 25; // payment is due this many days after the goods reach Bhiwandi

export function addDays(ymd: string, n: number) {
  const d = new Date(ymd + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
export function daysBetween(a: string, b: string) {
  return Math.round((Date.parse(b + "T00:00:00Z") - Date.parse(a + "T00:00:00Z")) / 86_400_000);
}

export type DuePo = {
  id: string; po_number: string; vendor_name: string; company_id: string; company_name: string;
  delivery_date: string; due_date: string; amount: number; paid: number; outstanding: number;
  daysLate: number; invoiceId: string | null;
};

/** Received, not cancelled, not fully paid POs whose payment date falls on or before `until`. */
export async function duePos(until: string, company?: string): Promise<DuePo[]> {
  const supabase = await createClient();
  const today = todayIST();
  let q = supabase.from("po_overview")
    .select("id, po_number, vendor_name, company_id, company_name, delivery_date, amount, paid_total")
    .is("cancelled_at", null).not("delivery_date", "is", null)
    .lte("delivery_date", addDays(until, -PAYMENT_DAYS));
  if (company) q = q.eq("company_id", company);
  const { data } = await q;
  const rows = (data ?? [])
    .map((p) => {
      const amount = Number(p.amount), paid = Number(p.paid_total);
      const due_date = addDays(p.delivery_date, PAYMENT_DAYS);
      return { ...p, amount, paid, outstanding: Math.max(0, amount - paid), due_date, daysLate: daysBetween(due_date, today), invoiceId: null as string | null };
    })
    .filter((p) => p.outstanding > 1)
    .sort((a, b) => a.due_date.localeCompare(b.due_date) || a.po_number.localeCompare(b.po_number));
  if (rows.length) {
    // the invoice a payment is recorded against: the latest one not sent back
    const { data: inv } = await supabase.from("documents").select("id, purchase_order_id")
      .eq("type", "invoice").neq("status", "sent_back")
      .in("purchase_order_id", rows.map((r) => r.id)).order("uploaded_at", { ascending: false });
    for (const r of rows) r.invoiceId = inv?.find((i) => i.purchase_order_id === r.id)?.id ?? null;
  }
  return rows;
}
