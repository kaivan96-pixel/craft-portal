"use client";
import { useState, useTransition } from "react";
import { createPo, type Line } from "../actions";
import { Button, Card, CardTitle, Field, Input, Notice, Select, inputClass } from "@/components/ui";
import { inr } from "@/lib/format";

const GST = ["0", "5", "12", "18", "28"];
const blank = (): Line => ({ item: "", quantity: "", rate: "", gst_rate: "18" });

export function NewPoForm({ companies, vendors }: {
  companies: { id: string; name: string }[]; vendors: { id: string; name: string }[];
}) {
  const [company, setCompany] = useState(companies.length === 1 ? companies[0].id : "");
  const [vendor, setVendor] = useState("");
  const [approvedBy, setApprovedBy] = useState("");
  const [lines, setLines] = useState<Line[]>([blank()]);
  const [error, setError] = useState<string>();
  const [pending, start] = useTransition();

  const set = (i: number, k: keyof Line, v: string) => setLines((ls) => ls.map((l, j) => (j === i ? { ...l, [k]: v } : l)));
  const lineTotal = (l: Line) => (Number(l.quantity) || 0) * (Number(l.rate) || 0) * (1 + (Number(l.gst_rate) || 0) / 100);
  const total = lines.reduce((s, l) => s + lineTotal(l), 0);

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        setError(undefined);
        start(async () => {
          const r = await createPo({ company, vendor, approvedBy, lines });
          if (r?.error) setError(r.error);
        });
      }}
      className="space-y-5"
    >
      <Card>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Billing company">
            <Select value={company} onChange={(e) => setCompany(e.target.value)} required>
              <option value="">Choose…</option>
              {companies.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </Select>
          </Field>
          <Field label="Vendor">
            <Select value={vendor} onChange={(e) => setVendor(e.target.value)} required>
              <option value="">Choose…</option>
              {vendors.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}
            </Select>
          </Field>
          <Field label="Approved by">
            <Input value={approvedBy} onChange={(e) => setApprovedBy(e.target.value)} placeholder="e.g. director's name" required />
          </Field>
        </div>
      </Card>

      <Card>
        <CardTitle right={<span className="text-sm text-muted">Total incl. GST <span className="ml-1 font-semibold text-ink tabular-nums">{inr(total)}</span></span>}>Lines</CardTitle>
        <div className="space-y-3">
          <div className="hidden grid-cols-[1fr_6rem_7rem_5.5rem_2rem] gap-2 text-xs font-medium text-muted sm:grid">
            <span>Item</span><span>Quantity</span><span>Rate (₹)</span><span>GST %</span><span />
          </div>
          {lines.map((l, i) => (
            <div key={i} className="grid grid-cols-3 gap-2 rounded-xl border border-line p-3 sm:grid-cols-[1fr_6rem_7rem_5.5rem_2rem] sm:border-0 sm:p-0">
              <input aria-label="Item" placeholder="Item" className={`${inputClass} col-span-3 sm:col-span-1`} value={l.item} onChange={(e) => set(i, "item", e.target.value)} />
              <input aria-label="Quantity" placeholder="Qty" inputMode="decimal" className={inputClass} value={l.quantity} onChange={(e) => set(i, "quantity", e.target.value)} />
              <input aria-label="Rate" placeholder="Rate" inputMode="decimal" className={inputClass} value={l.rate} onChange={(e) => set(i, "rate", e.target.value)} />
              <select aria-label="GST %" className={inputClass} value={l.gst_rate} onChange={(e) => set(i, "gst_rate", e.target.value)}>
                {GST.map((g) => <option key={g} value={g}>{g}%</option>)}
              </select>
              <button type="button" aria-label="Remove line" disabled={lines.length === 1}
                onClick={() => setLines((ls) => ls.filter((_, j) => j !== i))}
                className="col-span-3 rounded-full text-sm text-muted hover:text-ink disabled:opacity-30 sm:col-span-1">✕</button>
            </div>
          ))}
          <Button type="button" kind="quiet" onClick={() => setLines((ls) => [...ls, blank()])}>+ Add line</Button>
        </div>
      </Card>

      {error && <Notice tone="red">{error}</Notice>}
      <div className="flex justify-end">
        <Button disabled={pending}>{pending ? "Creating…" : "Create PO"}</Button>
      </div>
    </form>
  );
}
