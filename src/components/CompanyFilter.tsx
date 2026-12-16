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
    cx("whitespace-nowrap rounded-full border px-3.5 py-1.5 text-center text-sm transition-colors",
      active ? "border-accent bg-accent text-white" : "border-line bg-white text-muted hover:border-accent/40 hover:text-ink");
  return (
    <div className="no-print grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
      <Link href={href()} className={pill(!current)}>All companies</Link>
      {companies.map((c) => (
        <Link key={c.id} href={href(c.id)} className={pill(current === c.id)} title={c.name}>
          {shortName(c.name)}
        </Link>
      ))}
    </div>
  );
}

/** Short label so all four fit on a phone; the full name shows on hover. */
function shortName(name: string) {
  const n = name.toLowerCase();
  if (n.includes("llp") || n.includes("gifting")) return "Corporate Gifting LLP";
  if (n.includes("pavaki")) return "Pavaki";
  return name;
}
