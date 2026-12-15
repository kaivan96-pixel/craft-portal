"use client";
import { useActionState } from "react";
import { addVendor, resendLogin, saveCompany } from "./actions";
import { Button, Field, Input } from "@/components/ui";

function Msg({ s }: { s?: { error?: string; ok?: string } }) {
  if (!s) return null;
  return <span className={`text-sm ${s.error ? "text-[#b42318]" : "text-[#18794e]"}`}>{s.error ?? s.ok}</span>;
}

type Company = { id: string; name: string; address: string; gstin: string; po_prefix: string; next_po_number: number; po_series_fy: string | null; sending_email: string };

export function CompanyForm({ c }: { c: Company }) {
  const [state, action, pending] = useActionState(saveCompany, undefined);
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="id" value={c.id} />
      <Field label="Name"><Input name="name" defaultValue={c.name} required /></Field>
      <Field label="Address (letterhead)"><textarea name="address" defaultValue={c.address} rows={2}
        className="w-full rounded-xl border border-line bg-white px-3 py-2.5 outline-none focus:border-accent focus:ring-2 focus:ring-accent-soft" /></Field>
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="GSTIN"><Input name="gstin" defaultValue={c.gstin} /></Field>
        <Field label="PO prefix" hint={`Numbers look like ${c.po_prefix}/${c.po_series_fy ?? "26-27"}/0001`}><Input name="po_prefix" defaultValue={c.po_prefix} required /></Field>
        <Field label="Next PO number" hint="Restarts at 1 every 1 April"><Input name="next_po_number" type="number" min={1} defaultValue={c.next_po_number} required /></Field>
      </div>
      <Field label="POs are emailed from"><Input name="sending_email" type="email" defaultValue={c.sending_email} placeholder="po@yourdomain.in" /></Field>
      <div className="flex items-center gap-3"><Button kind="secondary" disabled={pending}>{pending ? "Saving…" : "Save"}</Button><Msg s={state} /></div>
    </form>
  );
}

export function AddVendorForm() {
  const [state, action, pending] = useActionState(addVendor, undefined);
  return (
    <form action={action} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Vendor name"><Input name="name" required /></Field>
        <Field label="GSTIN"><Input name="gstin" /></Field>
        <Field label="Email (their login)"><Input name="email" type="email" required /></Field>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <Button disabled={pending}>{pending ? "Adding…" : "Add vendor and email login"}</Button>
        <Msg s={state} />
      </div>
    </form>
  );
}

export function ResendLoginButton({ id, label }: { id: string; label: string }) {
  const [state, action, pending] = useActionState(resendLogin, undefined);
  return (
    <form action={action} className="flex items-center gap-2">
      <input type="hidden" name="id" value={id} />
      {state ? <Msg s={state} /> : <Button kind="quiet" className="px-3 py-1" disabled={pending}>{pending ? "Sending…" : label}</Button>}
    </form>
  );
}
