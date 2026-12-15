"use client";
import { useActionState } from "react";
import { setPassword } from "@/app/auth-actions";
import { AuthShell } from "@/components/AuthShell";
import { Button, Field, Input, Notice } from "@/components/ui";

export default function SetPasswordPage() {
  const [state, action, pending] = useActionState(setPassword, undefined);
  return (
    <AuthShell title="Choose your password">
      <form action={action} className="space-y-4">
        <Field label="New password" hint="At least 8 characters.">
          <Input name="password" type="password" autoComplete="new-password" required minLength={8} />
        </Field>
        <Field label="Type it again"><Input name="confirm" type="password" autoComplete="new-password" required /></Field>
        {state?.error && <Notice tone="red">{state.error}</Notice>}
        <Button className="w-full" disabled={pending}>{pending ? "Saving…" : "Save and continue"}</Button>
      </form>
    </AuthShell>
  );
}
