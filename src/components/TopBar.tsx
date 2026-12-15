import Link from "next/link";
import { signOut } from "@/app/auth-actions";

export function TopBar({ links, who }: { links: { href: string; label: string }[]; who: string }) {
  return (
    <header className="no-print border-b border-line bg-white">
      <div className="mx-auto flex max-w-4xl items-center gap-1 px-4 py-3 sm:px-6">
        <span className="mr-3 hidden text-sm font-semibold sm:inline">Craft Enterprises</span>
        <nav className="flex flex-1 items-center gap-1 overflow-x-auto">
          {links.map((l) => (
            <Link key={l.href} href={l.href} className="whitespace-nowrap rounded-full px-3 py-1.5 text-sm text-muted hover:bg-page hover:text-ink">
              {l.label}
            </Link>
          ))}
        </nav>
        <span className="hidden max-w-[14rem] truncate text-xs text-muted md:inline">{who}</span>
        <form action={signOut}>
          <button className="rounded-full px-3 py-1.5 text-sm text-muted hover:bg-page hover:text-ink">Sign out</button>
        </form>
      </div>
    </header>
  );
}
