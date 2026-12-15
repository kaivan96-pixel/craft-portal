import "server-only";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type Me =
  | { kind: "team"; userId: string; email: string }
  | { kind: "vendor"; userId: string; email: string; vendorId: string; vendorName: string }
  | { kind: "none"; userId: string; email: string };

/** Who is logged in, checked against the auth server (not just the cookie). */
export async function getMe(): Promise<Me | null> {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims) return null;
  const userId = claims.sub as string;
  const email = (claims.email as string) ?? "";
  if ((claims.app_metadata as { role?: string } | undefined)?.role === "team") {
    return { kind: "team", userId, email };
  }
  const { data: v } = await supabase.from("vendors").select("id, name").eq("user_id", userId).maybeSingle();
  if (v) return { kind: "vendor", userId, email, vendorId: v.id, vendorName: v.name };
  return { kind: "none", userId, email };
}

export async function requireTeam() {
  const me = await getMe();
  if (!me) redirect("/login");
  if (me.kind !== "team") redirect("/");
  return me;
}

export async function requireVendor() {
  const me = await getMe();
  if (!me) redirect("/login");
  if (me.kind !== "vendor") redirect("/");
  return me;
}
