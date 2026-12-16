"use server";
import { revalidatePath } from "next/cache";
import { requireTeam } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { todayIST } from "@/lib/format";

export type PayState = { error?: string; done?: boolean };

export async function markPaid(poId: string, _prev: PayState, form: FormData): Promise<PayState> {
  await requireTeam();
  const amount = Number(String(form.get("amount") ?? "").replace(/[,₹\s]/g, ""));
  const paidOn = String(form.get("paid_on") ?? "");
  const utr = String(form.get("utr") ?? "").trim();
  if (!(amount > 0)) return { error: "Enter the amount paid." };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(paidOn) || paidOn > todayIST()) return { error: "Choose the payment date (not in the future)." };

  const supabase = await createClient();
  const { data: inv } = await supabase.from("documents").select("id")
    .eq("purchase_order_id", poId).eq("type", "invoice").neq("status", "sent_back")
    .order("uploaded_at", { ascending: false }).limit(1).maybeSingle();
  if (!inv) return { error: "The vendor hasn't uploaded an invoice for this PO yet." };

  const { error } = await supabase.from("payments").insert({ document_id: inv.id, amount, paid_on: paidOn, utr });
  if (error) return { error: "Couldn't save the payment. Please try again." };
  revalidatePath("/payments", "layout");
  revalidatePath(`/pos/${poId}`);
  return { done: true };
}
