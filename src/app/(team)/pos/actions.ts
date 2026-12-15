"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireTeam } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export type Line = { item: string; quantity: string; rate: string; gst_rate: string };

export async function createPo(input: { company: string; vendor: string; approvedBy: string; lines: Line[] }) {
  await requireTeam();
  const lines = input.lines
    .filter((l) => l.item.trim() || l.quantity || l.rate)
    .map((l) => ({ item: l.item.trim(), quantity: Number(l.quantity), rate: Number(l.rate), gst_rate: Number(l.gst_rate) }));
  if (!input.company || !input.vendor) return { error: "Choose the company and the vendor." };
  if (!input.approvedBy.trim()) return { error: "Say who approved this PO." };
  if (lines.length === 0) return { error: "Add at least one line." };
  for (const [i, l] of lines.entries()) {
    if (!l.item || !(l.quantity > 0) || !(l.rate >= 0) || !(l.gst_rate >= 0 && l.gst_rate <= 100))
      return { error: `Line ${i + 1}: fill in item, quantity, rate and GST.` };
  }
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("create_po", {
    p_company: input.company, p_vendor: input.vendor, p_approved_by: input.approvedBy, p_lines: lines,
  });
  if (error) return { error: error.message };
  revalidatePath("/pos");
  redirect(`/pos/${data}`);
}

export async function setReceived(poId: string, form: FormData) {
  await requireTeam();
  const date = String(form.get("delivery_date") ?? "") || null;
  const supabase = await createClient();
  await supabase.from("purchase_orders").update({ delivery_date: date }).eq("id", poId);
  revalidatePath(`/pos/${poId}`);
}

export async function cancelPo(poId: string) {
  await requireTeam();
  const supabase = await createClient();
  await supabase.from("purchase_orders").update({ cancelled_at: new Date().toISOString() }).eq("id", poId);
  revalidatePath(`/pos/${poId}`);
  revalidatePath("/pos");
}

export async function uncancelPo(poId: string) {
  await requireTeam();
  const supabase = await createClient();
  await supabase.from("purchase_orders").update({ cancelled_at: null }).eq("id", poId);
  revalidatePath(`/pos/${poId}`);
  revalidatePath("/pos");
}
