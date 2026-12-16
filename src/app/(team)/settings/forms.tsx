"use client";
import { useActionState, useState } from "react";
import { addVendor, saveCompany, vendorLink, type Result } from "./actions";
import { Button, Field, Input } from "@/components/ui";

function Msg({ s }: { s?: { error?: string; ok?: string } }) {
  if (!s || (!s.error && !s.ok)) return null;
  return <span className={`text-sm ${s.error ? "text-[#b42318]" : "text-[#18794e]"}`}>{s.error ?? s.ok}</span>;
}

/** Shows a one-time login link with Copy and WhatsApp buttons. */
function LinkBox({ link, email }: { link: string; email: string }) {
  const [copied, setCopied] = useState(false);
  const site = link.split("/auth/")[0];
  const message =
    `Hello, here is your login for the Craft Enterprises vendor portal.\n\n` +
    `1. Open this link to choose your password (works once, within 24 hours):\n${link}\n\n` +
    `2. After that, sign in any time at ${site} with ${email} and your password.`;
  return (
    <div className="mt-3 w-full rounded-xl bg-accent-soft p-3 text-sm">
      <p className="mb-2">Send this to the vendor. It works once, within 24 hours.</p>
      <input readOnly value={link} onFocus={(e) => e.target.select()}
        className="mb-2 w-full rounded-lg border border-line bg-white px-2 py-1.5 text-xs text-muted" />
      <div className="flex flex-wrap gap-2">
        <Button type="button" className="px-3 py-1.5" onClick={async () => {
          await navigator.clipboard.writeText(message); setCopied(true);
        }}>{copied ? "Copied" : "Copy message"}</Button>
        <a href={`https://wa.me/?text=${encodeURIComponent(message)}`} target="_blank" rel="noreferrer"
          className="inline-flex items-center rounded-full border border-line bg-white px-3 py-1.5 text-sm font-medium hover:bg-page">
          Send on WhatsApp
        </a>
      </div>
    </div>
  );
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
      <Field label="POs are emailed from" hint="Not used yet: POs are sent manually for now."><Input name="sending_email" type="email" defaultValue={c.sending_email} placeholder="po@yourdomain.in" /></Field>
      <div className="flex items-center gap-3"><Button kind="secondary" disabled={pending}>{pending ? "Saving…" : "Save"}</Button><Msg s={state} /></div>
    </form>
  );
}

export function AddVendorForm() {
  const [state, action, pending] = useActionState<Result, FormData>(addVendor, undefined);
  return (
    <form action={action} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Vendor name"><Input name="name" required /></Field>
        <Field label="GSTIN"><Input name="gstin" /></Field>
        <Field label="Email (their login)"><Input name="email" type="email" required /></Field>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <Button disabled={pending}>{pending ? "Adding…" : "Add vendor"}</Button>
        <Msg s={state} />
      </div>
      {state?.link && state.email && <LinkBox link={state.link} email={state.email} />}
    </form>
  );
}

export function VendorLinkButton({ id, label }: { id: string; label: string }) {
  const [state, action, pending] = useActionState<Result, FormData>(vendorLink, undefined);
  return (
    <form action={action} className="w-full sm:w-auto">
      <input type="hidden" name="id" value={id} />
      {!state?.link && <Button kind="quiet" className="px-3 py-1" disabled={pending}>{pending ? "Making link…" : label}</Button>}
      <Msg s={state} />
      {state?.link && state.email && <LinkBox link={state.link} email={state.email} />}
    </form>
  );
}
