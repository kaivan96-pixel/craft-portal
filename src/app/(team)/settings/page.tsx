import { createClient } from "@/lib/supabase/server";
import { Badge, Card, CardTitle, Page } from "@/components/ui";
import { AddVendorForm, CompanyForm, VendorLinkButton } from "./forms";

export default async function Settings() {
  const supabase = await createClient();
  const [{ data: companies }, { data: vendors }] = await Promise.all([
    supabase.from("companies").select("*").order("name"),
    supabase.from("vendors").select("id, name, gstin, email, user_id").order("name"),
  ]);
  return (
    <Page title="Settings">
      <Card>
        <CardTitle>Vendors</CardTitle>
        <ul className="mb-6 divide-y divide-line">
          {(vendors ?? []).map((v) => (
            <li key={v.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
              <div className="min-w-0">
                <div className="text-sm font-medium">{v.name}</div>
                <div className="truncate text-xs text-muted">{v.email}{v.gstin ? ` · ${v.gstin}` : ""}</div>
              </div>
              <div className="flex items-center gap-2">
                {v.user_id ? <Badge tone="green">Has login</Badge> : <Badge>No login yet</Badge>}
              </div>
              <div className="flex w-full justify-end">
                <VendorLinkButton id={v.id} label={v.user_id ? "Password reset link" : "Invite link"} />
              </div>
            </li>
          ))}
        </ul>
        <AddVendorForm />
      </Card>

      {(companies ?? []).map((c) => (
        <Card key={c.id}>
          <CardTitle>{c.name}</CardTitle>
          <CompanyForm c={c} />
        </Card>
      ))}
    </Page>
  );
}
