"use client";

import { turnstileKey } from "../public/Turnstile";
import { Icon } from "../ui/Icon";
import { KePengaturan } from "./PageHeader";
import { IlKardus } from "../ui/Ilustrasi";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { ThemePicker } from "../shell/ThemePicker";
import { HARI, NOTIF_AWAL, type Notif } from "../shell/PengingatImpor";
import { Card, CardHead } from "../ui/Card";
import { AVATAR, FotoProfil, kecilkanFoto, useFoto } from "../ui/FotoProfil";
import { hapusSemuaGambar, simpanGambar } from "@/lib/gambar";
import { JamInput } from "../ui/JamInput";
import { Field, PasswordInput, Toast, btnCls, btnGhost, inputCls } from "../ui/Modal";
import { Segmented } from "../ui/Segmented";
import { PageHeader } from "./PageHeader";
import { useLocal } from "@/lib/store";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/lib/auth";
import { PROFILE } from "@/lib/demo";
import { AWALAN_PERANGKAT, daftarPerangkat, idPerangkat, keluarkanPerangkat, namaPerangkat, sesiDari, type Perangkat } from "@/lib/perangkat";
import { lokal } from "@/lib/lokal";

type Tab = "profil" | "privasi" | "notif";

function Toggle({ on, onChange, label, sub }: { on: boolean; onChange: (v: boolean) => void; label: string; sub: string }) {
  return (
    <button type="button" onClick={() => onChange(!on)} role="switch" aria-checked={on} className="flex w-full items-center justify-between gap-3 py-2 text-left">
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

const lalu = (iso: string) => {
  const m = Math.round((Date.now() - Date.parse(iso)) / 60_000);
  if (m < 2) return "aktif sekarang";
  if (m < 60) return `${m} menit lalu`;
  const j = Math.round(m / 60);
  if (j < 24) return `${j} jam lalu`;
  const h = Math.round(j / 24);
  return h === 1 ? "kemarin" : `${h} hari lalu`;
};

/** Unduh berkas dari browser. Anchor dipasang ke halaman dulu supaya jalan di semua browser. */
function unduh(nama: string, isi: unknown) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(isi, null, 2)], { type: "application/json" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = nama;
  a.style.display = "none";
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

/** Semua isian akun: dari server (kalau login) digabung dengan salinan di browser ini. */
async function kumpulkanData(uid: string | null) {
  const data: Record<string, unknown> = {};
  const awalan = uid ? `cd-u-${uid}-` : "cd-";
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i)!;
    if (!k.startsWith(awalan) || (!uid && k.startsWith("cd-u-"))) continue;
    try {
      data[k.slice(awalan.length)] = JSON.parse(localStorage.getItem(k) ?? "null");
    } catch {}
  }
  const sb = supabase();
  if (sb && uid) {
    const { data: rows } = await sb.from("user_state").select("key,value");
    for (const r of rows ?? []) if (!String(r.key).startsWith(AWALAN_PERANGKAT)) data[r.key] = r.value;
  }
  return data;
}

