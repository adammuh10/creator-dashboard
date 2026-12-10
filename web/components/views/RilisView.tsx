"use client";

import { KePengaturan } from "./PageHeader";
import { useEffect } from "react";
import { Card } from "../ui/Card";
import { PageHeader } from "./PageHeader";
import { tgl } from "@/lib/cuan";
import { RILIS, tandaiRilisDilihat } from "@/lib/rilis";

export function RilisView() {
  useEffect(() => {
    tandaiRilisDilihat();
  }, []);
  return (
    <>
      <KePengaturan />
      <PageHeader title="Apa yang baru" sub="Riwayat perubahan Creator Dashboard, versi terbaru paling atas." />
      <ol className="relative space-y-3 border-l-2 border-line pl-5 sm:ml-2">
        {RILIS.map((r, i) => (
          <li key={r.versi} className="relative">
            <span className={`absolute -left-[29px] top-5 h-4 w-4 rounded-full border-2 border-page ${i === 0 ? "bg-accent" : "bg-line"}`} aria-hidden />
            <Card>
              <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                <span className="rounded-full bg-accent-soft px-2 py-0.5 text-[12px] font-bold text-link">v{r.versi}</span>
                <h2 className="text-[16px] font-bold">{r.judul}</h2>
                {i === 0 && <span className="rounded-full bg-accent px-2 py-0.5 text-[11px] font-semibold text-on-accent">Terbaru</span>}
                <span className="ml-auto text-[12.5px] text-ink-2">{tgl(r.tanggal)}</span>
              </div>
              <ul className="mt-3 space-y-1.5 text-[13.5px]">
                {r.poin.map((p) => (
                  <li key={p} className="flex gap-2">
                    <span className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-accent" aria-hidden />
                    <span>{p}</span>
                  </li>
                ))}
              </ul>
            </Card>
          </li>
        ))}
      </ol>
    </>
  );
}
