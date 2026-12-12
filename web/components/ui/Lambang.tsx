"use client";
// Lambang halaman: ilustrasi kecil bergerak di samping judul, gaya stiker yang sama dengan Ilustrasi.tsx.
import { motion, useReducedMotionConfig, type Transition } from "motion/react";

const B = "var(--il-b)";
const C = "var(--il-c)";
const P = "var(--il-paper)";
const SW = 2.2;
const bawah = { transformBox: "fill-box", transformOrigin: "50% 100%" } as const;
const tengah = { transformBox: "fill-box", transformOrigin: "50% 50%" } as const;

export type JenisLambang = "ringkasan" | "saran" | "postingan" | "audiens" | "tugas" | "ide" | "cuan" | "laporan" | "impor" | "akun";

const bintang = (x: number, y: number, r: number) => `M${x} ${y - r}Q${x} ${y} ${x + r} ${y}Q${x} ${y} ${x} ${y + r}Q${x} ${y} ${x - r} ${y}Q${x} ${y} ${x} ${y - r}Z`;

function Isi({ j, ulang }: { j: JenisLambang; ulang: (t: Transition) => Transition }) {
  switch (j) {
    case "ringkasan":
      return (
        <>
          <path d="M8 38H40" stroke={C} strokeWidth={SW} strokeLinecap="round" />
          {[
            [10, 14],
            [20, 22],
            [30, 30],
          ].map(([x, h], i) => (
            <motion.rect key={x} x={x} y={37 - h} width={8} height={h} rx={2} fill={i === 2 ? B : P} stroke={C} strokeWidth={SW} style={bawah} initial={{ scaleY: 0 }} animate={{ scaleY: 1 }} transition={{ type: "spring", stiffness: 180, damping: 14, delay: 0.15 + i * 0.12 }} />
          ))}
          <motion.path d={bintang(39, 10, 5)} fill={B} stroke={C} strokeWidth={1.6} strokeLinejoin="round" style={tengah} animate={{ scale: [1, 1.3, 1], rotate: [0, 45, 0] }} transition={ulang({ duration: 2.6 })} />
        </>
      );
    case "saran":
      return (
        <>
          <motion.path d={bintang(22, 26, 13)} fill={P} stroke={C} strokeWidth={SW} strokeLinejoin="round" style={tengah} animate={{ rotate: [0, 90] }} transition={ulang({ duration: 6, ease: "linear" })} />
          <motion.path d={bintang(37, 11, 6)} fill={B} stroke={C} strokeWidth={1.8} strokeLinejoin="round" style={tengah} animate={{ scale: [0.7, 1.2, 0.7] }} transition={ulang({ duration: 1.8 })} />
          <motion.circle cx={38} cy={36} r={2.5} fill={B} stroke={C} strokeWidth={1.4} animate={{ opacity: [0.3, 1, 0.3] }} transition={ulang({ duration: 1.4, delay: 0.5 })} />
        </>
      );
    case "postingan":
      return (
        <>
          <rect x={9} y={11} width={22} height={27} rx={3} fill={B} stroke={C} strokeWidth={SW} transform="rotate(-12 20 24)" />
          <motion.g style={{ transformBox: "view-box", transformOrigin: "24px 40px" }} animate={{ rotate: [6, -2, 6] }} transition={ulang({ duration: 3 })}>
            <rect x={17} y={9} width={22} height={29} rx={3} fill={P} stroke={C} strokeWidth={SW} />
            <circle cx={33} cy={15} r={2.6} fill={B} stroke={C} strokeWidth={1.4} />
            <path d="M19 33l6-8 4 5 3-3 5 6" fill="none" stroke={C} strokeWidth={1.8} strokeLinejoin="round" strokeLinecap="round" />
          </motion.g>
        </>
      );
    case "audiens":
      return (
        <>
          {[
            { x: 16, f: B, d: 0 },
            { x: 31, f: P, d: 0.4 },
          ].map((o) => (
            <motion.g key={o.x} animate={{ y: [0, -2.5, 0] }} transition={ulang({ duration: 1.6, delay: o.d })}>
              <circle cx={o.x} cy={17} r={6} fill={o.f} stroke={C} strokeWidth={SW} />
              <path d={`M${o.x - 9} 40c0-7 4-12 9-12s9 5 9 12z`} fill={o.f} stroke={C} strokeWidth={SW} strokeLinejoin="round" />
            </motion.g>
          ))}
        </>
      );
    case "tugas":
      return (
        <>
          <rect x={11} y={9} width={26} height={32} rx={3} fill={P} stroke={C} strokeWidth={SW} />
          <rect x={18} y={6} width={12} height={6} rx={2} fill={B} stroke={C} strokeWidth={1.8} />
          {[18, 25, 32].map((y, i) => (
            <g key={y}>
              <motion.path d={`M15 ${y}l2 2 3-4`} fill="none" stroke={C} strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round" initial={{ pathLength: 0 }} animate={{ pathLength: [0, 1, 1, 0] }} transition={ulang({ duration: 3.2, times: [0, 0.2, 0.85, 1], delay: i * 0.35 })} />
              <path d={`M23 ${y}h10`} stroke={C} strokeOpacity={0.55} strokeWidth={1.8} strokeLinecap="round" />
            </g>
          ))}
        </>
      );
    case "ide":
      return (
        <>
          <motion.g animate={{ opacity: [0.25, 1, 0.25] }} transition={ulang({ duration: 1.8 })}>
            {[
              [24, 3, 24, 7],
              [8, 9, 11, 12],
              [40, 9, 37, 12],
              [4, 22, 8, 22],
              [44, 22, 40, 22],
            ].map(([a, b, c, d]) => (
              <path key={`${a}${b}`} d={`M${a} ${b}L${c} ${d}`} stroke={C} strokeWidth={SW} strokeLinecap="round" />
            ))}
          </motion.g>
          <path d="M24 11a10 10 0 0 0-6 18c1 1 2 2 2 4h8c0-2 1-3 2-4a10 10 0 0 0-6-18z" fill={B} stroke={C} strokeWidth={SW} strokeLinejoin="round" />
          <rect x={19} y={34} width={10} height={6} rx={2} fill={P} stroke={C} strokeWidth={SW} />
          <path d="M21 25l3 3 3-3" fill="none" stroke={C} strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" />
        </>
      );
    case "cuan":
      return (
        <>
          {[36, 31, 26].map((y) => (
            <g key={y}>
              <rect x={10} y={y - 4} width={22} height={8} rx={4} fill={B} stroke={C} strokeWidth={SW} />
            </g>
          ))}
          <motion.g animate={{ y: [-14, 0, 0], opacity: [0, 1, 1] }} transition={ulang({ duration: 2.2, times: [0, 0.35, 1] })}>
            <circle cx={35} cy={18} r={7.5} fill={P} stroke={C} strokeWidth={SW} />
            <path d="M35 14v8M32.5 16h4a1.6 1.6 0 0 1 0 3h-3" fill="none" stroke={C} strokeWidth={1.6} strokeLinecap="round" />
          </motion.g>
        </>
      );
    case "laporan":
      return (
        <>
          <path d="M12 7h17l8 8v26H12z" fill={P} stroke={C} strokeWidth={SW} strokeLinejoin="round" />
          <path d="M29 7v8h8" fill={B} stroke={C} strokeWidth={SW} strokeLinejoin="round" />
          {[
            [16, 8],
            [21, 13],
            [26, 6],
            [31, 10],
          ].map(([x, h], i) => (
            <motion.rect key={x} x={x} y={36 - h} width={3.5} height={h} rx={1} fill={C} style={bawah} animate={{ scaleY: [1, 0.55, 1] }} transition={ulang({ duration: 2, delay: i * 0.2 })} />
          ))}
          <path d="M16 18h9" stroke={C} strokeOpacity={0.55} strokeWidth={1.8} strokeLinecap="round" />
        </>
      );
    case "impor":
      return (
        <>
          <path d="M8 28v8a3 3 0 0 0 3 3h26a3 3 0 0 0 3-3v-8" fill={P} stroke={C} strokeWidth={SW} strokeLinejoin="round" />
          <motion.g animate={{ y: [2, -4, 2] }} transition={ulang({ duration: 1.5 })}>
            <path d="M24 30V10M16 17l8-8 8 8" fill="none" stroke={C} strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" />
          </motion.g>
          <circle cx={36} cy={33} r={2} fill={B} stroke={C} strokeWidth={1.2} />
        </>
      );
    case "akun":
      return (
        <>
          <rect x={6} y={11} width={36} height={26} rx={4} fill={P} stroke={C} strokeWidth={SW} />
          <motion.g animate={{ rotate: [0, -8, 0] }} style={{ transformBox: "view-box", transformOrigin: "17px 30px" }} transition={ulang({ duration: 2.4 })}>
            <circle cx={17} cy={21} r={4.5} fill={B} stroke={C} strokeWidth={1.8} />
            <path d="M10 32c0-4 3-6 7-6s7 2 7 6z" fill={B} stroke={C} strokeWidth={1.8} strokeLinejoin="round" />
          </motion.g>
          <path d="M28 20h9M28 26h6" stroke={C} strokeWidth={1.9} strokeLinecap="round" />
        </>
      );
  }
}

