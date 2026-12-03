"use client";

import type { Session } from "@supabase/supabase-js";
import { createContext, useContext, useEffect, useState } from "react";
import { supabase, supabaseReady } from "./supabase";

interface Auth {
  ready: boolean; // sudah selesai cek sesi
  session: Session | null;
  demo: boolean; // tanpa Supabase
  signOut: () => Promise<void>;
}
const Ctx = createContext<Auth>({ ready: true, session: null, demo: true, signOut: async () => {} });

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(!supabaseReady);
  useEffect(() => {
    const sb = supabase();
    if (!sb) return;
    sb.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setReady(true);
    });
    const { data } = sb.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, []);
  const signOut = async () => {
    await supabase()?.auth.signOut();
    setSession(null);
  };
  return <Ctx.Provider value={{ ready, session, demo: !supabaseReady, signOut }}>{children}</Ctx.Provider>;
}

export const useAuth = () => useContext(Ctx);
