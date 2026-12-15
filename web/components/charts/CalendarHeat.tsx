"use client";
import { motion, useReducedMotionConfig } from "motion/react";
import { useState } from "react";
import { lokal } from "@/lib/lokal";

/** Kalender 13 minggu: kolom = minggu, baris = hari. Warna = views dari postingan hari itu. */
export function CalendarHeat({
  days,
  animKey = "",
}: {
  days: { label: string; weekday: number; month: string; posts: number; views: number }[];
  animKey?: string;
}) {
  const reduce = useReducedMotionConfig();
  const [hover, setHover] = useState<number | null>(null);
  const max = Math.max(...days.map((d) => d.views), 1);
  const weeks: (number | null)[][] = [];
  let col: (number | null)[] = new Array(7).fill(null);
  days.forEach((d, i) => {
    if (d.weekday === 0 && i > 0) {
      weeks.push(col);
      col = new Array(7).fill(null);
    }
    col[d.weekday] = i;
  });
  weeks.push(col);
  const monthAt = weeks.map((w, wi) => {
    const first = w.find((x) => x !== null);
    const prev = wi ? weeks[wi - 1].find((x) => x !== null) : null;
    return first !== undefined && first !== null && (prev === null || prev === undefined || days[prev].month !== days[first].month) ? days[first].month : "";
  });
  const hd = hover !== null ? days[hover] : null;
  return (
    <div>
      <div className="scroll-x">
        <div className="grid w-max gap-[3px]" style={{ gridTemplateColumns: `26px repeat(${weeks.length}, 17px)` }}>
          <span />
          {monthAt.map((m, i) => (
            <span key={i} className="text-[10px] text-ink-2">{m}</span>
          ))}
          {["Sen", "", "Rab", "", "Jum", "", "Min"].map((dn, r) => (
            <div key={r} className="contents">
              <span className="text-[10px] leading-[17px] text-ink-2">{dn}</span>
              {weeks.map((w, wi) => {
                const idx = w[r];
                if (idx === null) return <span key={wi} />;
                const d = days[idx];
                return (
                  <motion.button
                    key={`${wi}${animKey}`}
                    type="button"
                    aria-label={`${d.label}: ${d.posts} post`}
                    onPointerEnter={() => setHover(idx)}
                    onFocus={() => setHover(idx)}
                    onPointerLeave={() => setHover(null)}
                    className={`h-[17px] w-[17px] rounded-[4px] ${hover === idx ? "ring-2 ring-ink" : ""}`}
                    style={{ background: d.posts ? `color-mix(in oklab, var(--seq) ${Math.round(22 + (d.views / max) * 78)}%, var(--card))` : "var(--line)" }}
                    initial={reduce ? false : { opacity: 0, scale: 0.3 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: Math.min(1, wi * 0.05 + r * 0.02), type: "spring", stiffness: 300, damping: 20 }}
                  />
                );
              })}
            </div>
          ))}
        </div>
      </div>
      <p className="mt-2 min-h-[1.3em] text-[12px] text-ink-2">
        {hd ? (hd.posts ? `${hd.label}: ${hd.posts} post, ${new Intl.NumberFormat(lokal()).format(hd.views)} views` : `${hd.label}: tidak posting`) : "Kotak abu = tidak posting. Makin pekat = views makin tinggi."}
      </p>
    </div>
  );
}
