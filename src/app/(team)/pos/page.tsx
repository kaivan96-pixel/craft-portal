import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { CompanyFilter } from "@/components/CompanyFilter";
import { Badge, Card, Empty, LinkButton, Page, PO_STATUS } from "@/components/ui";
import { day, inr } from "@/lib/format";

export default async function PoList({ searchParams }: { searchParams: Promise<{ company?: string }> }) {
  const { company } = await searchParams;
  const supabase = await createClient();
  const [{ data: companies }, poQuery] = await Promise.all([
    supabase.from("companies").select("id, name, po_prefix").order("name"),
    (() => {
      let q = supabase.from("po_overview")
        .select("id, po_number, po_date, amount, vendor_name, company_name, status, invoiced_total")
        .order("po_date", { ascending: false }).order("po_number", { ascending: false });
      if (company) q = q.eq("company_id", company);
      return q;
    })(),
  ]);
  const pos = poQuery.data ?? [];

  return (
    <Page title="Purchase orders" action={<LinkButton href="/pos/new">Add PO</LinkButton>}>
      <CompanyFilter companies={companies ?? []} current={company} basePath="/pos" />
      <Card className="p-0 sm:p-0">
        {pos.length === 0 ? <Empty>No purchase orders yet.</Empty> : (
          <ul className="divide-y divide-line">
            {pos.map((p) => {
              const s = PO_STATUS[p.status] ?? PO_STATUS.open;
              return (
                <li key={p.id}>
                  <Link href={`/pos/${p.id}`} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-5 py-4 hover:bg-page/60 sm:px-6">
                    <div className="min-w-0 flex-1">
                      <div className="font-medium">{p.po_number}</div>
                      <div className="truncate text-sm text-muted">{p.vendor_name} · {p.company_name}</div>
                    </div>
                    <div className="text-right">
                      <div className="font-medium tabular-nums">{inr(p.amount)}</div>
                      <div className="text-sm text-muted">{day(p.po_date)}</div>
                    </div>
                    <div className="w-full sm:w-36 sm:text-right"><Badge tone={s.tone}>{s.label}</Badge></div>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </Card>
    </Page>
  );
}
