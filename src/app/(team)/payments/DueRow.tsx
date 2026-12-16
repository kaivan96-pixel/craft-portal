"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { Badge, Button, inputClass } from "@/components/ui";
import { day, inr } from "@/lib/format";
import type { DuePo } from "@/lib/due";
import { markPaid, type PayState } from "./actions";

export function DueRow({ po, today }: { po: DuePo; today: string }) {
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState<PayState, FormData>(markPaid.bind(null, po.id), {});

  const when =
    po.daysLate > 0 ? <Badge tone="red">Overdue {po.daysLate} {po.daysLate === 1 ? "day" : "days"}</Badge>
    : po.daysLate === 0 ? <Badge tone="amber">Due today</Badge>
    : <Badge tone="blue">Due {day(po.due_date, false)}</Badge>;

  return (
    <li className="px-5 py-4 sm:px-6">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-medium">{po.vendor_name}</span>
            {when}
          </div>
          <div className="mt-0.5 text-sm text-muted">
            <Link href={`/pos/${po.id}`} className="text-accent hover:underline">{po.po_number}</Link>
            {" · "}{po.company_name}{" · "}received {day(po.delivery_date, false)}
          </div>
        </div>
        <div className="text-right">
          <div className="font-semibold tabular-nums">{inr(po.outstanding)}</div>
          {po.paid > 0 && <div className="text-xs text-muted">{inr(po.paid)} already paid</div>}
        </div>
        <div className="w-full sm:w-auto">
          {po.invoiceId ? (
            !open && <Button className="w-full sm:w-auto" onClick={() => setOpen(true)}>Mark paid</Button>
          ) : (
            <span className="text-sm text-muted">Waiting for invoice</span>
          )}
        </div>
      </div>

      {open && (
        <form action={action} className="mt-4 grid gap-3 rounded-xl bg-page p-4 sm:grid-cols-[1fr_1fr_1.4fr_auto] sm:items-end">
          <label className="block text-sm">
            <span className="mb-1 block font-medium">Amount paid (₹)</span>
            <input name="amount" inputMode="decimal" defaultValue={po.outstanding.toFixed(2)} className={inputClass} required />
          </label>
          <label className="block text-sm">
            <span className="mb-1 block font-medium">Paid on</span>
            <input name="paid_on" type="date" defaultValue={today} max={today} className={inputClass} required />
          </label>
          <label className="block text-sm">
            <span className="mb-1 block font-medium">UTR / reference</span>
            <input name="utr" placeholder="Optional" className={inputClass} />
          </label>
          <div className="flex gap-2">
            <Button disabled={pending}>{pending ? "Saving…" : "Confirm"}</Button>
            <Button type="button" kind="quiet" onClick={() => setOpen(false)}>Cancel</Button>
          </div>
          {state.error && <p className="text-sm text-[#b42318] sm:col-span-4">{state.error}</p>}
        </form>
      )}
    </li>
  );
}
