"use client";
import { useEffect } from "react";

/** Halaman publik selalu terang; mode gelap hanya untuk dashboard. */
export function ModeTerang() {
  useEffect(() => document.documentElement.removeAttribute("data-mode"), []);
  return null;
}
