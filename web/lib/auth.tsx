"use client";

import type { Session } from "@supabase/supabase-js";
import { createContext, useContext, useEffect, useState } from "react";
import { supabase, supabaseReady } from "./supabase";
import { lupakanPerangkatIni } from "./perangkat";
import { hapusSemuaGambar } from "./gambar";

/** Akun demo = akun Supabase biasa (masuk dengan email dan kata sandi) yang ditandai
 *  `user_metadata.demo = true` saat dibuat. Isinya selalu data contoh, dan tidak ada
 *  pintu masuk publik, jadi fitur tidak bisa dilihat tanpa kata sandinya. */
const akunDemo = (s: Session | null) => s?.user.user_metadata?.demo === true;

/** Kembalikan akun demo ke data contoh awal: hapus isian tersimpan (server dan browser). */
export async function resetDemo(session: Session | null) {
  const uid = session?.user.id;
  if (!uid) return;
  await supabase()?.from("user_state").delete().eq("user_id", uid);
  await hapusSemuaGambar(uid);
  try {
    Object.keys(localStorage)
      .filter((k) => k.startsWith(`cd-u-${uid}-`))
      .forEach((k) => localStorage.removeItem(k));
  } catch {}
}

interface Auth {
  ready: boolean; // sudah selesai cek sesi
  session: Session | null;
  demo: boolean; // data contoh (akun demo, atau Supabase belum diisi saat pengembangan)
  signOut: () => Promise<void>;
}
const Ctx = createContext<Auth>({ ready: true, session: null, demo: true, signOut: async () => {} });

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [st, setSt] = useState<{ ready: boolean; session: Session | null }>({ ready: !supabaseReady, session: null });
  useEffect(() => {
    const sb = supabase();
    if (!sb) return;
    sb.auth
      .getSession()
      .then(({ data }) => setSt({ session: data.session, ready: true }))
      .catch(() => setSt({ session: null, ready: true })); // sesi rusak: anggap belum login, arahkan ke /masuk
    const { data } = sb.auth.onAuthStateChange((_e, s) => setSt((x) => ({ ...x, session: s })));
    return () => data.subscription.unsubscribe();
  }, []);
  const signOut = async () => {
    if (st.session) await lupakanPerangkatIni(st.session.user.id).catch(() => {});
    await supabase()?.auth.signOut({ scope: "local" }); // hanya perangkat ini
    // muat ulang penuh supaya tidak ada isian akun ini yang tertinggal di memori
    window.location.href = "/masuk";
  };
  const demo = !supabaseReady || akunDemo(st.session);
  return <Ctx.Provider value={{ ready: st.ready, session: st.session, demo, signOut }}>{children}</Ctx.Provider>;
}

export const useAuth = () => useContext(Ctx);
