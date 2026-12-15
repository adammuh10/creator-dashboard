"use client";

import { Icon } from "../ui/Icon";
import { useEffect, useState } from "react";
import { Field, btnCls, inputCls } from "../ui/Modal";
import { supabase, supabaseReady } from "@/lib/supabase";
import { hapusSemuaGambar } from "@/lib/gambar";
import { SITE } from "@/lib/site";

const TEKS = {
  id: {
    sebagai: "Kamu masuk sebagai", hapus: "Semua konten, data impor, kerja sama, invoice, rate card, dan data penagih akan dihapus permanen.",
    kata: "HAPUS", ketik: "Ketik HAPUS untuk konfirmasi", tombol: "Hapus akun permanen",
    gagal: "Gagal menghapus. Kirim permintaan lewat email di bawah.", selesai: "Akunmu sudah dihapus. Data hilang dari cadangan paling lambat 30 hari.",
    masuk: "Masuk", dulu: " dulu untuk menghapus akun langsung, atau ", email: "kirim email dari alamat akunmu ke", judul: "dengan judul “Hapus akun”. Kami proses paling lambat 3 × 24 jam.",
  },
  en: {
    sebagai: "You are signed in as", hapus: "All content, imported data, brand deals, invoices, rate cards, and billing details will be permanently deleted.",
    kata: "DELETE", ketik: "Type DELETE to confirm", tombol: "Delete account permanently",
    gagal: "Deletion failed. Please send a request by email instead (see below).", selesai: "Your account has been deleted. Data is removed from backups within 30 days.",
    masuk: "Sign in", dulu: " first to delete your account right away, or ", email: "send an email from your account address to", judul: "with the subject “Delete account”. We process requests within 3 × 24 hours.",
  },
};

export function HapusAkun({ en }: { en?: boolean }) {
  const t = TEKS[en ? "en" : "id"];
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
          <p className="text-[15px]">{t.sebagai} <b>{email}</b>. {t.hapus}</p>
          <Field label={t.ketik} className="mt-3">
            <input id="hapus-konfirmasi" className={inputCls} value={konfirmasi} onChange={(e) => setKonfirmasi(e.target.value)} />
          </Field>
          <button
            className={`${btnCls} mt-3 !bg-[#212121] !text-[#faf6ed]`}
            disabled={konfirmasi.trim().toUpperCase() !== t.kata}
            onClick={async () => {
              const sb = supabase();
              if (!sb) return;
              const { data: u } = await sb.auth.getUser();
              if (u.user) await hapusSemuaGambar(u.user.id);
              const { error } = await sb.rpc("delete_my_account");
              if (error) return setStatus(t.gagal);
              await sb.auth.signOut();
              setStatus(t.selesai);
            }}
          >
            <Icon name="trash" className="h-4 w-4 shrink-0" />{t.tombol}
          </button>
        </>
      ) : (
        <p className="text-[15px]">
          {supabaseReady ? <><a href="/masuk" className="font-semibold text-link underline">{t.masuk}</a>{t.dulu}</> : null}
          {t.email} <b>{SITE.privacyEmail}</b> {t.judul}
        </p>
      )}
    </div>
  );
}