function KartuFoto({ nama }: { nama: string }) {
  const [foto, setFoto] = useFoto();
  const input = useRef<HTMLInputElement>(null);
  const [galat, setGalat] = useState("");
  return (
    <div>
      <p className="mb-1 text-[12px] font-medium text-ink-2">Foto profil</p>
      <div className="flex items-center gap-3">
        <FotoProfil foto={foto} nama={nama} className="h-16 w-16" teks="text-[22px]" />
        <div className="flex flex-wrap gap-2">
          <button type="button" className={btnGhost} onClick={() => input.current?.click()}>{foto?.jenis === "foto" ? "Ganti foto" : "Unggah foto"}</button>
          {foto && <button type="button" className="text-[13px] font-semibold text-ink-2 hover:text-ink" onClick={() => setFoto(null)}>Hapus</button>}
        </div>
        <input
          ref={input}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={async (e) => {
            const f = e.target.files?.[0];
            e.target.value = "";
            if (!f) return;
            setGalat("");
            try {
              setFoto({ jenis: "foto", src: await simpanGambar(await kecilkanFoto(f), "foto") });
            } catch {
              setGalat("Gambar tidak bisa dibaca. Coba file JPG atau PNG.");
            }
          }}
        />
      </div>
      {galat && <p className="mt-1 text-[12px] text-[#c0392b]">{galat}</p>}
      <p className="mb-1.5 mt-3 text-[12px] text-ink-2">Atau pilih avatar</p>
      <div role="radiogroup" aria-label="Avatar" className="flex flex-wrap gap-2">
        {AVATAR.map((a) => {
          const on = foto?.jenis === "avatar" && foto.id === a.id;
          return (
            <button key={a.id} type="button" role="radio" aria-checked={on} aria-label={a.nama} title={a.nama} onClick={() => setFoto({ jenis: "avatar", id: a.id })} className={`rounded-full p-0.5 ring-2 transition ${on ? "ring-[var(--accent)]" : "ring-transparent hover:ring-line"}`}>
              <FotoProfil foto={{ jenis: "avatar", id: a.id }} className="h-10 w-10" />
            </button>
          );
        })}
      </div>
      <p className="mt-2 text-[12px] text-ink-2">Ikut tampil di media kit dan rate card.</p>
    </div>
  );
}

/** "Aktif 17 menit lalu · masuk 12 Des · alamat lama": cukup untuk membedakan dua perangkat bernama sama. */
function ketPerangkat(p: Perangkat, ini: boolean) {
  const l = lalu(p.terakhir);
  const bagian = [ini ? "Perangkat ini · aktif sekarang" : l === "aktif sekarang" ? "Aktif sekarang" : `Aktif ${l}`];
  if (p.dibuat) bagian.push(`masuk ${new Date(p.dibuat).toLocaleDateString(lokal(), { day: "numeric", month: "short" })}`);
  if (p.host && typeof location !== "undefined" && p.host !== location.host)
    bagian.push(/workers\.dev$/.test(p.host) ? "alamat lama" : /vercel\.app$/.test(p.host) ? "alamat cadangan" : p.host);
  return bagian.join(" · ");
}

