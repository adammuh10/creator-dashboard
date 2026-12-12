"use client";
import { motion, useReducedMotion } from "motion/react";

/** Maskot kucing garis gamagerplis. `alive` = berkedip dan telinga bergerak. */
export function Cat({ className = "h-7 w-8", alive = false, stroke = "currentColor" }: { className?: string; alive?: boolean; stroke?: string }) {
  const reduce = useReducedMotion();
  const live = alive && !reduce;
  return (
    <svg viewBox="0 0 64 44" fill="none" stroke={stroke} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden>
      <motion.path
        d="M6 42C4 30 6 20 10 12L12 3L24 12C29 10.5 35 10.5 40 12L52 3L54 12C58 20 60 30 58 42"
        style={{ originX: "32px", originY: "42px" }}
        animate={live ? { rotate: [0, -3, 2, 0] } : undefined}
        transition={live ? { duration: 0.9, repeat: Infinity, repeatDelay: 3.6, ease: "easeInOut" } : undefined}
      />
      {/* kedip: mata menipis di tempat (skala tinggi mengecil), bukan bergeser */}
      {[23, 41].map((cx) => (
        <motion.ellipse
          key={cx}
          cx={cx}
          cy={26}
          rx={2.4}
          ry={2.4}
          fill={stroke}
          stroke="none"
          style={{ transformBox: "fill-box", transformOrigin: "center" }}
          animate={live ? { scaleY: [1, 1, 0.15, 1, 1] } : undefined}
          transition={live ? { duration: 3.6, times: [0, 0.9, 0.93, 0.96, 1], repeat: Infinity } : undefined}
        />
      ))}
      <path d="M26 33c1.5 2.5 4.5 2.5 6 0c1.5 2.5 4.5 2.5 6 0" />
    </svg>
  );
}

/** Tanda Kreatorku: kucing mager yang rebahan (diputar) membentuk huruf K.
 *  Garis lurus = batang K (konsisten berkarya), dua telinga = kaki K, mata setengah merem = gamager. */
export function KMark({ className = "h-5 w-5", strokeWidth = 4 }: { className?: string; strokeWidth?: number }) {
  return (
    <svg viewBox="0 0 56 56" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden>
      <path d="M10 4V52" />
      <path d="M10 19C16 15 22 15 26 17L45 5L33 24C34.5 26.5 34.5 29.5 33 32L45 51L26 39C22 41 16 41 10 37" />
      <path d="M19 24.5h5M19 31.5h5" />
    </svg>
  );
}

export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <span className="flex items-center gap-2">
      <span className="grid h-9 w-9 place-items-center rounded-xl bg-hero text-on-hero">
        <KMark className="h-7 w-7" strokeWidth={3.6} />
      </span>
      <span className="leading-none">
        <span className="font-display block whitespace-nowrap text-[17px] font-bold">Kreatorku</span>
        {!compact && <span className="mt-0.5 block text-[11px] opacity-70">by gamagerplis</span>}
      </span>
    </span>
  );
}
