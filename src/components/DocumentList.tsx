import { Badge, DOC_STATUS, Empty } from "@/components/ui";
import { dayTime, inr, day } from "@/lib/format";

export type Doc = {
  id: string; type: "invoice" | "proof_of_delivery"; file_name: string; uploaded_at: string;
  status: string; extracted: Record<string, unknown> | null; url?: string | null;
};

const TYPE = { invoice: "Invoice", proof_of_delivery: "Proof of delivery" };

/** Each uploaded file with what was read, the server upload time and its status. */
export function DocumentList({ docs, payStatus }: { docs: Doc[]; payStatus?: Record<string, string> }) {
  if (docs.length === 0) return <Empty>Nothing uploaded yet.</Empty>;
  return (
    <ul className="divide-y divide-line">
      {docs.map((d) => {
        const s = DOC_STATUS[d.status] ?? DOC_STATUS.reading;
        const x = d.extracted as { number?: string; date?: string; total?: number } | null;
        return (
          <li key={d.id} className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1 py-3">
            <div className="min-w-0">
              <div className="text-sm font-medium">
                {TYPE[d.type]}{x?.number ? ` ${x.number}` : ""}
                {d.url && <a href={d.url} target="_blank" rel="noreferrer" className="ml-2 font-normal text-accent hover:underline">View file</a>}
              </div>
              <div className="truncate text-xs text-muted">
                {d.file_name || "file"} · uploaded {dayTime(d.uploaded_at)}
              </div>
              {x && (x.date || x.total != null) && (
                <div className="text-xs text-muted">{x.date ? `Dated ${day(x.date)}` : ""}{x.total != null ? ` · ${inr(x.total)}` : ""}</div>
              )}
            </div>
            <div className="flex flex-wrap gap-1.5">
              <Badge tone={s.tone}>{s.label}</Badge>
              {payStatus?.[d.id] && <Badge tone={payStatus[d.id].startsWith("Paid") ? "green" : "blue"}>{payStatus[d.id]}</Badge>}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
