import { cn } from "@/lib/cn";

/** Velq's verified mark — baked into every product card and page. */
export function CheckedStamp({ className, large }: { className?: string; large?: boolean }) {
  return (
    <span className={cn("stamp", large && "px-3 py-1.5 text-[11px]", className)}>
      <svg aria-hidden width={large ? 14 : 12} height={large ? 14 : 12} viewBox="0 0 16 16" fill="none">
        <path d="M8 1l1.8 1.3 2.2-.1.7 2.1 1.8 1.3-.7 2.1.7 2.1-1.8 1.3-.7 2.1-2.2-.1L8 15l-1.8-1.3-2.2.1-.7-2.1-1.8-1.3.7-2.1-.7-2.1 1.8-1.3.7-2.1 2.2.1L8 1z" fill="#C9A227" />
        <path d="M5.2 8.2l1.8 1.8 3.8-3.9" stroke="#0A0A0A" strokeWidth="1.6" strokeLinecap="square" />
      </svg>
      Checked in hand
    </span>
  );
}
