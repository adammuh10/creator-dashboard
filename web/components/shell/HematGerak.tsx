"use client";
import { MotionConfig } from "motion/react";
import { useEffect, useState, type ReactNode } from "react";

/**
 * Di HP (layar sentuh), animasi gerak (geser, putar, membesar, loop terus-menerus) dimatikan dan diganti
 * muncul pelan saja, supaya tidak patah-patah di HP Android kelas menengah. Atribut data-hemat dipasang
 * sejak awal oleh skrip di <head>.
 */
export function HematGerak({ children }: { children: ReactNode }) {
  const [hemat, setHemat] = useState(false);
  useEffect(() => setHemat(document.documentElement.hasAttribute("data-hemat")), []);
  return <MotionConfig reducedMotion={hemat ? "always" : "user"}>{children}</MotionConfig>;
}
