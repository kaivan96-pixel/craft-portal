import { requireTeam } from "@/lib/auth";
import { TopBar } from "@/components/TopBar";

export default async function TeamLayout({ children }: { children: React.ReactNode }) {
  const me = await requireTeam();
  return (
    <>
      <TopBar who={me.email} role="Craft team" links={[{ href: "/pos", label: "Purchase orders" }, { href: "/settings", label: "Settings" }]} />
      {children}
    </>
  );
}