function KartuPerangkat({ flash }: { flash: (t: string) => void }) {
  const { demo, session } = useAuth();
  const uid = session?.user.id ?? null;
  const [list, setList] = useState<Perangkat[] | null>(null);
  const [sibuk, setSibuk] = useState(false);
  const idIni = typeof window !== "undefined" ? idPerangkat() : "";
  const sidIni = sesiDari(session);
  const iniKah = (p: Perangkat) => (p.sid && sidIni ? p.sid === sidIni : p.id === idIni);
  const muat = useCallback(async () => {
    if (!uid || demo) return setList([]);
    setList(await daftarPerangkat(uid));
  }, [uid, demo]);
  useEffect(() => {
    muat();
  }, [muat]);

  const tampil: Perangkat[] = demo || !list ? [] : list.some(iniKah) ? [...list.filter(iniKah), ...list.filter((p) => !iniKah(p))] : [{ id: idIni, sid: sidIni, nama: namaPerangkat(), terakhir: new Date().toISOString() }, ...list];
  const lain = tampil.filter((p) => !iniKah(p));

  return (
    <Card>
      <CardHead title="Perangkat yang login" sub={demo ? "Akun demo dipakai bersama, jadi daftar perangkat tidak ditampilkan." : "Browser yang masih login ke akunmu. Yang sudah keluar langsung hilang dari sini."} />
      {demo ? (
        <div className="flex items-center justify-between border-b border-line py-3 text-[14px]">
          <span>{namaPerangkat()} <span className="text-[12px] text-ink-2">· perangkat ini</span></span>
        </div>
      ) : list === null ? (
        <p className="py-3 text-[13px] text-ink-2">Memuat perangkat…</p>
      ) : (
        <ul className="divide-y divide-line">
          {tampil.map((p) => (
            <li key={p.sid ?? p.id} className="flex items-center justify-between gap-3 py-3">
              <span className="min-w-0">
                <span className="block truncate text-[14px] font-medium">{p.nama}</span>
                <span className="block text-[12px] text-ink-2">{ketPerangkat(p, iniKah(p))}</span>
              </span>
              {!iniKah(p) && (
                <button
                  type="button"
                  className="shrink-0 text-[12.5px] font-semibold text-link"
                  onClick={async () => {
                    if (!uid) return;
                    await keluarkanPerangkat(uid, p);
                    setList((l) => (l ?? []).filter((x) => x !== p));
                    flash(`${p.nama} akan keluar saat dibuka berikutnya`);
                  }}
                >
                  Keluarkan
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
      {!demo && (
        <button
          type="button"
          className={`${btnGhost} mt-3`}
          disabled={sibuk}
          onClick={async () => {
            const sb = supabase();
            if (!sb || !uid) return;
            setSibuk(true);
            const { error } = await sb.auth.signOut({ scope: "others" });
            await Promise.all(lain.map((p) => keluarkanPerangkat(uid, p)));
            setSibuk(false);
            if (error) return flash("Gagal. Coba masuk ulang lalu ulangi.");
            setList((l) => (l ?? []).filter(iniKah));
            flash("Semua perangkat lain sudah dikeluarkan");
          }}
        >
          Keluar dari semua perangkat lain
        </button>
      )}
    </Card>
  );
}

export function AkunView() {
  const [tab, setTab] = useState<Tab>("profil");
  const { demo, session } = useAuth();
  const uid = session?.user.id ?? null;
  const [prof, setProf] = useLocal("profil", { nama: demo ? PROFILE.name : "", email: demo ? PROFILE.email : "" });
  const email = session?.user.email ?? prof.email;
  const [nama, setNama] = useState<string | null>(null);
  const [sandi, setSandi] = useState("");
  const [sandi2, setSandi2] = useState("");
  const [notif, setNotif] = useLocal<Notif>("notif", NOTIF_AWAL);
  const [hapus, setHapus] = useState("");
  const [terhapus, setTerhapus] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const flash = (t: string) => { setToast(t); setTimeout(() => setToast(null), 2600); };
  const namaAwal = prof.nama || (session?.user.user_metadata?.name as string | undefined) || "";
  const namaTampil = nama ?? namaAwal;

  if (terhapus)
    return (
      <motion.div initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} className="mx-auto mt-10 max-w-md text-center">
        <IlKardus className="mx-auto h-24 w-28" />
        <h1 className="font-display mt-4 text-[28px] font-bold">Akunmu sudah dihapus</h1>
        <p className="mt-2 text-[14px] text-on-page-2">Akun dan semua isiannya sudah dihapus dari sistem. Terima kasih sudah memakai Kreatorku.</p>
        <Link href="/" className={`${btnGhost} mt-5`}>Ke halaman depan</Link>
      </motion.div>
    );

  return (
    <>
      <KePengaturan />
      <PageHeader title="Akun" sub="Profil, keamanan, data, dan pengingat." />
      <div className="mb-4">
        <Segmented<Tab> label="Bagian akun" value={tab} onChange={setTab} options={[{ value: "profil", label: "Profil & keamanan" }, { value: "privasi", label: "Data & hapus akun" }, { value: "notif", label: "Pengingat & tampilan" }]} />
      </div>
      <AnimatePresence mode="wait">
        <motion.div key={tab} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.22 }}>
          {tab === "profil" && (
            <div className="grid gap-3 lg:grid-cols-2">
              <Card>
                <CardHead title="Profil" />
                <div className="space-y-4">
                  <KartuFoto nama={namaTampil || email} />
                  <form
                    className="space-y-3"
                    onSubmit={async (e) => {
                      e.preventDefault();
                      const n = namaTampil.trim();
                      setProf({ ...prof, nama: n });
                      const sb = demo ? null : supabase(); // akun demo tidak boleh menyentuh akun asli
                      if (sb) await sb.auth.updateUser({ data: { name: n } });
                      setNama(null);
                      flash("Profil tersimpan");
                    }}
                  >
                    <Field label="Nama"><input id="akun-nama" className={inputCls} value={namaTampil} placeholder="Nama yang tampil di invoice dan media kit" onChange={(e) => setNama(e.target.value)} /></Field>
                    <Field label="Email"><input id="akun-email" type="email" className={inputCls} value={email} readOnly disabled /></Field>
                    <button type="submit" className={btnCls} disabled={nama === null || nama.trim() === namaAwal}><Icon name="save" className="h-4 w-4 shrink-0" />Simpan profil</button>
                  </form>
                </div>
              </Card>
              <div className="space-y-3">
                <Card>
                  <CardHead title="Kata sandi" />
                  {demo ? (
                    <p className="text-[13px] text-ink-2">Kata sandi akun demo tidak bisa diganti.</p>
                  ) : (
                    <form
                      className="space-y-3"
                      onSubmit={async (e) => {
                        e.preventDefault();
                        if (sandi.length < 8) return flash("Kata sandi minimal 8 karakter");
                        if (sandi !== sandi2) return flash("Kedua kata sandi belum sama");
                        const { error } = (await supabase()?.auth.updateUser({ password: sandi })) ?? {};
                        if (error) return flash(/different|same/i.test(error.message) ? "Kata sandi baru harus beda dari yang lama" : "Gagal mengganti. Coba keluar lalu masuk lagi.");
                        setSandi("");
                        setSandi2("");
                        flash("Kata sandi sudah diganti");
                      }}
                    >
                      <Field label="Kata sandi baru"><PasswordInput id="akun-sandi" placeholder="Minimal 8 karakter" minLength={8} value={sandi} onChange={(e) => setSandi(e.target.value)} autoComplete="new-password" /></Field>
                      <Field label="Ulangi kata sandi baru"><PasswordInput id="akun-sandi2" placeholder="Ketik ulang" minLength={8} value={sandi2} onChange={(e) => setSandi2(e.target.value)} autoComplete="new-password" /></Field>
                      <div className="flex flex-wrap items-center gap-3">
                        <button type="submit" className={btnCls} disabled={!sandi || !sandi2}><Icon name="save" className="h-4 w-4 shrink-0" />Ganti kata sandi</button>
                        <button
                          type="button"
                          className="text-[13px] font-semibold text-link"
                          onClick={async () => {
                            // anti-bot aktif: kirim link lewat halaman Lupa kata sandi (ada pemeriksaan Turnstile)
                            if (turnstileKey()) return void (window.location.href = "/lupa-sandi");
                            const { error } = (await supabase()?.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/sandi-baru` })) ?? {};
                            flash(error ? "Gagal mengirim. Coba lagi beberapa menit lagi." : `Link atur ulang kata sandi dikirim ke ${email}`);
                          }}
                        >
                          Kirim link atur ulang ke email
                        </button>
                      </div>
                    </form>
                  )}
                </Card>
                <KartuPerangkat flash={flash} />
              </div>
            </div>
          )}

          {tab === "privasi" && (
            <div className="grid gap-3 lg:grid-cols-2">
              <Card>
                <CardHead title="Unduh data" sub="Salinan semua isianmu dalam file JSON" />
                <div className="space-y-2">
                  <button
                    type="button"
                    className={`${btnCls} w-full`}
                    onClick={async () => {
                      try {
                        const data = await kumpulkanData(demo ? null : uid);
                        unduh(`data-creator-dashboard-${new Date().toLocaleDateString("sv-SE")}.json`, { dibuat: new Date().toISOString(), akun: email, data });
                        flash("File data diunduh");
                      } catch {
                        flash("Gagal menyiapkan file. Coba lagi.");
                      }
                    }}
                  >
                    <Icon name="download" className="h-4 w-4 shrink-0" />Unduh semua data
                  </button>
                  <button
                    type="button"
                    className={`${btnGhost} w-full`}
                    onClick={async () => {
                      // Hanya data analitik (impor, target). Tanpa data penagih, invoice, atau kerja sama.
                      try {
                        const semua = await kumpulkanData(demo ? null : uid);
                        const data = Object.fromEntries(Object.entries(semua).filter(([k]) => /^(imp-|target$)/.test(k)));
                        unduh(`data-analitik-${new Date().toLocaleDateString("sv-SE")}.json`, { dibuat: new Date().toISOString(), data });
                        flash("File data analitik diunduh");
                      } catch {
                        flash("Gagal menyiapkan file. Coba lagi.");
                      }
                    }}
                  >
                    Unduh data analitik saja (tanpa data pribadi)
                  </button>
                  <p className="pt-1 text-[12px] text-ink-2">
                    Isianmu tersimpan di akunmu dan ikut di semua perangkat. AI hanya membaca data saat kamu menekan tombolnya. <Link href="/privasi" className="font-semibold text-link">Kebijakan privasi</Link> · Pertanyaan soal data? Kirim lewat <Link href="/pengaturan/masukan" className="font-semibold text-link">Saran &amp; ulasan</Link>.
                  </p>
                </div>
              </Card>
              <Card className="border-2 !border-[color-mix(in_oklab,var(--ink)_40%,transparent)]">
                <CardHead title="Hapus akun" sub="Permanen, tidak bisa dibatalkan" />
                <p className="text-[13.5px]">Yang dihapus: konten, tugas, data impor, kerja sama, invoice, rate card, dan data penagih (NIK, NPWP, rekening, tanda tangan). Unduh data dulu kalau perlu untuk pajak.</p>
                {demo ? (
                  <p className="mt-3 rounded-xl bg-hl-soft p-3 text-[12.5px] text-ink-2">Akun demo tidak bisa dihapus.</p>
                ) : (
                  <>
                    <Field label="Ketik HAPUS untuk konfirmasi" className="mt-3">
                      <input id="akun-hapus" className={inputCls} value={hapus} placeholder="HAPUS" onChange={(e) => setHapus(e.target.value)} />
                    </Field>
                    <button
                      type="button"
                      className={`${btnCls} mt-3 !bg-[var(--ink)] !text-[var(--card)]`}
                      disabled={hapus !== "HAPUS"}
                      onClick={async () => {
                        const sb = supabase();
                        if (!sb || !uid) return;
                        await hapusSemuaGambar(uid);
                        const { error } = await sb.rpc("delete_my_account");
                        if (error) return flash("Gagal menghapus. Coba keluar, masuk lagi, lalu ulangi.");
                        try {
                          Object.keys(localStorage).filter((k) => k.startsWith(`cd-u-${uid}-`)).forEach((k) => localStorage.removeItem(k));
                        } catch {}
                        await sb.auth.signOut({ scope: "local" });
                        setTerhapus(true);
                      }}
                    >
                      <Icon name="trash" className="h-4 w-4 shrink-0" />Hapus akun permanen
                    </button>
                  </>
                )}
              </Card>
            </div>
          )}

          {tab === "notif" && (
            <div className="grid gap-3 lg:grid-cols-2">
              <Card>
                <CardHead title="Pengingat impor" sub="Muncul di atas dashboard saat waktunya impor data mingguan" />
                <Toggle on={notif.aktif !== false} onChange={(v) => setNotif({ ...notif, aktif: v })} label="Ingatkan saya" sub="Hilang setelah kamu impor atau menekan Nanti" />
                {notif.aktif !== false && (
                  <div className="mt-3 grid grid-cols-2 gap-3">
                    <Field label="Hari">
                      <select id="notif-hari" className={inputCls} value={notif.hari} onChange={(e) => setNotif({ ...notif, hari: e.target.value })}>
                        {[...HARI.slice(1), HARI[0]].map((h) => (<option key={h}>{h}</option>))}
                      </select>
                    </Field>
                    <Field label="Mulai jam">
                      <JamInput label="Jam pengingat" value={notif.jam.replace(".", ":")} onChange={(v) => setNotif({ ...notif, jam: (v ?? "08:00").replace(":", ".") })} />
                    </Field>
                  </div>
                )}
                <p className="mt-3 text-[13px] text-ink-2">{notif.aktif === false ? "Pengingat mati." : `Pengingat muncul tiap ${notif.hari} mulai jam ${notif.jam}.`}</p>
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
