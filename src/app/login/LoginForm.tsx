"use client";
import Link from "next/link";
import { useActionState } from "react";
import { signIn } from "@/app/auth-actions";
import { Button, Field, Input, Notice } from "@/components/ui";

export function LoginForm({ next }: { next: string }) {
  const [state, action, pending] = useActionState(signIn, undefined);
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="next" value={next} />
      <Field label="Email"><Input name="email" type="email" autoComplete="email" required /></Field>
      <Field label="Password"><Input name="password" type="password" autoComplete="current-password" required /></Field>
      {state?.error && <Notice tone="red">{state.error}</Notice>}
      <Button className="w-full" disabled={pending}>{pending ? "Signing in…" : "Sign in"}</Button>
      <p className="text-center text-sm"><Link href="/forgot" className="text-muted hover:text-ink">Forgot password?</Link></p>
    </form>
  );
}
