"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Icon } from "../ui/Icon";
import { supabase } from "@/lib/supabase";

/** Halaman publik (beranda, privasi, syarat, hapus akun) bisa dibuka saat sudah masuk: cek sesi di browser. */
export function useSudahMasuk() {
  const [masuk, setMasuk] = useState(false);
  useEffect(() => {
    const sb = supabase();
    if (!sb) return;
    sb.auth.getSession().then(({ data }) => setMasuk(!!data.session));
    const { data } = sb.auth.onAuthStateChange((_e, s) => setMasuk(!!s));
    return () => data.subscription.unsubscribe();
  }, []);
  return masuk;
}

/** Tombol kanan atas: "Masuk", atau "Buka dashboard" kalau sesi masih aktif. */
export function TombolAkun() {
  const masuk = useSudahMasuk();
  return (
    <Link
      href={masuk ? "/ringkasan" : "/masuk"}
      className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl bg-[var(--btn)] px-4 py-2 text-[14px] font-semibold text-[var(--on-btn)]"
    >
      <Icon name="arrow" className="h-4 w-4 shrink-0" />
      {masuk ? "Buka dashboard" : "Masuk"}
    </Link>
  );
}
