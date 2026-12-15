"use server";
import { revalidatePath } from "next/cache";
import { requireVendor } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

/** Records a file the vendor just uploaded. Runs as the vendor, so the database rules
 *  decide whether it's allowed; the database stamps uploaded_at and status itself. */
export async function recordUpload(input: { poId: string; type: "invoice" | "proof_of_delivery"; path: string; name: string }) {
  await requireVendor();
  if (input.type !== "invoice" && input.type !== "proof_of_delivery") return { error: "Unknown upload type" };
  const supabase = await createClient();
  const { error } = await supabase.from("documents").insert({
    purchase_order_id: input.poId, type: input.type, file: input.path, file_name: input.name.slice(0, 200),
  });
  if (error) return { error: "Upload could not be saved. Please try again." };
  // Next round: send the file to Claude to read it, then match it against the PO lines.
  revalidatePath("/vendor");
  return { ok: true };
}
