import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

export function cx(...c: (string | false | null | undefined)[]) {
  return c.filter(Boolean).join(" ");
}

export function Page({ title, action, children, back }: { title: string; action?: ReactNode; children: ReactNode; back?: { href: string; label: string } }) {
  return (
    <main className="mx-auto w-full max-w-4xl px-4 pb-16 pt-6 sm:px-6 sm:pt-10">
      {back && (
        <Link href={back.href} className="no-print mb-3 inline-block text-sm text-muted hover:text-ink">
          ← {back.label}
        </Link>
      )}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 sm:mb-8">
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        {action}
      </div>
      <div className="space-y-5">{children}</div>
    </main>
  );
}

/** A white panel. `flush` drops the inner padding for edge-to-edge lists. */
export function Card({ children, className, flush }: { children: ReactNode; className?: string; flush?: boolean }) {
  return <section className={cx("overflow-hidden rounded-2xl border border-line bg-white", !flush && "p-5 sm:p-6", className)}>{children}</section>;
}

export function CardTitle({ children, right }: { children: ReactNode; right?: ReactNode }) {
  return (
    <div className="mb-4 flex items-center justify-between gap-3">
      <h2 className="text-base font-semibold">{children}</h2>
      {right}
    </div>
  );
}

const btn = {
  primary: "bg-accent text-white hover:bg-[#173868] disabled:bg-[#8fa3c2]",
  secondary: "border border-line bg-white text-ink hover:bg-page disabled:text-muted",
  quiet: "text-muted hover:text-ink hover:bg-page",
  danger: "border border-line bg-white text-[#b42318] hover:bg-[#fef3f2]",
};
type BtnKind = keyof typeof btn;
const btnBase = "inline-flex items-center justify-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition-colors disabled:cursor-not-allowed";

export function Button({ kind = "primary", className, ...p }: ComponentProps<"button"> & { kind?: BtnKind }) {
  return <button className={cx(btnBase, btn[kind], className)} {...p} />;
}

export function LinkButton({ kind = "primary", className, ...p }: ComponentProps<typeof Link> & { kind?: BtnKind }) {
  return <Link className={cx(btnBase, btn[kind], className)} {...p} />;
}

export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-muted">{hint}</span>}
    </label>
  );
}

export const inputClass =
  "w-full rounded-xl border border-line bg-white px-3 py-2.5 outline-none transition focus:border-accent focus:ring-2 focus:ring-accent-soft";

export function Input(p: ComponentProps<"input">) {
  return <input {...p} className={cx(inputClass, p.className)} />;
}

export function Select(p: ComponentProps<"select">) {
  return <select {...p} className={cx(inputClass, "appearance-none bg-[right_0.75rem_center] bg-no-repeat pr-9", p.className)}
    style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 12 12'%3E%3Cpath d='M3 4.5 6 7.5 9 4.5' fill='none' stroke='%236b7385' stroke-width='1.5'/%3E%3C/svg%3E\")" }} />;
}

const tones = {
  grey: "bg-[#f0f1f4] text-[#4b5263]",
  blue: "bg-accent-soft text-accent",
  green: "bg-[#e8f5ee] text-[#18794e]",
  amber: "bg-[#fdf3e2] text-[#9a5b00]",
  red: "bg-[#fdecec] text-[#b42318]",
};
export type Tone = keyof typeof tones;

export function Badge({ tone = "grey", children }: { tone?: Tone; children: ReactNode }) {
  return <span className={cx("inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium", tones[tone])}>{children}</span>;
}

export const PO_STATUS: Record<string, { label: string; tone: Tone }> = {
  open: { label: "Not emailed", tone: "grey" },
  emailed: { label: "Emailed", tone: "blue" },
  seen: { label: "Seen by vendor", tone: "blue" },
  received: { label: "Received", tone: "amber" },
  invoiced: { label: "Invoiced", tone: "amber" },
  closed: { label: "Paid", tone: "green" },
  cancelled: { label: "Cancelled", tone: "red" },
};

export const DOC_STATUS: Record<string, { label: string; tone: Tone }> = {
  reading: { label: "Uploaded, waiting to be read", tone: "grey" },
  clean: { label: "Matches PO", tone: "green" },
  held: { label: "On hold", tone: "amber" },
  approved: { label: "Approved", tone: "green" },
  sent_back: { label: "Sent back", tone: "red" },
};

export function Notice({ tone = "grey", children }: { tone?: Tone; children: ReactNode }) {
  return <div className={cx("rounded-xl px-4 py-3 text-sm", tones[tone])}>{children}</div>;
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="py-6 text-center text-sm text-muted">{children}</p>;
}
