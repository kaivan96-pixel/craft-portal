import { redirect } from "next/navigation";
import { getMe } from "@/lib/auth";
import { signOut } from "@/app/auth-actions";
import { AuthShell } from "@/components/AuthShell";
import { Button } from "@/components/ui";

export default async function Home() {
  const me = await getMe();
  if (!me) redirect("/login");
  if (me.kind === "team") redirect("/pos");
  if (me.kind === "vendor") redirect("/vendor");
  return (
    <AuthShell title="No access yet">
      <p className="mb-6 text-sm text-muted">This login ({me.email}) isn’t linked to a vendor yet. Please contact Craft Enterprises.</p>
      <form action={signOut}><Button kind="secondary" className="w-full">Sign out</Button></form>
    </AuthShell>
  );
}
