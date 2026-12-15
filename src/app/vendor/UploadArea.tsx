"use client";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { recordUpload } from "./actions";
import { cx } from "@/components/ui";

const OK_TYPES = ["application/pdf", "image/jpeg", "image/png", "image/webp"];
const MAX = 15 * 1024 * 1024;

/** Vendor only picks files (or drops them). Nothing to type. */
export function UploadArea({ poId, type, label, hint, disabled }: {
  poId: string; type: "invoice" | "proof_of_delivery"; label: string; hint: string; disabled?: boolean;
}) {
  const input = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const [busy, setBusy] = useState<string>();
  const [error, setError] = useState<string>();
  const [over, setOver] = useState(false);

  async function send(files: FileList | File[]) {
    setError(undefined);
    const supabase = createClient();
    const list = Array.from(files);
    for (const [i, f] of list.entries()) {
      if (!OK_TYPES.includes(f.type)) { setError(`${f.name}: please upload a PDF or a photo (JPG/PNG).`); continue; }
      if (f.size > MAX) { setError(`${f.name} is larger than 15 MB.`); continue; }
      setBusy(list.length > 1 ? `Uploading ${i + 1} of ${list.length}…` : "Uploading…");
      const ext = f.type === "application/pdf" ? "pdf" : f.type.split("/")[1].replace("jpeg", "jpg");
      const path = `${poId}/docs/${crypto.randomUUID()}.${ext}`;
      const { error: upErr } = await supabase.storage.from("po-files").upload(path, f, { contentType: f.type });
      if (upErr) { setError(`${f.name} could not be uploaded. Please try again.`); continue; }
      const r = await recordUpload({ poId, type, path, name: f.name });
      if (r?.error) setError(r.error);
    }
    setBusy(undefined);
    if (input.current) input.current.value = "";
    router.refresh();
  }

  return (
    <div>
      <button
        type="button"
        disabled={disabled || !!busy}
        onClick={() => input.current?.click()}
        onDragOver={(e) => { e.preventDefault(); setOver(true); }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => { e.preventDefault(); setOver(false); if (!disabled && !busy && e.dataTransfer.files.length) send(e.dataTransfer.files); }}
        className={cx(
          "flex w-full flex-col items-center justify-center rounded-2xl border border-dashed px-4 py-6 text-center transition-colors",
          over ? "border-accent bg-accent-soft" : "border-[#cfd4dc] bg-page/60 hover:border-accent hover:bg-accent-soft/50",
          (disabled || busy) && "cursor-not-allowed opacity-60",
        )}
      >
        <span className="text-sm font-medium">{busy ?? label}</span>
        {!busy && <span className="mt-1 text-xs text-muted">{hint}</span>}
      </button>
      <input ref={input} type="file" hidden multiple accept="application/pdf,image/jpeg,image/png,image/webp"
        onChange={(e) => e.target.files?.length && send(e.target.files)} />
      {error && <p className="mt-2 text-sm text-[#b42318]">{error}</p>}
    </div>
  );
}
