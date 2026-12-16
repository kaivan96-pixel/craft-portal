import { createClient } from "@/lib/supabase/server";
import { CompanyFilter } from "@/components/CompanyFilter";
import { Card, Empty, Page } from "@/components/ui";
import { inr, todayIST } from "@/lib/format";
import { addDays, duePos } from "@/lib/due";
import { DueRow } from "./DueRow";

export default async function PaymentsDue({ searchParams }: { searchParams: Promise<{ company?: string }> }) {
  const { company } = await searchParams;
  const today = todayIST();
  const supabase = await createClient();
  const [{ data: companies }, rows] = await Promise.all([
    supabase.from("companies").select("id, name, po_prefix").order("name"),
    duePos(addDays(today, 7), company),
  ]);
  const dueNow = rows.filter((r) => r.due_date <= today);
  const soon = rows.filter((r) => r.due_date > today);
  const total = (list: typeof rows) => list.reduce((s, r) => s + r.outstanding, 0);

  return (
    <Page title="Payments due">
      <CompanyFilter companies={companies ?? []} current={company} basePath="/payments" />

      <Card flush>
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-line px-5 py-4 sm:px-6">
          <h2 className="text-base font-semibold">Due today &amp; overdue</h2>
          {dueNow.length > 0 && <span className="text-sm text-muted">{dueNow.length} to pay · <b className="text-ink tabular-nums">{inr(total(dueNow))}</b></span>}
        </div>
        {dueNow.length === 0 ? <Empty>Nothing due today. All caught up.</Empty> : (
          <ul className="divide-y divide-line">{dueNow.map((r) => <DueRow key={r.id} po={r} today={today} />)}</ul>
        )}
      </Card>

      <Card flush>
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-line px-5 py-4 sm:px-6">
          <h2 className="text-base font-semibold">Coming up · next 7 days</h2>
          {soon.length > 0 && <span className="text-sm text-muted">{soon.length} · <b className="text-ink tabular-nums">{inr(total(soon))}</b></span>}
        </div>
        {soon.length === 0 ? <Empty>Nothing due in the next 7 days.</Empty> : (
          <ul className="divide-y divide-line">{soon.map((r) => <DueRow key={r.id} po={r} today={today} />)}</ul>
        )}
      </Card>

      <p className="text-center text-xs text-muted">Payment is due 25 days after goods are received at Bhiwandi. A PO leaves this list once it is fully paid.</p>
    </Page>
  );
}
