"use client";
import { motion, useReducedMotionConfig } from "motion/react";
import { Fragment, useLayoutEffect, useRef, useState, type ReactNode } from "react";

/**
 * Kartu dengan "reveal": isi (dan semua animasi grafiknya) dipasang ulang
 * saat kartu masuk layar, jadi grafik bergerak tepat ketika dilihat.
 */
export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLElement>(null);
  const reduce = useReducedMotionConfig();
  const [seen, setSeen] = useState(false);
  // isi dipasang ulang saat terlihat, KECUALI pengguna sudah menyentuh/mengetik di kartu ini (isiannya jangan hilang)
  const disentuh = useRef(false);
  const [kunci, setKunci] = useState("out");
  const tandai = () => { disentuh.current = true; };
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || seen) return;
    const r = el.getBoundingClientRect();
    if (r.top < window.innerHeight && r.bottom > 0) {
      setSeen(true);
      setKunci("in");
      return;
    }
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setSeen(true);
          if (!disentuh.current) setKunci("in");
          io.disconnect();
        }
      },
      { rootMargin: "0px 0px -12% 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [seen]);
  return (
    <motion.section
      ref={ref}
      onPointerDownCapture={tandai}
      onFocusCapture={tandai}
      initial={reduce ? false : { opacity: 0, y: 18 }}
      animate={seen ? { opacity: 1, y: 0 } : undefined}
      transition={{ type: "spring", stiffness: 260, damping: 26 }}
      className={`kartu rounded-2xl border border-line bg-card p-4 text-ink sm:p-5 ${className}`}
    >
      <Fragment key={kunci}>{children}</Fragment>
    </motion.section>
  );
}

export function CardHead({ title, sub, right }: { title: ReactNode; sub?: ReactNode; right?: ReactNode }) {
  return (
    <div className="mb-3 flex flex-wrap items-start justify-between gap-x-3 gap-y-2">
      <div className="min-w-0">
        <h2 className="text-[15px] font-semibold leading-tight">{title}</h2>
        {sub && <p className="mt-0.5 text-[12.5px] text-ink-2">{sub}</p>}
      </div>
      {right}
    </div>
  );
}
