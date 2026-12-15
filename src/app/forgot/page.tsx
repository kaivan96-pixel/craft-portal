"use client";
import Link from "next/link";
import { useActionState } from "react";
import { sendReset } from "@/app/auth-actions";
import { AuthShell } from "@/components/AuthShell";
import { Button, Field, Input, Notice } from "@/components/ui";

export default function ForgotPage() {
  const [state, action, pending] = useActionState(sendReset, undefined);
  return (
    <AuthShell title="Reset password">
      <form action={action} className="space-y-4">
        <Field label="Email"><Input name="email" type="email" autoComplete="email" required /></Field>
        {state?.error && <Notice tone="red">{state.error}</Notice>}
        {state?.ok && <Notice tone="green">{state.ok}</Notice>}
        <Button className="w-full" disabled={pending}>{pending ? "Sending…" : "Email me a reset link"}</Button>
        <p className="text-center text-sm"><Link href="/login" className="text-muted hover:text-ink">Back to sign in</Link></p>
      </form>
    </AuthShell>
  );
}
