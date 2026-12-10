"use client";

import { IlKardus } from "../ui/Ilustrasi";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { ThemePicker } from "../shell/ThemePicker";
import { Card, CardHead } from "../ui/Card";
import { Field, PasswordInput, Pill, Toast, btnCls, btnGhost, inputCls } from "../ui/Modal";
import { Segmented } from "../ui/Segmented";
import { PageHeader } from "./PageHeader";
import { useLocal } from "@/lib/store";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/lib/auth";
import { PROFILE } from "@/lib/demo";

type Tab = "profil" | "langganan" | "privasi" | "notif";

function Toggle({ on, onChange, label, sub }: { on: boolean; onChange: (v: boolean) => void; label: string; sub: string }) {
  return (
    <button onClick={() => onChange(!on)} role="switch" aria-checked={on} className="flex w-full items-center justify-between gap-3 border-b border-line py-3 text-left last:border-0">
      <span>
        <span className="block text-[14px] font-medium">{label}</span>
        <span className="block text-[12px] text-ink-2">{sub}</span>
      </span>
      <span className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${on ? "bg-accent" : "bg-line"}`}>
        <motion.span layout transition={{ type: "spring", stiffness: 600, damping: 32 }} className={`absolute top-0.5 h-5 w-5 rounded-full bg-card shadow ${on ? "right-0.5" : "left-0.5"}`} />
      </span>
    </button>
  );
}

export function AkunView() {
  const [tab, setTab] = useState<Tab>("profil");
  const { demo, session } = useAuth();
  const [prof, setProf] = useLocal("profil", { nama: demo ? PROFILE.name : "", email: demo ? PROFILE.email : "" });
  const email = session?.user.email ?? prof.email;
  const [sandi, setSandi] = useState("");
  const [izin, setIzin] = useLocal("izin", { ai: true, promo: false, ringkasan: true });
  const [notif, setNotif] = useLocal("notif", { hari: "Senin", jam: "08.00" });
  const [batal, setBatal] = useLocal("batal", false);
  const [hapus, setHapus] = useState("");
  const [terhapus, setTerhapus] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const flash = (t: string) => { setToast(t); setTimeout(() => setToast(null), 2200); };

  if (terhapus)
    return (
      <motion.div initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} className="mx-auto mt-10 max-w-md text-center">
        <IlKardus className="mx-auto h-24 w-28" />
        <h1 className="font-display mt-4 text-[28px] font-bold">Akunmu sudah dihapus</h1>
        <p className="mt-2 text-[14px] text-on-page-2">Data hilang dari sistem sekarang, dan dari cadangan paling lambat 30 hari. Email konfirmasi dikirim ke {email}.</p>
        <button className={`${btnGhost} mt-5`} onClick={() => { setTerhapus(false); setHapus(""); }}>Kembali (mode demo)</button>
      </motion.div>
    );

  return (
    <>
      <PageHeader title="Akun" sub="Profil, langganan, privasi, dan pengingat." />
      <div className="scroll-x -mx-4 mb-4 px-4 sm:mx-0 sm:px-0">
        <Segmented<Tab> label="Bagian akun" value={tab} onChange={setTab} options={[{ value: "profil", label: "Profil & keamanan" }, { value: "langganan", label: "Langganan" }, { value: "privasi", label: "Privasi & data" }, { value: "notif", label: "Notifikasi & tampilan" }]} />
      </div>
      <AnimatePresence mode="wait">
        <motion.div key={tab} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.22 }}>
          {tab === "profil" && (
            <div className="grid gap-3 lg:grid-cols-2">
              <Card>
                <CardHead title="Profil" />
                <div className="space-y-3">
                  <Field label="Nama"><input id="akun-nama" className={inputCls} value={prof.nama} onChange={(e) => setProf({ ...prof, nama: e.target.value })} /></Field>
                  <Field label="Email"><input id="akun-email" type="email" className={inputCls} value={email} readOnly={!demo} onChange={(e) => setProf({ ...prof, email: e.target.value })} /></Field>
                  <Field label="Kata sandi baru (kosongkan kalau tidak diganti)"><PasswordInput id="akun-sandi" placeholder="Minimal 8 karakter" minLength={8} value={sandi} onChange={(e) => setSandi(e.target.value)} autoComplete="new-password" /></Field>
                  <button
                    className={btnCls}
                    onClick={async () => {
                      if (sandi) {
                        if (sandi.length < 8) return flash("Kata sandi minimal 8 karakter");
                        const sb = demo ? null : supabase(); // akun demo tidak boleh menyentuh akun asli
                        if (sb) {
                          const { error } = await sb.auth.updateUser({ password: sandi });
                          if (error) return flash("Gagal mengganti kata sandi. Coba masuk ulang.");
                        }
                        setSandi("");
                      }
                      flash(sandi ? "Profil dan kata sandi tersimpan" : "Profil tersimpan");
                    }}
                  >
                    Simpan
                  </button>
                </div>
              </Card>
              <Card>
                <CardHead title="Login & sesi" />
                {!demo && <div className="flex items-center justify-between border-b border-line py-3 text-[14px]"><span>Masuk sebagai</span><span className="text-[13px] text-ink-2">{email}</span></div>}
                {(demo ? [["Chrome · Mac", "sekarang"], ["Safari · iPhone", "2 hari lalu"]] : [["Perangkat ini", "sekarang"]]).map(([a, b]) => (
                  <div key={a} className="flex items-center justify-between border-b border-line py-3 text-[14px]">
                    <span>{a} <span className="text-[12px] text-ink-2">· {b}</span></span>
                    {b !== "sekarang" && <button className="text-[12.5px] font-semibold text-link" onClick={() => flash(`${a} dikeluarkan`)}>Keluar</button>}
                  </div>
                ))}
                <button className={`${btnGhost} mt-3`} onClick={async () => { if (!demo) await supabase()?.auth.signOut({ scope: "others" }); flash("Keluar dari semua perangkat lain"); }}>Keluar dari perangkat lain</button>
              </Card>
            </div>
          )}

          {tab === "langganan" && (
            <div className="grid gap-3 md:grid-cols-2">
              {[
                { n: "Gratis", h: "Rp0", f: ["1 platform", "Ringkasan & postingan 30 hari", "3 invoice per bulan", "Bank ide 20 item"] },
                { n: "Pro", h: "Rp49.000/bulan", f: ["Semua platform", "Saran AI mingguan", "Audiens & laporan lengkap", "Invoice, kwitansi, rate card tanpa batas", "Ekspor CSV untuk pajak"] },
              ].map((p) => (
                <Card key={p.n} className={p.n === "Pro" ? "border-2 !border-accent" : ""}>
                  <div className="flex items-center justify-between">
                    <h3 className="font-display text-[22px] font-bold">{p.n}</h3>
                    {p.n === (demo ? "Pro" : "Gratis") && <Pill tone="solid">{demo && batal ? "Berhenti 26 Des" : "Paketmu"}</Pill>}
                  </div>
                  <p className="mt-1 text-[20px] font-bold">{p.h}</p>
                  <ul className="mt-3 space-y-1.5 text-[13.5px]">
                    {p.f.map((x) => (
                      <li key={x} className="flex gap-2"><span className="text-link">✓</span>{x}</li>
                    ))}
                  </ul>
                  {p.n === "Pro" && !demo && (
                    <p className="mt-4 border-t border-line pt-3 text-[13px] text-ink-2">Pembayaran Pro segera hadir. Selama masa awal, semua fitur bisa dipakai gratis.</p>
                  )}
                  {p.n === "Pro" && demo && (
                    <div className="mt-4 border-t border-line pt-3 text-[13px]">
                      <p className="text-ink-2">Tagihan berikutnya 26 Des 2026 · QRIS / e-wallet</p>
                      {batal ? (
                        <button className={`${btnCls} mt-3`} onClick={() => { setBatal(false); flash("Langganan dilanjutkan"); }}>Lanjutkan langganan</button>
                      ) : (
                        <button className={`${btnGhost} mt-3`} onClick={() => { setBatal(true); flash("Dibatalkan. Pro tetap aktif sampai 26 Des."); }}>Batalkan langganan</button>
                      )}
                    </div>
                  )}
                </Card>
              ))}
            </div>
          )}

          {tab === "privasi" && (
            <div className="grid gap-3 lg:grid-cols-2">
              <Card>
                <CardHead title="Izin" sub="Bisa diubah kapan saja" />
                <Toggle on={izin.ai} onChange={(v) => setIzin({ ...izin, ai: v })} label="Analisis AI" sub="Baca screenshot insight dan buat saran mingguan" />
                <Toggle on={izin.promo} onChange={(v) => setIzin({ ...izin, promo: v })} label="Email promo" sub="Info fitur baru dan penawaran" />
                <Toggle on={izin.ringkasan} onChange={(v) => setIzin({ ...izin, ringkasan: v })} label="Email ringkasan mingguan" sub="Ringkasan performa setiap Senin" />
                <div className="mt-4 space-y-2">
                  <button
                    className={`${btnGhost} w-full`}
                    onClick={() => {
                      try {
                        const data: Record<string, unknown> = {};
                        for (let i = 0; i < localStorage.length; i++) {
                          const k = localStorage.key(i)!;
                          if (k.startsWith("cd-")) data[k] = JSON.parse(localStorage.getItem(k) ?? "null");
                        }
                        const a = document.createElement("a");
                        a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
                        a.download = "data-creator-dashboard.json";
                        a.click();
                        flash("File data disiapkan");
                      } catch {
                        flash("Unduhan tidak tersedia di pratinjau ini");
                      }
                    }}
                  >
                    Unduh semua data (JSON)
                  </button>
                  <p className="text-[12px] text-ink-2">Kebijakan Privasi · Hubungi kami soal data: privasi@namadomain.id</p>
                </div>
              </Card>
              <Card className="border-2 !border-[#212121]/40">
                <CardHead title="Hapus akun" sub="Permanen, tidak bisa dibatalkan" />
                <p className="text-[13.5px]">Yang dihapus: konten, tugas, data impor, kerja sama, invoice, rate card, dan data penagih (NIK, NPWP, rekening, tanda tangan). Unduh data dulu kalau perlu untuk pajak.</p>
                <Field label="Ketik HAPUS untuk konfirmasi" className="mt-3">
                  <input id="akun-hapus" className={inputCls} value={hapus} onChange={(e) => setHapus(e.target.value)} />
                </Field>
                <button className={`${btnCls} mt-3 !bg-[#212121] !text-[#faf6ed]`} disabled={hapus !== "HAPUS"} onClick={async () => {
                    const sb = demo ? null : supabase(); // akun demo tidak boleh menyentuh akun asli
                    if (sb) {
                      const { error } = await sb.rpc("delete_my_account");
                      if (error) return flash("Gagal menghapus. Coba lagi atau hubungi kami.");
                      await sb.auth.signOut();
                    }
                    setTerhapus(true);
                  }}>
                  Hapus akun permanen
                </button>
              </Card>
            </div>
          )}

          {tab === "notif" && (
            <div className="grid gap-3 lg:grid-cols-2">
              <Card>
                <CardHead title="Pengingat impor" sub="Email untuk upload data mingguan" />
                <div className="grid grid-cols-2 gap-3">
                  <Field label="Hari">
                    <select id="notif-hari" className={inputCls} value={notif.hari} onChange={(e) => setNotif({ ...notif, hari: e.target.value })}>
                      {["Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu", "Minggu"].map((h) => (<option key={h}>{h}</option>))}
                    </select>
                  </Field>
                  <Field label="Jam">
                    <select id="notif-jam" className={inputCls} value={notif.jam} onChange={(e) => setNotif({ ...notif, jam: e.target.value })}>
                      {["07.00", "08.00", "12.00", "19.00", "21.00"].map((h) => (<option key={h}>{h}</option>))}
                    </select>
                  </Field>
                </div>
                <p className="mt-3 text-[13px] text-ink-2">Pengingat dikirim tiap {notif.hari} jam {notif.jam}.</p>
              </Card>
              <Card>
                <CardHead title="Tampilan" />
                <ThemePicker />
              </Card>
            </div>
          )}
        </motion.div>
      </AnimatePresence>
      <Toast text={toast} />
    </>
  );
}
