import { inr, qty } from "@/lib/format";

type L = { id: string; item: string; quantity: number; rate: number; gst_rate: number };

export function PoLines({ lines, total }: { lines: L[]; total: number }) {
  const amt = (l: L) => l.quantity * l.rate * (1 + l.gst_rate / 100);
  return (
    <>
    {/* Phone: one block per line */}
    <ul className="-mx-5 divide-y divide-line border-y border-line sm:hidden">
      {lines.map((l) => (
        <li key={l.id} className="flex justify-between gap-3 px-5 py-3 text-sm">
          <div className="min-w-0">
            <div>{l.item}</div>
            <div className="text-xs text-muted tabular-nums">{qty(l.quantity)} × {inr(l.rate)} · GST {Number(l.gst_rate)}%</div>
          </div>
          <div className="whitespace-nowrap tabular-nums">{inr(amt(l))}</div>
        </li>
      ))}
      <li className="flex justify-between px-5 py-3 text-sm font-semibold"><span>Total incl. GST</span><span className="tabular-nums">{inr(total)}</span></li>
    </ul>
    {/* Laptop: table */}
    <div className="-mx-5 hidden overflow-x-auto sm:-mx-6 sm:block">
      <table className="w-full min-w-[34rem] text-sm">
        <thead>
          <tr className="border-b border-line text-left text-xs text-muted">
            <th className="px-5 py-2 font-medium sm:px-6">Item</th>
            <th className="px-2 py-2 text-right font-medium">Qty</th>
            <th className="px-2 py-2 text-right font-medium">Rate</th>
            <th className="px-2 py-2 text-right font-medium">GST</th>
            <th className="px-5 py-2 text-right font-medium sm:px-6">Amount incl. GST</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {lines.map((l) => (
            <tr key={l.id}>
              <td className="px-5 py-2.5 sm:px-6">{l.item}</td>
              <td className="px-2 py-2.5 text-right tabular-nums">{qty(l.quantity)}</td>
              <td className="px-2 py-2.5 text-right tabular-nums">{inr(l.rate)}</td>
              <td className="px-2 py-2.5 text-right tabular-nums">{Number(l.gst_rate)}%</td>
              <td className="px-5 py-2.5 text-right tabular-nums sm:px-6">{inr(amt(l))}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr className="border-t border-line font-semibold">
            <td className="px-5 py-3 sm:px-6" colSpan={4}>Total</td>
            <td className="px-5 py-3 text-right tabular-nums sm:px-6">{inr(total)}</td>
          </tr>
        </tfoot>
      </table>
    </div>
    </>
  );
}
