"use client";
// Ilustrasi per konteks, gaya stiker: garis tebal + bayangan offset (.il-sh).
// Gaya Minimalis dan Kaca menggambar ulang lewat CSS (globals.css, bagian .ilus).
// Warna dari token tema (--il-a utama, --il-b pendamping, --il-c garis, --il-paper kertas).
import { motion } from "motion/react";

const A = "var(--il-a)";
const B = "var(--il-b)";
const C = "var(--il-c)";
const P = "var(--il-paper)";
const SW = 2.5;

/** Kotak bergaya stiker: bayangan pekat di belakang, isi + garis di depan. */
function Box({ x, y, w, h, r = 6, fill, sh = 3 }: { x: number; y: number; w: number; h: number; r?: number; fill: string; sh?: number }) {
  return (
    <>
      <rect className="il-sh" x={x + sh} y={y + sh} width={w} height={h} rx={r} fill={C} />
      <rect x={x} y={y} width={w} height={h} rx={r} fill={fill} stroke={C} strokeWidth={SW} />
    </>
  );
}

type Props = { className?: string };

/** Impor: lembar spreadsheet + HP masuk ke baki. drag = berkas turun, busy = garis pindai bergerak. */
export function IlUnggah({ className, drag, busy }: Props & { drag?: boolean; busy?: boolean }) {
  return (
    <svg viewBox="0 0 160 120" className={`ilus ${className ?? ""}`} aria-hidden>
      {/* baki */}
      <motion.g animate={{ scaleX: drag ? 1.06 : 1 }} style={{ originX: "80px", originY: "100px" }}>
        <path d="M22 78 h116 l-8 30 a6 6 0 0 1 -6 4 H36 a6 6 0 0 1 -6 -4 z" transform="translate(3 3)" fill={C} className="il-sh" />
        <path d="M22 78 h116 l-8 30 a6 6 0 0 1 -6 4 H36 a6 6 0 0 1 -6 -4 z" fill={A} stroke={C} strokeWidth={SW} strokeLinejoin="round" />
        <path d="M52 92 h56" stroke={B} strokeWidth={SW} strokeLinecap="round" />
      </motion.g>
      {/* spreadsheet */}
      <motion.g
        animate={drag ? { y: 14, rotate: -4 } : busy ? { y: [0, -3, 0] } : { y: [0, -2, 0] }}
        transition={drag ? { type: "spring", stiffness: 260, damping: 18 } : { duration: 2.4, repeat: Infinity, ease: "easeInOut" }}
        style={{ originX: "56px", originY: "50px" }}
      >
        <g transform="rotate(-9 56 48)">
          <Box x={32} y={16} w={48} h={60} r={5} fill={P} />
          <rect x={32} y={16} width={48} height={12} rx={5} fill={A} stroke={C} strokeWidth={SW} />
          {[38, 48, 58, 68].map((yy) => (
            <path key={yy} d={`M36 ${yy} h40`} stroke={C} strokeOpacity={0.35} strokeWidth={1.5} />
          ))}
          <path d="M52 30 v42" stroke={C} strokeOpacity={0.35} strokeWidth={1.5} />
          <rect x={38} y={40} width={10} height={5} rx={1.5} fill={B} stroke={C} strokeWidth={1.2} />
          <rect x={56} y={60} width={16} height={5} rx={1.5} fill={B} stroke={C} strokeWidth={1.2} />
          {busy && (
            <motion.rect x={33} width={46} height={3} fill={A} opacity={0.8} animate={{ y: [30, 72, 30] }} transition={{ duration: 1.4, repeat: Infinity, ease: "easeInOut" }} />
          )}
        </g>
      </motion.g>
      {/* HP dengan grafik */}
      <motion.g
        animate={drag ? { y: 12, rotate: 5 } : { y: [0, -3, 0] }}
        transition={drag ? { type: "spring", stiffness: 240, damping: 16 } : { duration: 2.8, repeat: Infinity, ease: "easeInOut", delay: 0.4 }}
        style={{ originX: "106px", originY: "46px" }}
      >
        <g transform="rotate(8 106 46)">
          <Box x={88} y={10} w={36} h={66} r={7} fill={C} />
          <rect x={92} y={16} width={28} height={52} rx={3} fill={P} />
          <rect x={96} y={46} width={5} height={16} rx={1} fill={A} />
          <rect x={103} y={36} width={5} height={26} rx={1} fill={B} stroke={C} strokeWidth={1} />
          <rect x={110} y={28} width={5} height={34} rx={1} fill={A} />
          <circle cx={106} cy={21} r={1.6} fill={C} />
        </g>
      </motion.g>
      {/* panah */}
      <motion.g animate={{ y: drag ? 6 : [0, 3, 0] }} transition={drag ? { duration: 0.2 } : { duration: 1.2, repeat: Infinity, ease: "easeInOut" }}>
        <circle className="il-sh" cx={83} cy={71} r={12} fill={C} />
        <circle cx={80} cy={68} r={12} fill={B} stroke={C} strokeWidth={SW} />
        <path d="M80 61 v13 M74 69 l6 6 l6 -6" fill="none" stroke={C} strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" />
      </motion.g>
    </svg>
  );
}

