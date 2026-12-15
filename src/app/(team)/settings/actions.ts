"use server";
import { revalidatePath } from "next/cache";
import { requireTeam } from "@/lib/auth";
import { createAdminClient, createClient } from "@/lib/supabase/server";

export type Result = { error?: string; ok?: string } | undefined;
const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const GSTIN = /^[0-9]{2}[A-Z0-9]{10}[0-9A-Z]{3}$/;

export async function saveCompany(_: Result, form: FormData): Promise<Result> {
  await requireTeam();
  const gstin = str(form, "gstin").toUpperCase();
  if (gstin && !GSTIN.test(gstin)) return { error: "GSTIN should be 15 letters and numbers." };
  const next = Number(str(form, "next_po_number"));
  if (!Number.isInteger(next) || next < 1) return { error: "Next PO number must be a whole number." };
  const supabase = await createClient();
  const { error } = await supabase.from("companies").update({
    name: str(form, "name"), address: str(form, "address"), gstin,
    po_prefix: str(form, "po_prefix").toUpperCase(), next_po_number: next,
    sending_email: str(form, "sending_email"),
  }).eq("id", str(form, "id"));
  if (error) return { error: error.message };
  revalidatePath("/settings");
  return { ok: "Saved" };
}

/** Gives the vendor a login: new emails get an invite, existing logins get a reset link.
 *  The vendor is linked to the login first, so a failed email never leaves them unlinked. */
async function sendLogin(vendorId: string, email: string): Promise<Result> {
  const admin = createAdminClient();
  const { data: list } = await admin.auth.admin.listUsers({ perPage: 1000 });
  const existing = list?.users.find((u) => u.email?.toLowerCase() === email.toLowerCase());
  let userId = existing?.id;
  let mailError: string | undefined;
  if (!existing) {
    const { data, error } = await admin.auth.admin.inviteUserByEmail(email);
    userId = data?.user?.id;
    if (error) mailError = error.message;
  }
  if (userId) {
    const { error } = await admin.from("vendors").update({ user_id: userId }).eq("id", vendorId);
    if (error) return { error: error.message };
  }
  if (existing) {
    const supabase = await createClient();
    const { error } = await supabase.auth.resetPasswordForEmail(email);
    if (error) mailError = error.message;
  }
  if (mailError) return { error: `the login email couldn't be sent (${mailError}).` };
  return { ok: `Login email sent to ${email}` };
}

export async function addVendor(_: Result, form: FormData): Promise<Result> {
  await requireTeam();
  const name = str(form, "name"), email = str(form, "email").toLowerCase(), gstin = str(form, "gstin").toUpperCase();
  if (!name || !email) return { error: "Name and email are needed." };
  if (gstin && !GSTIN.test(gstin)) return { error: "GSTIN should be 15 letters and numbers." };
  const supabase = await createClient();
  const { data, error } = await supabase.from("vendors").insert({ name, email, gstin }).select("id").single();
  if (error) return { error: error.code === "23505" ? "A vendor with this email already exists." : error.message };
  const r = await sendLogin(data.id, email);
  revalidatePath("/settings");
  return r?.error ? { error: `Vendor added, but ${r.error}` } : { ok: `${name} added. ${r?.ok}` };
}

export async function resendLogin(_: Result, form: FormData): Promise<Result> {
  await requireTeam();
  const supabase = await createClient();
  const { data: v } = await supabase.from("vendors").select("id, email").eq("id", str(form, "id")).single();
  if (!v) return { error: "Vendor not found" };
  const r = await sendLogin(v.id, v.email);
  revalidatePath("/settings");
  return r?.error ? { error: r.error.charAt(0).toUpperCase() + r.error.slice(1) } : r;
}
