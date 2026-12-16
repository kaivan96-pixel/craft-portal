"use client";
export function PrintButton() {
  return (
    <button onClick={() => window.print()} className="no-print rounded-full border border-line bg-white px-4 py-1.5 text-sm hover:bg-page">
      Download PDF
    </button>
  );
}
