import Image from "next/image";
import { photoAction } from "@/app/admin/photo-actions";
import { Card } from "./ui";
import { PhotoInput } from "./PhotoInput";

/** Upload (multiple), reorder (up/down) and delete photos. First photo is the main one. */
export function PhotoManager({ kind, id, images, note }: { kind: "product" | "competition" | "giveaway"; id: string; images: string[]; note?: string }) {
  const action = photoAction.bind(null, kind, id);
  return (
    <Card title="PHOTOS" id="photos">
      {note && <p className="mb-3 text-[13px] text-muted">{note}</p>}
      {images.length === 0 && <p className="mb-4 text-[13px] text-muted">No photos yet.</p>}
      <ol className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {images.map((src, i) => (
          <li key={src + i} className="border border-line rounded-xl">
            <a href={src} target="_blank" rel="noopener" className="relative block aspect-square bg-raised">
              <Image src={src} alt={`Photo ${i + 1}`} fill sizes="200px" className="object-cover" unoptimized={src.startsWith("http")} />
              {i === 0 && <span className="absolute left-1 top-1 bg-raised px-1.5 py-0.5 text-[9px] font-bold uppercase text-fg">Main</span>}
            </a>
            <form action={action} className="flex">
              <input type="hidden" name="index" value={i} />
              <button name="op" value="up" disabled={i === 0} className="flex-1 border-r border-line py-1.5 text-[12px] font-bold disabled:opacity-30" aria-label={`Move photo ${i + 1} earlier`}>↑</button>
              <button name="op" value="down" disabled={i === images.length - 1} className="flex-1 border-r border-line py-1.5 text-[12px] font-bold disabled:opacity-30" aria-label={`Move photo ${i + 1} later`}>↓</button>
              <button name="op" value="delete" className="flex-1 py-1.5 text-[12px] font-bold text-hot" aria-label={`Delete photo ${i + 1}`}>✕</button>
            </form>
          </li>
        ))}
      </ol>
      <form action={action} className="flex flex-wrap items-end gap-2">
        <input type="hidden" name="op" value="upload" />
        <div className="flex-1">
          <label className="label" htmlFor={`photos-${id}`}>Upload photos</label>
          <PhotoInput id={`photos-${id}`} />
        </div>
        <button className="btn min-h-[48px] px-4 text-[12px]">Upload</button>
      </form>
      <form action={action} className="mt-3 flex flex-wrap items-end gap-2">
        <input type="hidden" name="op" value="path" />
        <div className="flex-1">
          <label className="label" htmlFor={`path-${id}`}>Or add an existing file path</label>
          <input id={`path-${id}`} name="path" placeholder="/prizes/shell-1.jpg" className="field" />
        </div>
        <button className="btn btn-ghost min-h-[48px] px-4 text-[12px]">Add path</button>
      </form>
    </Card>
  );
}
