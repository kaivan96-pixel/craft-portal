"use server";
import { revalidatePath } from "next/cache";
import { requireTeam } from "@/lib/auth";
import { createAdminClient, createClient } from "@/lib/supabase/server";

export type Result = { error?: string; ok?: string; link?: string; email?: string } | undefined;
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

/** Makes a one-time link (valid 24 hours) for the vendor to set their own password.
 *  Nothing is emailed: the team sends the link on WhatsApp or however they like.
 *  The vendor is linked to the login before the link is returned. */
async function makeInviteLink(vendorId: string, email: string): Promise<Result> {
  const admin = createAdminClient();
  const { data: list } = await admin.auth.admin.listUsers({ perPage: 1000 });
  const existing = list?.users.find((u) => u.email?.toLowerCase() === email.toLowerCase());
  const type = existing ? "recovery" : "invite";
  const { data, error } = await admin.auth.admin.generateLink({ type, email });
  if (error || !data?.properties?.hashed_token || !data.user) {
    return { error: `Couldn't make the link: ${error?.message ?? "unknown error"}` };
  }
  const { error: e2 } = await admin.from("vendors").update({ user_id: data.user.id }).eq("id", vendorId);
  if (e2) return { error: e2.message };
  const site = process.env.NEXT_PUBLIC_SITE_URL!;
  const link = `${site}/auth/confirm?token_hash=${data.properties.hashed_token}&type=${type}&next=/set-password`;
  return { link, email };
}

export async function addVendor(_: Result, form: FormData): Promise<Result> {
  await requireTeam();
  const name = str(form, "name"), email = str(form, "email").toLowerCase(), gstin = str(form, "gstin").toUpperCase();
  if (!name || !email) return { error: "Name and email are needed." };
  if (gstin && !GSTIN.test(gstin)) return { error: "GSTIN should be 15 letters and numbers." };
  const supabase = await createClient();
  const { data, error } = await supabase.from("vendors").insert({ name, email, gstin }).select("id").single();
  if (error) return { error: error.code === "23505" ? "A vendor with this email already exists." : error.message };
  const r = await makeInviteLink(data.id, email);
  revalidatePath("/settings");
  return r?.error ? { error: `${name} was added, but ${r.error}` } : { ...r, ok: `${name} added.` };
}

export async function vendorLink(_: Result, form: FormData): Promise<Result> {
  await requireTeam();
  const supabase = await createClient();
  const { data: v } = await supabase.from("vendors").select("id, email").eq("id", str(form, "id")).single();
  if (!v) return { error: "Vendor not found" };
  const r = await makeInviteLink(v.id, v.email);
  revalidatePath("/settings");
  return r;
}
