import type { ReactNode } from "react";

/** Satu-dua kalimat "artinya apa" di bawah grafik. */
export function Insight({ children }: { children: ReactNode }) {
  return (
    <p className="mt-3 flex gap-2 rounded-xl bg-accent-soft/70 px-3 py-2 text-[12.5px] leading-snug text-ink">
      <span aria-hidden className="mt-[5px] h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />
      <span>{children}</span>
    </p>
  );
}
