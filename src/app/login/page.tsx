import { AuthShell } from "@/components/AuthShell";
import { LoginForm } from "./LoginForm";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  const { next, error } = await searchParams;
  return (
    <AuthShell title="Sign in">
      {error === "link" && (
        <p className="mb-4 rounded-xl bg-[#fdf3e2] px-4 py-3 text-sm text-[#9a5b00]">
          That link has expired or was already used. Use “Forgot password?” to get a new one.
        </p>
      )}
      <LoginForm next={next ?? "/"} />
    </AuthShell>
  );
}
