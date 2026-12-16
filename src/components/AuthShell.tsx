import type { ReactNode } from "react";
import Image from "next/image";
import { APP_NAME } from "@/lib/brand";

export function AuthShell({ title, children }: { title: string; children: ReactNode }) {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-4 py-10">
      <div className="w-full max-w-sm">
        <div className="mb-7 flex flex-col items-center text-center">
          <Image src="/logos/ce-monogram.png" alt="Craft Enterprises" width={249} height={266} className="h-16 w-auto" priority />
          <p className="mt-3 text-lg font-semibold tracking-tight text-accent">{APP_NAME}</p>
          <p className="text-xs text-muted">Purchase orders, invoices and payments</p>
        </div>
        <div className="rounded-2xl border border-line bg-white p-6 shadow-sm sm:p-8">
          <h1 className="mb-6 text-xl font-semibold tracking-tight">{title}</h1>
          {children}
        </div>
      </div>
      <div className="mt-10 flex flex-wrap items-center justify-center gap-x-6 gap-y-3 opacity-90">
        <Image src="/logos/craft-llp.png" alt="Craft Enterprises Corporate Gifting Solutions LLP" width={1400} height={260} className="h-7 w-auto" />
        <Image src="/logos/pavaki.png" alt="Pavaki Enterprises" width={704} height={411} className="h-9 w-auto rounded" />
      </div>
    </main>
  );
}
