import Link from "next/link";
import { cx } from "@/components/ui";

/** Pill filter: All companies (default) or one company. Keeps other query params. */
export function CompanyFilter({ companies, current, basePath, params }: {
  companies: { id: string; name: string; po_prefix: string }[];
  current?: string;
  basePath: string;
  params?: Record<string, string | undefined>;
}) {
  const href = (id?: string) => {
    const q = new URLSearchParams();
    Object.entries(params ?? {}).forEach(([k, v]) => v && k !== "company" && q.set(k, v));
    if (id) q.set("company", id);
    const s = q.toString();
    return s ? `${basePath}?${s}` : basePath;
  };
  const pill = (active: boolean) =>
    cx("whitespace-nowrap rounded-full px-3 py-1.5 text-sm transition-colors",
      active ? "bg-ink text-white" : "border border-line bg-white text-muted hover:text-ink");
  return (
    <div className="no-print -mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
      <Link href={href()} className={pill(!current)}>All companies</Link>
      {companies.map((c) => (
        <Link key={c.id} href={href(c.id)} className={pill(current === c.id)} title={c.name}>
          {c.name}
        </Link>
      ))}
    </div>
  );
}
