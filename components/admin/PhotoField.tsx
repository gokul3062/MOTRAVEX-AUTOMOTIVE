"use client";
import { useState } from "react";
import { signServicePhoto } from "@/app/admin/actions";
import { Problem } from "@/components/form";
import { PhotoUpload } from "@/components/PhotoUpload";
import { photoUrl } from "@/lib/media-url";

/** One photo in a form. The form carries the old file's name, or the receipt for a new one. */
export function PhotoField({ name, label, file }: { name: string; label: string; file?: string | null }) {
  const [now, setNow] = useState({ file: file ?? "", value: file ?? "" });
  return (
    <div className="field"><p className="label">{label}</p><input type="hidden" name={name} value={now.value} />
      {now.file ? <>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={photoUrl(now.file, 480)} alt="" className="aspect-[3/2] w-full object-cover" /><button type="button" className="link mt-2 text-[0.9375rem]" onClick={() => setNow({ file: "", value: "" })}>Replace or remove</button></>
        : <PhotoUpload sign={signServicePhoto} multiple={false} label="Add photo" onDone={([r]) => setNow({ file: r.public_id, value: JSON.stringify(r) })} />}
      <Problem name={name} />
    </div>
  );
}
