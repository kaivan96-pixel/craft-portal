import { createClient } from "@/lib/supabase/server";
import { Page } from "@/components/ui";
import { NewPoForm } from "./NewPoForm";

export default async function NewPo() {
  const supabase = await createClient();
  const [{ data: companies }, { data: vendors }] = await Promise.all([
    supabase.from("companies").select("id, name").order("name"),
    supabase.from("vendors").select("id, name").order("name"),
  ]);
  return (
    <Page title="Add PO" back={{ href: "/pos", label: "Purchase orders" }}>
      <NewPoForm companies={companies ?? []} vendors={vendors ?? []} />
      <p className="text-center text-sm text-muted">Uploading a signed PO or WhatsApp approval comes in the next round.</p>
    </Page>
  );
}
