"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { signOut } from "@/app/auth-actions";

type NavLink = { href: string; label: string; count?: number };

export function TopBar({ links, who, role }: { links: NavLink[]; who: string; role: string }) {
  const path = usePathname();
  const [menu, setMenu] = useState(false); // phone menu
  const [acct, setAcct] = useState(false); // account dropdown
  const acctRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!acct) return;
    const close = (e: MouseEvent) => { if (!acctRef.current?.contains(e.target as Node)) setAcct(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setAcct(false); };
    document.addEventListener("mousedown", close); document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("mousedown", close); document.removeEventListener("keydown", esc); };
  }, [acct]);

  const active = (href: string) => path === href || path.startsWith(href + "/");
  const initial = (who.trim()[0] ?? "?").toUpperCase();

  return (
    <header className="no-print sticky top-0 z-30 border-b border-line bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-4xl items-center gap-6 px-4 sm:px-6">
        <Link href="/" className="flex shrink-0 items-center gap-2.5" aria-label="Craft Vendor Portal home">
          <Image src="/logos/craft-enterprises.png" alt="Craft Enterprises" width={1400} height={87} className="h-3 w-auto" priority />
          <span className="hidden text-[11px] font-medium uppercase tracking-[0.12em] text-muted sm:inline">Vendor Portal</span>
        </Link>

        <nav className="hidden h-full items-stretch gap-5 sm:flex">
          {links.map((l) => (
            <Link key={l.href} href={l.href}
              className={`flex items-center border-b-2 text-sm transition-colors ${active(l.href) ? "border-accent font-medium text-ink" : "border-transparent text-muted hover:text-ink"}`}>
              {l.label}{l.count ? <span className="ml-1.5 inline-grid min-w-5 place-items-center rounded-full bg-[#b42318] px-1.5 text-[11px] font-semibold leading-5 text-white">{l.count}</span> : null}
            </Link>
          ))}
        </nav>

        <div className="relative ml-auto hidden sm:block" ref={acctRef}>
          <button onClick={() => setAcct((v) => !v)} aria-expanded={acct}
            className="flex items-center gap-2 rounded-full py-1 pl-1 pr-2.5 text-sm text-muted hover:bg-page hover:text-ink">
            <span className="grid h-7 w-7 place-items-center rounded-full bg-accent text-xs font-semibold text-white">{initial}</span>
            <span className="max-w-[10rem] truncate">{role === "Craft team" ? "Craft team" : who}</span>
            <svg viewBox="0 0 20 20" className={`h-4 w-4 shrink-0 transition-transform ${acct ? "rotate-180" : ""}`} fill="currentColor"><path d="M5.3 7.3a1 1 0 0 1 1.4 0L10 10.6l3.3-3.3a1 1 0 1 1 1.4 1.4l-4 4a1 1 0 0 1-1.4 0l-4-4a1 1 0 0 1 0-1.4Z" /></svg>
          </button>
          {acct && (
            <div className="absolute right-0 top-full mt-2 w-60 rounded-xl border border-line bg-white p-1.5 shadow-lg">
              <div className="px-3 py-2">
                <div className="truncate text-sm font-medium">{who}</div>
                <div className="text-xs text-muted">{role}</div>
              </div>
              <div className="my-1 border-t border-line" />
              <form action={signOut}>
                <button className="w-full rounded-lg px-3 py-2 text-left text-sm text-ink hover:bg-page">Sign out</button>
              </form>
            </div>
          )}
        </div>

        <button onClick={() => setMenu((v) => !v)} aria-expanded={menu} aria-label="Menu"
          className="relative ml-auto grid h-9 w-9 place-items-center rounded-lg text-ink hover:bg-page sm:hidden">
          {!menu && links.some((l) => l.count) && <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-[#b42318]" />}
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            {menu ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
          </svg>
        </button>
      </div>

      {menu && (
        <div className="border-t border-line bg-white px-4 pb-4 pt-2 sm:hidden">
          {links.map((l) => (
            <Link key={l.href} href={l.href} onClick={() => setMenu(false)}
              className={`flex items-center rounded-lg px-3 py-2.5 text-[15px] ${active(l.href) ? "bg-accent-soft font-medium text-accent" : "text-ink"}`}>
              {l.label}{l.count ? <span className="ml-1.5 inline-grid min-w-5 place-items-center rounded-full bg-[#b42318] px-1.5 text-[11px] font-semibold leading-5 text-white">{l.count}</span> : null}
            </Link>
          ))}
          <div className="mt-2 border-t border-line pt-3">
            <div className="flex items-center gap-2.5 px-3 pb-2">
              <span className="grid h-7 w-7 place-items-center rounded-full bg-accent text-xs font-semibold text-white">{initial}</span>
              <div className="min-w-0"><div className="truncate text-sm font-medium">{who}</div><div className="text-xs text-muted">{role}</div></div>
            </div>
            <form action={signOut}>
              <button className="w-full rounded-lg px-3 py-2.5 text-left text-[15px] text-ink hover:bg-page">Sign out</button>
            </form>
          </div>
        </div>
      )}
    </header>
  );
}
