"use client";
import { useTransition } from "react";
import { dropMedia, firstMedia, saveMedia, signMedia } from "@/app/admin/actions";
import { PhotoUpload } from "@/components/PhotoUpload";
import { photoUrl, videoPoster } from "@/lib/media-url";
import type { Media, MediaKind } from "@/lib/options";

const groups: { kind: MediaKind; title: string; hint: string; label: string; accept: string; maxMb: number; one?: boolean }[] = [
  { kind: "exterior", title: "Exterior photos", hint: "The first one is the cover, shown in listings.", label: "Add exterior photos", accept: "image/*", maxMb: 10 },
  { kind: "interior", title: "Interior photos", hint: "", label: "Add interior photos", accept: "image/*", maxMb: 10 },
  { kind: "spin", title: "360° set", hint: "24 to 72 photos taken around the car, evenly spaced. Name the files in order (1, 2, 3…) and add them all at once. The 360° view appears from 24 photos.", label: "Add the 360° set", accept: "image/*", maxMb: 10 },
  { kind: "video", title: "Video", hint: "MP4 or MOV.", label: "Add a video", accept: "video/mp4,video/quicktime,video/webm", maxMb: 100 },
  { kind: "model", title: "3D model", hint: "A GLB file of this exact car that you have the right to use. It replaces the photo set in the 360° view and can be turned in every direction.", label: "Add a 3D model", accept: ".glb", maxMb: 10, one: true },
];

export function MediaManager({ id, media }: { id: number; media: Media[] }) {
  const [busy, start] = useTransition();
  return (
    <div className="grid gap-10" aria-busy={busy}>
      {groups.map((g) => {
        const items = media.filter((m) => m.kind === g.kind);
        const remove = (ids: number[], what: string) => { if (window.confirm(`Delete ${what}? This can't be undone.`)) start(() => dropMedia(id, ids)); };
        return (
          <section key={g.kind}>
            <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-6"><h3 className="font-semibold">{g.title}{items.length > 0 && <span className="figures ml-2 font-normal text-muted">{items.length}</span>}</h3>
              {g.kind === "spin" && items.length > 0 && <button type="button" className="link text-[0.9375rem]" disabled={busy} onClick={() => remove(items.map((m) => m.id), "the whole 360° set")}>Delete the set</button>}</div>
            {g.hint && <p className="mb-3 max-w-[42rem] text-[0.9375rem] text-muted">{g.hint}</p>}
            {items.length > 0 && (g.kind === "model" ? <p className="mb-3 flex gap-5">Model added<button type="button" className="link" disabled={busy} onClick={() => remove(items.map((m) => m.id), "the 3D model")}>Delete</button></p> : (
              <ul className={`mb-3 grid gap-2 ${g.kind === "spin" ? "grid-cols-6 sm:grid-cols-9 xl:grid-cols-12" : "grid-cols-2 sm:grid-cols-4"}`}>
                {items.map((m, i) => (
                  <li key={m.id}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={g.kind === "video" ? videoPoster(m.file) : photoUrl(m.file, 480)} alt={`${g.title} ${i + 1}`} loading="lazy" className="aspect-[3/2] w-full bg-line object-cover" />
                    {g.kind !== "spin" && <p className="mt-1.5 flex justify-between text-[0.9375rem]">
                      {i === 0 ? <span className="text-accent">{g.kind === "exterior" ? "Cover" : "First"}</span> : <button type="button" className="underline-offset-4 hover:underline" disabled={busy} onClick={() => start(() => firstMedia(id, m.id))}>{g.kind === "exterior" ? "Make cover" : "Move first"}</button>}
                      <button type="button" className="text-danger underline-offset-4 hover:underline" disabled={busy} onClick={() => remove([m.id], "this file")}>Delete</button></p>}
                  </li>
                ))}
              </ul>
            ))}
            {!(g.one && items.length) && <PhotoUpload sign={() => signMedia(id, g.kind)} onDone={(r) => saveMedia(id, g.kind, r)} accept={g.accept} maxMb={g.maxMb} multiple={!g.one} label={g.label} />}
          </section>
        );
      })}
    </div>
  );
}
