"use client";
import { useRef, useState } from "react";
import type { Receipt, SignedUpload } from "@/lib/uploads";

export type Signer = () => Promise<SignedUpload | { error: string }>;

function send(file: File, { url, fields }: SignedUpload, progress: (part: number) => void) {
  return new Promise<Receipt>((done, fail) => {
    const form = new FormData();
    for (const [k, v] of Object.entries(fields)) form.set(k, v);
    form.set("file", file);
    const xhr = new XMLHttpRequest();
    xhr.open("POST", url);
    xhr.responseType = "json";
    xhr.upload.onprogress = (e) => progress(e.loaded / e.total);
    xhr.onload = () => {
      if (xhr.status !== 200) return fail(new Error(xhr.response?.error?.message ?? "The upload failed."));
      const { public_id, version, signature } = xhr.response;
      done({ public_id, version, signature });
    };
    xhr.onerror = () => fail(new Error("The connection dropped."));
    xhr.send(form);
  });
}

/** Sends files straight to storage, three at a time, and hands back a receipt for each in the order chosen. */
export function PhotoUpload({ sign, onDone, accept = "image/*", multiple = true, limit = 80, maxMb = 10, label }: {
  sign: Signer; onDone: (receipts: Receipt[]) => Promise<void> | void; accept?: string; multiple?: boolean; limit?: number; maxMb?: number; label: string;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [status, setStatus] = useState<{ part: number; n: number } | null>(null);
  const [problems, setProblems] = useState<string[]>([]);

  async function upload(chosen: FileList) {
    // Names in natural order, so frame-2 comes before frame-10.
    const files = [...chosen].sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
    const issues: string[] = files.length > limit ? [`Only the first ${limit} files were used.`] : [];
    const queue = files.slice(0, limit).filter((f) => f.size <= maxMb * 1e6 || (issues.push(`${f.name} is over ${maxMb} MB.`), false));
    const parts = queue.map(() => 0);
    const receipts: (Receipt | null)[] = queue.map(() => null);
    const show = () => setStatus({ part: parts.reduce((a, b) => a + b, 0) / (queue.length || 1), n: queue.length });
    show();
    let next = 0;
    await Promise.all(Array.from({ length: 3 }, async () => {
      for (let i = next++; i < queue.length; i = next++) {
        try {
          const signed = await sign();
          if ("error" in signed) throw new Error(signed.error);
          receipts[i] = await send(queue[i], signed, (p) => { parts[i] = p; show(); });
        } catch (e) { issues.push(`${queue[i].name}: ${(e as Error).message}`); }
        parts[i] = 1; show();
      }
    }));
    const good = receipts.filter((r) => r !== null);
    try { if (good.length) await onDone(good); } catch { issues.push("The files were sent but could not be saved. Please try again."); }
    setProblems(issues);
    setStatus(null);
    if (input.current) input.current.value = "";
  }
  return (
    <div>
      <label className="relative flex min-h-24 flex-col items-center justify-center gap-1 border border-dashed border-titanium px-5 py-4 text-center transition-colors hover:border-current has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-champagne">
        <input ref={input} type="file" accept={accept} multiple={multiple} disabled={!!status} className="absolute inset-0 cursor-pointer opacity-0" aria-label={label} onChange={(e) => e.target.files?.length && upload(e.target.files)} />
        <span className="font-semibold">{status ? `Uploading ${status.n} ${status.n === 1 ? "file" : "files"}` : label}</span>
        <span className="text-[0.9375rem] opacity-75">{status ? `${Math.round(status.part * 100)}%` : `Choose or drop here. Up to ${maxMb} MB each.`}</span>
        {status && <span className="absolute inset-x-0 bottom-0 h-1 origin-left bg-champagne transition-transform" style={{ transform: `scaleX(${status.part})` }} />}
      </label>
      {problems.length > 0 && <ul role="alert" className="mt-2 text-[0.9375rem] text-danger">{problems.map((p) => <li key={p}>{p}</li>)}</ul>}
    </div>
  );
}
