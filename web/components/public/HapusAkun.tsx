"use client";

import { Icon } from "../ui/Icon";
import { useEffect, useState } from "react";
import { Field, btnCls, inputCls } from "../ui/Modal";
import { supabase, supabaseReady } from "@/lib/supabase";
import { hapusSemuaGambar } from "@/lib/gambar";
import { SITE } from "@/lib/site";

export function HapusAkun() {
  const [email, setEmail] = useState<string | null>(null);
  const [konfirmasi, setKonfirmasi] = useState("");
  const [status, setStatus] = useState<string | null>(null);
  useEffect(() => {
    supabase()?.auth.getSession().then(({ data }) => setEmail(data.session?.user.email ?? null));
  }, []);
  return (
    <div className="rounded-2xl border border-line bg-card p-5 text-ink">
      {status ? (
        <p role="status" className="text-[15px] font-semibold">{status}</p>
      ) : email ? (
        <>
          <p className="text-[15px]">Kamu masuk sebagai <b>{email}</b>. Semua konten, data impor, kerja sama, invoice, rate card, dan data penagih akan dihapus permanen.</p>
          <Field label="Ketik HAPUS untuk konfirmasi" className="mt-3">
            <input id="hapus-konfirmasi" className={inputCls} value={konfirmasi} onChange={(e) => setKonfirmasi(e.target.value)} />
          </Field>
          <button
            className={`${btnCls} mt-3 !bg-[#212121] !text-[#faf6ed]`}
            disabled={konfirmasi !== "HAPUS"}
            onClick={async () => {
              const sb = supabase();
              if (!sb) return;
              const { data: u } = await sb.auth.getUser();
              if (u.user) await hapusSemuaGambar(u.user.id);
              const { error } = await sb.rpc("delete_my_account");
              if (error) return setStatus("Gagal menghapus. Kirim permintaan lewat email di bawah.");
              await sb.auth.signOut();
              setStatus("Akunmu sudah dihapus. Data hilang dari cadangan paling lambat 30 hari.");
            }}
          >
            <Icon name="trash" className="h-4 w-4 shrink-0" />Hapus akun permanen
          </button>
        </>
      ) : (
        <p className="text-[15px]">
          {supabaseReady ? <><a href="/masuk" className="font-semibold text-link underline">Masuk</a> dulu untuk menghapus akun langsung, atau </> : null}
          kirim email dari alamat akunmu ke <b>{SITE.privacyEmail}</b> dengan judul “Hapus akun”. Kami proses paling lambat 3 × 24 jam.
        </p>
      )}
    </div>
  );
}
