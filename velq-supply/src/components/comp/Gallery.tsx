"use client";
import Image from "next/image";
import { useState } from "react";
import { cn } from "@/lib/cn";

/** Own-photo gallery. Clean fade between shots — photos never parallax or scale. */
export function Gallery({ images, alt, aspect = "aspect-[4/5]" }: { images: string[]; alt: string; aspect?: string }) {
  const [i, setI] = useState(0);
  if (!images.length) return null;
  return (
    <div>
      <div className={cn("relative overflow-hidden border border-line bg-surface rounded-xl", aspect)}>
        {images.map((src, idx) => (
          <Image
            key={src + idx}
            src={src}
            alt={idx === 0 ? alt : `${alt} — photo ${idx + 1}`}
            fill
            priority={idx === 0}
            sizes="(max-width: 1024px) 100vw, 50vw"
            className={cn("object-cover transition-opacity duration-500", idx === i ? "opacity-100" : "opacity-0")}
            aria-hidden={idx !== i}
          />
        ))}
        {images.length > 1 && (
          <div className="absolute bottom-3 right-3 bg-raised px-2 py-1 text-[11px] font-bold text-fg tabular">
            {i + 1} / {images.length}
          </div>
        )}
      </div>
      {images.length > 1 && (
        <div className="no-scrollbar mt-2 flex gap-2 overflow-x-auto">
          {images.map((src, idx) => (
            <button
              key={src + idx}
              type="button"
              onClick={() => setI(idx)}
              aria-label={`Show photo ${idx + 1}`}
              aria-current={idx === i}
              className={cn("relative h-20 w-16 shrink-0 border-2 bg-surface rounded-2xl", idx === i ? "border-line" : "border-transparent opacity-70 hover:opacity-100")}
            >
              <Image src={src} alt="" fill sizes="64px" className="object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
