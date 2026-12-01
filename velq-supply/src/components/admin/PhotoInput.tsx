"use client";
import { useState } from "react";
import { compressInput, UPLOAD_BUDGET_BYTES } from "@/lib/compress-image";

/** File input that shrinks photos in the browser first, so uploads stay under Vercel's request limit. */
export function PhotoInput({ id }: { id: string }) {
  const [msg, setMsg] = useState<string | null>(null);
  return (
    <>
      <input
        id={id}
        type="file"
        name="photos"
        accept="image/jpeg,image/png,image/webp,image/avif,image/heic"
        multiple
        className="field"
        onChange={async (e) => {
          const input = e.currentTarget;
          const form = input.form;
          const submit = form?.querySelector<HTMLButtonElement>("button");
          if (submit) submit.disabled = true;
          setMsg("Preparing photos…");
          const total = await compressInput(input);
          if (submit) submit.disabled = total > UPLOAD_BUDGET_BYTES;
          setMsg(total > UPLOAD_BUDGET_BYTES ? "Too much in one go — upload fewer photos at a time (about 6)." : `${input.files?.length ?? 0} ready (${(total / 1024 / 1024).toFixed(1)}MB).`);
        }}
      />
      {msg && <p className="mt-1 text-[12px] text-smoke">{msg}</p>}
    </>
  );
}
