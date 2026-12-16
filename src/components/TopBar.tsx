import Link from "next/link";
import Image from "next/image";
import { signOut } from "@/app/auth-actions";

export function TopBar({ links, who }: { links: { href: string; label: string }[]; who: string }) {
  return (
    <header className="no-print border-b border-line bg-white">
      <div className="mx-auto flex max-w-4xl items-center gap-1 px-4 py-2.5 sm:px-6">
        <Link href="/" className="mr-3 flex shrink-0 items-center gap-2">
          <Image src="/logos/craft-enterprises.png" alt="Craft Enterprises" width={1400} height={87} className="h-4 w-auto sm:h-5" priority />
          <span className="hidden border-l border-line pl-2 text-sm font-medium text-muted sm:inline">Vendor Portal</span>
        </Link>
        <nav className="flex flex-1 items-center gap-1 overflow-x-auto">
          {links.map((l) => (
            <Link key={l.href} href={l.href} className="whitespace-nowrap rounded-full px-3 py-1.5 text-sm text-muted hover:bg-accent-soft hover:text-accent">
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
