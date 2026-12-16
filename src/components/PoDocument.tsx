import { Card } from "@/components/ui";
import { PoLines } from "@/components/PoLines";
import Image from "next/image";
import { day } from "@/lib/format";
import { companyLogo } from "@/lib/brand";

export type PoDoc = {
  po_number: string; po_date: string; amount: number;
  company: { name: string; address: string; gstin: string };
  vendor: { name: string; gstin: string };
  lines: { id: string; item: string; quantity: number; rate: number; gst_rate: number }[];
};

/** The PO as a document on the billing company's letterhead. Same for team and vendor. */
export function PoDocument({ po }: { po: PoDoc }) {
  const logo = companyLogo(po.company.name);
  return (
    <Card>
      <div className="mb-6 border-b-2 border-accent pb-5">
        <Image src={logo.src} alt={po.company.name} width={logo.w} height={logo.h}
          className={logo.h / logo.w > 0.3 ? "mb-3 h-16 w-auto rounded" : logo.h / logo.w > 0.1 ? "mb-3 h-12 w-auto" : "mb-3 h-6 w-auto"} />
        <div className="text-lg font-semibold">{po.company.name}</div>
        {po.company.address && <div className="whitespace-pre-line text-sm text-muted">{po.company.address}</div>}
        {po.company.gstin && <div className="text-sm text-muted">GSTIN {po.company.gstin}</div>}
        <div className="mt-4 text-sm font-semibold tracking-widest text-accent">PURCHASE ORDER</div>
      </div>
      <dl className="mb-6 grid gap-4 text-sm sm:grid-cols-3">
        <div><dt className="text-xs text-muted">To</dt><dd>{po.vendor.name}{po.vendor.gstin && <div className="text-muted">GSTIN {po.vendor.gstin}</div>}</dd></div>
        <div><dt className="text-xs text-muted">PO number</dt><dd>{po.po_number}</dd></div>
        <div><dt className="text-xs text-muted">PO date</dt><dd>{day(po.po_date)}</dd></div>
      </dl>
      <PoLines lines={po.lines} total={po.amount} />
      <p className="mt-6 text-sm text-muted">Deliver to: Craft Enterprises warehouse, Bhiwandi. Please quote the PO number on your invoice.</p>
    </Card>
  );
}

type Row = {
  po_number: string; po_date: string; amount: number | string;
  companies: unknown; vendors: unknown;
};
type LineRow = { id: string; item: string; quantity: number | string; rate: number | string; gst_rate: number | string };

export function toPoDoc(po: Row, lines: LineRow[] | null): PoDoc {
  return {
    po_number: po.po_number, po_date: po.po_date, amount: Number(po.amount),
    company: po.companies as PoDoc["company"], vendor: po.vendors as PoDoc["vendor"],
    lines: (lines ?? []).map((l) => ({ ...l, quantity: Number(l.quantity), rate: Number(l.rate), gst_rate: Number(l.gst_rate) })),
  };
}

export const PO_DOC_SELECT = "id, po_number, po_date, amount, companies(name, address, gstin), vendors(name, gstin)";
