import { requireTeam } from "@/lib/auth";
import { TopBar } from "@/components/TopBar";
import { todayIST } from "@/lib/format";
import { duePos } from "@/lib/due";

export default async function TeamLayout({ children }: { children: React.ReactNode }) {
  const me = await requireTeam();
  const dueToday = (await duePos(todayIST())).length;
  return (
    <>
      <TopBar who={me.email} role="Craft team" links={[
        { href: "/pos", label: "Purchase orders" },
        { href: "/payments", label: "Payments due", count: dueToday },
        { href: "/settings", label: "Settings" },
      ]} />
      {children}
    </>
  );
}