/** Data kosong: jendela dashboard dengan batang putus-putus, dicolok kabel dari HP. */
export function IlSambung({ className }: Props) {
  return (
    <svg viewBox="0 0 180 120" className={`ilus ${className ?? ""}`} aria-hidden>
      <Box x={10} y={14} w={104} h={80} r={8} fill={P} />
      <path d="M10 30 h104" stroke={C} strokeWidth={SW} />
      {[20, 28, 36].map((x, i) => (
        <circle key={x} cx={x} cy={22} r={2.6} fill={i === 0 ? A : i === 1 ? B : P} stroke={C} strokeWidth={1.2} />
      ))}
      {[
        [24, 58, 26],
        [42, 46, 38],
        [60, 64, 20],
        [78, 40, 44],
      ].map(([x, y, h], i) => (
        <motion.rect
          key={x}
          x={x}
          y={y}
          width={12}
          height={h}
          rx={3}
          fill="none"
          stroke={C}
          strokeOpacity={0.45}
          strokeWidth={1.8}
          strokeDasharray="4 3"
          animate={{ strokeDashoffset: [0, -14] }}
          transition={{ duration: 1.6, repeat: Infinity, ease: "linear", delay: i * 0.15 }}
        />
      ))}
      {/* kabel */}
      <path d="M114 70 C 130 70, 128 98, 146 96" fill="none" stroke={C} strokeWidth={3} strokeLinecap="round" />
      <rect x={106} y={63} width={12} height={14} rx={3} fill={A} stroke={C} strokeWidth={SW} />
      {/* HP */}
      <motion.g animate={{ rotate: [0, -4, 0] }} transition={{ duration: 2.6, repeat: Infinity, ease: "easeInOut" }} style={{ originX: "152px", originY: "70px" }}>
        <Box x={136} y={38} w={32} h={58} r={7} fill={A} />
        <rect x={140} y={44} width={24} height={40} rx={3} fill={P} />
        <path d="M148 56 l8 6 l-8 6 z" fill={B} stroke={C} strokeWidth={1.4} strokeLinejoin="round" />
      </motion.g>
      {/* percik */}
      <motion.g animate={{ opacity: [0.2, 1, 0.2], scale: [0.9, 1.1, 0.9] }} transition={{ duration: 1.4, repeat: Infinity }} style={{ originX: "126px", originY: "56px" }}>
        <path d="M124 50 l2 -7 M131 54 l6 -4 M120 52 l-3 -6" stroke={C} strokeWidth={2.2} strokeLinecap="round" />
      </motion.g>
    </svg>
  );
}

/** Tren naik dengan bendera di puncak. Garis memakai warna teks (currentColor) agar cocok di kartu hero. */
export function IlTren({ className }: Props) {
  return (
    <svg viewBox="0 0 120 96" className={`ilus ${className ?? ""}`} aria-hidden>
      <path d="M8 86 H112" stroke="currentColor" strokeOpacity={0.4} strokeWidth={2} strokeLinecap="round" />
      {[22, 40, 58, 76, 94].map((x, i) => (
        <rect key={x} x={x - 6} y={86 - (14 + i * 11)} width={12} height={14 + i * 11} rx={3} fill="currentColor" opacity={0.16 + i * 0.05} />
      ))}
      <motion.path
        d="M10 72 L30 62 L48 66 L68 44 L88 38 L100 20"
        fill="none"
        stroke="var(--il-hero)"
        strokeWidth={4}
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 1.2, ease: "easeOut" }}
      />
      <path d="M100 20 V4" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" />
      <motion.path d="M100 5 h14 l-4 5 l4 5 h-14 z" fill="var(--il-hero)" stroke="currentColor" strokeWidth={2} strokeLinejoin="round" animate={{ skewY: [0, -6, 0] }} transition={{ duration: 1.8, repeat: Infinity }} style={{ originX: "100px" }} />
      <circle cx={100} cy={20} r={5} fill="var(--il-hero)" stroke="currentColor" strokeWidth={2.5} />
    </svg>
  );
}

