"use client";

import type { Session } from "@supabase/supabase-js";
import { createContext, useContext, useEffect, useState } from "react";
import { supabase, supabaseReady } from "./supabase";

/** Akun demo: penanda di browser. Datanya data contoh dan disimpan terpisah dari akun asli. */
const DEMO_KEY = "cd-demo";
function bacaDemo() {
  try {
    return localStorage.getItem(DEMO_KEY) === "1";
  } catch {
    return false;
  }
}
export function masukDemo() {
  try {
    localStorage.setItem(DEMO_KEY, "1");
  } catch {}
}
/** Kosongkan isian yang dibuat selama demo (tugas, invoice, ide, dst.) supaya kembali ke data contoh. */
export function resetDemo() {
  try {
    Object.keys(localStorage)
      .filter((k) => k.startsWith("cd-") && !k.startsWith("cd-u-") && k !== DEMO_KEY && k !== "cd-palette")
      .forEach((k) => localStorage.removeItem(k));
  } catch {}
}

interface Auth {
  ready: boolean; // sudah selesai cek sesi
  /** sesi yang dipakai menyimpan data; kosong selama akun demo */
  session: Session | null;
  demo: boolean; // data contoh (akun demo atau Supabase belum diisi)
  /** ada akun asli yang sedang login di balik akun demo */
  akunAsli: boolean;
  signOut: () => Promise<void>;
  keluarDemo: () => void;
}
const Ctx = createContext<Auth>({ ready: true, session: null, demo: true, akunAsli: false, signOut: async () => {}, keluarDemo: () => {} });

export function AuthProvider({ children }: { children: React.ReactNode }) {
  // satu objek state, dan penanda demo dibaca ulang di setiap pembaruan: React bisa menerapkan
  // pembaruan dengan prioritas berbeda tidak berurutan, jadi "ready" tanpa "flag" sempat terjadi
  // dan Gate mengarahkan ke /masuk.
  const [st, setSt] = useState<{ ready: boolean; flag: boolean; session: Session | null }>({ ready: !supabaseReady, flag: false, session: null });
  const { ready, flag, session } = st;
  useEffect(() => {
    const sb = supabase();
    const f = bacaDemo();
    setSt((x) => ({ ...x, flag: f, ready: x.ready || f || !sb }));
    if (!sb) return;
    sb.auth.getSession().then(({ data }) => setSt((x) => ({ ...x, flag: bacaDemo(), session: data.session, ready: true })));
    const { data } = sb.auth.onAuthStateChange((_e, s) => setSt((x) => ({ ...x, flag: bacaDemo(), session: s })));
    return () => data.subscription.unsubscribe();
  }, []);
  const signOut = async () => {
    await supabase()?.auth.signOut();
    setSt((x) => ({ ...x, session: null }));
  };
  // muat ulang penuh supaya tidak ada isian demo yang terbawa ke akun asli (atau sebaliknya)
  const keluarDemo = () => {
    try {
      localStorage.removeItem(DEMO_KEY);
    } catch {}
    window.location.href = session ? "/ringkasan" : "/masuk";
  };
  const demo = !supabaseReady || flag;
  return (
    <Ctx.Provider value={{ ready, session: flag ? null : session, demo, akunAsli: flag && !!session, signOut, keluarDemo }}>
      {children}
    </Ctx.Provider>
  );
}

export const useAuth = () => useContext(Ctx);
