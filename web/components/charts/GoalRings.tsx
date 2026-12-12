"use client";
import { motion, useReducedMotionConfig } from "motion/react";
import { pct } from "@/lib/format";

/** Cincin target konsentris; tiap cincin diberi label langsung di daftar. */
export function GoalRings({ goals, animKey = "" }: { goals: { label: string; value: number; target: number; display: string; color: string }[]; animKey?: string }) {
  const reduce = useReducedMotionConfig();
  const size = 150;
  const sw = 11;
  return (
    <div className="flex flex-wrap items-center gap-5">
      <svg width={size} height={size} className="-rotate-90 shrink-0" role="img" aria-label={goals.map((g) => `${g.label} ${pct(Math.max(0, g.value) / Math.max(1, g.target), 0)}`).join(", ")}>
        {goals.map((g, i) => {
          const r = size / 2 - sw / 2 - i * (sw + 5);
          const c = 2 * Math.PI * r;
          // minus (mis. followers berkurang) = belum ada kemajuan: cincin diam di 0, tidak berputar mundur
          const p = Math.max(0, Math.min(1, g.value / Math.max(1, g.target)));
          return (
            <g key={g.label}>
              <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--line)" strokeWidth={sw} />
              <motion.circle
                key={animKey}
                cx={size / 2}
                cy={size / 2}
                r={r}
                fill="none"
                stroke={g.color}
                strokeWidth={sw}
                strokeLinecap="round"
                strokeDasharray={c}
                initial={reduce ? false : { strokeDashoffset: c }}
                animate={{ strokeDashoffset: c * (1 - p) }}
                transition={{ duration: 1.4, ease: [0.16, 1, 0.3, 1], delay: i * 0.18 }}
              />
            </g>
          );
        })}
      </svg>
      <ul className="min-w-[150px] flex-1 space-y-2.5">
        {goals.map((g) => (
          <li key={g.label}>
            <div className="flex items-center gap-2 text-[12.5px]">
              <span className="h-2.5 w-2.5 rounded-full" style={{ background: g.color }} />
              <span className="flex-1 text-ink-2">{g.label}</span>
              <span className="tnum font-semibold">{pct(Math.max(0, g.value) / Math.max(1, g.target), 0)}</span>
            </div>
            <p className="tnum pl-[18px] text-[12px]">{g.display}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