/** Rate card: label harga dengan tumpukan koin. */
export function IlHarga({ className }: Props) {
  return (
    <svg viewBox="0 0 120 96" className={`ilus ${className ?? ""}`} aria-hidden>
      {[0, 1, 2].map((i) => (
        <g key={i}>
          <ellipse className="il-sh" cx={34} cy={78 - i * 10} rx={20} ry={7} fill={C} />
          <ellipse cx={32} cy={76 - i * 10} rx={20} ry={7} fill={B} stroke={C} strokeWidth={SW} />
        </g>
      ))}
      <motion.g animate={{ rotate: [-4, 4, -4] }} transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }} style={{ originX: "92px", originY: "10px" }}>
        <path d="M92 6 V22" stroke={C} strokeWidth={2} />
        <path d="M70 26 h44 a4 4 0 0 1 4 4 v40 a4 4 0 0 1 -4 4 h-44 l-12 -24 z" transform="translate(3 3)" fill={C} className="il-sh" />
        <path d="M70 26 h44 a4 4 0 0 1 4 4 v40 a4 4 0 0 1 -4 4 h-44 l-12 -24 z" fill={A} stroke={C} strokeWidth={SW} strokeLinejoin="round" />
        <circle cx={72} cy={50} r={4} fill={P} stroke={C} strokeWidth={2} />
        <text x={96} y={56} textAnchor="middle" fontSize={17} fontWeight={800} fill={P} fontFamily="var(--font-sans)">Rp</text>
      </motion.g>
    </svg>
  );
}

/** Laporan: dokumen dengan donat, baris, dan stempel centang. */
export function IlLaporan({ className }: Props) {
  return (
    <svg viewBox="0 0 120 110" className={`ilus ${className ?? ""}`} aria-hidden>
      <g transform="rotate(-4 56 56)">
        <Box x={22} y={8} w={70} h={92} r={6} fill={P} />
        <rect x={22} y={8} width={70} height={18} rx={6} fill={A} stroke={C} strokeWidth={SW} />
        <circle cx={42} cy={48} r={11} fill="none" stroke={C} strokeOpacity={0.2} strokeWidth={6} />
        <circle cx={42} cy={48} r={11} fill="none" stroke={A} strokeWidth={6} strokeDasharray="45 100" transform="rotate(-90 42 48)" />
        {[40, 48, 56].map((y, i) => (
          <path key={y} d={`M60 ${y} h${22 - i * 5}`} stroke={C} strokeOpacity={0.5} strokeWidth={2.5} strokeLinecap="round" />
        ))}
        {[72, 80, 88].map((y, i) => (
          <path key={y} d={`M32 ${y} h${48 - i * 12}`} stroke={C} strokeOpacity={0.3} strokeWidth={2.5} strokeLinecap="round" />
        ))}
      </g>
      <motion.g initial={{ scale: 0, rotate: -30 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 260, damping: 14, delay: 0.3 }} style={{ originX: "94px", originY: "82px" }}>
        <circle className="il-sh" cx={97} cy={85} r={15} fill={C} />
        <circle cx={94} cy={82} r={15} fill={B} stroke={C} strokeWidth={SW} />
        <path d="M87 82 l5 5 l9 -10" fill="none" stroke={C} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
      </motion.g>
    </svg>
  );
}

/** Akun dihapus: kardus tertutup dengan selotip. */
export function IlKardus({ className }: Props) {
  return (
    <svg viewBox="0 0 120 100" className={`ilus ${className ?? ""}`} aria-hidden>
      <path d="M16 40 L60 26 L104 40 L104 82 L60 96 L16 82 Z" transform="translate(3 3)" fill={C} className="il-sh" />
      <path d="M16 40 L60 26 L104 40 L104 82 L60 96 L16 82 Z" fill={A} stroke={C} strokeWidth={SW} strokeLinejoin="round" />
      <path d="M16 40 L60 54 L104 40 M60 54 V96" fill="none" stroke={C} strokeWidth={SW} strokeLinejoin="round" />
      <path d="M38 33 L82 47" stroke={B} strokeWidth={8} />
      <path d="M38 33 L82 47" stroke={C} strokeWidth={1.2} strokeDasharray="3 3" />
    </svg>
  );
}