export function Lambang({ j, className = "" }: { j: JenisLambang; className?: string }) {
  const reduce = useReducedMotionConfig();
  const ulang = (t: Transition): Transition => (reduce ? { duration: 0 } : { repeat: Infinity, repeatDelay: 0.6, ease: "easeInOut", ...t });
  return (
    <motion.span
      aria-hidden
      initial={reduce ? false : { scale: 0.6, rotate: -12, opacity: 0 }}
      animate={{ scale: 1, rotate: -4, opacity: 1 }}
      whileHover={{ rotate: 4, scale: 1.06 }}
      transition={{ type: "spring", stiffness: 260, damping: 16 }}
      className={`lambang grid shrink-0 place-items-center rounded-2xl border-2 border-[var(--il-c)] bg-[var(--lb-bg,var(--il-a))] shadow-[3px_3px_0_var(--il-c)] ${className}`}
    >
      <svg viewBox="0 0 48 48" className="ilus h-[78%] w-[78%] overflow-visible">
        <Isi j={j} ulang={ulang} />
      </svg>
    </motion.span>
  );
}

/** Garis bergelombang di bawah judul halaman. */
export function Coretan({ className = "" }: { className?: string }) {
  const reduce = useReducedMotionConfig();
  return (
    <svg viewBox="0 0 120 10" className={`coretan ${className}`} aria-hidden preserveAspectRatio="none">
      <motion.path
        d="M2 6 C 12 1, 20 1, 30 5 S 48 9, 58 5 S 76 1, 86 5 S 104 9, 118 4"
        fill="none"
        stroke="var(--il-a)"
        strokeWidth={3}
        strokeLinecap="round"
        initial={reduce ? false : { pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 0.9, delay: 0.2, ease: "easeOut" }}
      />
    </svg>
  );
}
