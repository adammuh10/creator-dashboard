"use client";
import { motion, useReducedMotionConfig } from "motion/react";

/** Maskot kucing garis gamagerplis. `alive` = berkedip dan telinga bergerak. */
export function Cat({ className = "h-7 w-8", alive = false, stroke = "currentColor" }: { className?: string; alive?: boolean; stroke?: string }) {
  const reduce = useReducedMotionConfig();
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

/** Tanda Kreatorku: kepala kucing gamagerplis di dalam sudut bidik kamera, siap bikin konten. */
export function KMark({ className = "h-5 w-5", strokeWidth = 3.2 }: { className?: string; strokeWidth?: number }) {
  return (
    <svg viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden>
      <path d="M6 18V9a3 3 0 0 1 3-3h9M46 6h9a3 3 0 0 1 3 3v9M58 46v9a3 3 0 0 1-3 3h-9M18 58H9a3 3 0 0 1-3-3v-9" />
      <g transform="translate(13 15) scale(0.59)" strokeWidth={strokeWidth / 0.59}>
        <path d="M6 42C4 30 6 20 10 12L12 3L24 12C29 10.5 35 10.5 40 12L52 3L54 12C58 20 60 30 58 42" />
        <path d="M26 33c1.5 2.5 4.5 2.5 6 0c1.5 2.5 4.5 2.5 6 0" />
        <circle cx={23} cy={26} r={2.5} fill="currentColor" stroke="none" />
        <circle cx={41} cy={26} r={2.5} fill="currentColor" stroke="none" />
      </g>
    </svg>
  );
}

export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <span className="flex items-center gap-2">
      <span className="grid h-9 w-9 place-items-center rounded-xl bg-hero text-on-hero">
        <KMark className="h-7 w-7" />
      </span>
      <span className="leading-none">
        <span className="font-display block whitespace-nowrap text-[17px] font-bold">Kreatorku</span>
        {!compact && <span className="mt-0.5 block text-[11px] opacity-70">by gamagerplis</span>}
      </span>
    </span>
  );
}
