"use client";
// Kotak saran / laporan bug dan ulasan bintang di Pengaturan. Dikirim lewat /api/masukan (email tujuan tidak tampil).
import { useState } from "react";
import { useAuth } from "@/lib/auth";
import { namaPerangkat } from "@/lib/perangkat";
import { VERSI } from "@/lib/rilis";
import { useLocal } from "@/lib/store";
import { Card, CardHead } from "../ui/Card";
import { Icon } from "../ui/Icon";
import { Toast, btnCls, inputCls } from "../ui/Modal";
import { Segmented } from "../ui/Segmented";
import { KePengaturan, PageHeader } from "./PageHeader";
import { lokal } from "@/lib/lokal";

type Jenis = "Saran" | "Bug" | "Lainnya";
const CONTOH: Record<Jenis, string> = {
  Saran: "Fitur apa yang kamu mau, atau apa yang bisa dibuat lebih gampang?",
  Bug: "Apa yang terjadi, di menu mana, dan seharusnya bagaimana?",
  Lainnya: "Tulis apa saja yang ingin kamu sampaikan.",
};
const KATA_BINTANG = ["", "Buruk", "Kurang", "Lumayan", "Bagus", "Suka banget"];

async function kirim(isi: Record<string, unknown>) {
  try {
    const r = await fetch("/api/masukan", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(isi) });
    const j = (await r.json().catch(() => ({}))) as { ok?: boolean; pesan?: string };
    return j.ok ? null : j.pesan || "Belum terkirim. Coba lagi.";
  } catch {
    return "Belum terkirim. Periksa koneksi lalu coba lagi.";
  }
}

function useInfo() {
  const { session, demo } = useAuth();
  const email = session?.user.email ?? "";
  return { email, perangkat: `${namaPerangkat()} · v${VERSI}${demo ? " · akun demo" : ""}` };
}

function BolehBalas({ email, on, set }: { email: string; on: boolean; set: (v: boolean) => void }) {
  if (!email) return null;
  return (
    <label className="flex cursor-pointer items-start gap-2 text-[12.5px] text-ink-2">
      <input type="checkbox" className="mt-0.5 h-4 w-4 accent-[var(--accent)]" checked={on} onChange={(e) => set(e.target.checked)} />
      <span>Boleh dibalas lewat email <b className="text-ink">{email}</b></span>
    </label>
  );
}

export function KotakSaran() {
  const { email, perangkat } = useInfo();
  const [jenis, setJenis] = useState<Jenis>("Saran");
  const [pesan, setPesan] = useState("");
  const [balas, setBalas] = useState(true);
  const [kirimin, setKirimin] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const flash = (t: string) => { setToast(t); setTimeout(() => setToast(null), 2600); };
  return (
    <Card>
      <CardHead title="Kotak saran & laporan bug" sub="Langsung terkirim ke tim Kreatorku" />
      <form
        className="space-y-3"
        onSubmit={async (e) => {
          e.preventDefault();
          if (pesan.trim().length < 3 || kirimin) return;
          setKirimin(true);
          const gagal = await kirim({ jenis, pesan, perangkat, balasKe: balas ? email : "" });
          setKirimin(false);
          if (gagal) return flash(gagal);
          setPesan("");
          flash(jenis === "Bug" ? "Laporan bug terkirim. Terima kasih!" : "Pesanmu terkirim. Terima kasih!");
        }}
      >
        <Segmented<Jenis> size="sm" label="Jenis pesan" value={jenis} onChange={setJenis} options={[{ value: "Saran", label: "Saran" }, { value: "Bug", label: "Lapor bug" }, { value: "Lainnya", label: "Lainnya" }]} />
        <textarea aria-label="Pesan" className={`${inputCls} min-h-[112px] resize-y`} placeholder={CONTOH[jenis]} value={pesan} onChange={(e) => setPesan(e.target.value)} maxLength={4000} />
        <BolehBalas email={email} on={balas} set={setBalas} />
        <button type="submit" className={btnCls} disabled={pesan.trim().length < 3 || kirimin}>
          <Icon name="send" className="h-4 w-4 shrink-0" />
          {kirimin ? "Mengirim…" : "Kirim"}
        </button>
      </form>
      <Toast text={toast} />
    </Card>
  );
}

type Ulasan = { bintang: number; komentar: string; tanggal: string } | null;

export function KotakUlasan() {
  const { email, perangkat } = useInfo();
  const [tersimpan, setTersimpan] = useLocal<Ulasan>("ulasan", null);
  const [ubah, setUbah] = useState(false);
  const [bintang, setBintang] = useState(0);
  const [sorot, setSorot] = useState(0);
  const [komentar, setKomentar] = useState("");
  const [balas, setBalas] = useState(false);
  const [kirimin, setKirimin] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const flash = (t: string) => { setToast(t); setTimeout(() => setToast(null), 2600); };
  const tampil = sorot || bintang;

  return (
    <Card>
      <CardHead title="Beri ulasan" sub="Seberapa membantu Kreatorku buatmu?" />
      {tersimpan && !ubah ? (
        <div className="rounded-xl bg-hl-soft p-3">
          <p className="text-[20px] leading-none tracking-[2px] text-[var(--accent)]" aria-label={`${tersimpan.bintang} dari 5 bintang`}>
            {"★".repeat(tersimpan.bintang)}
            <span className="text-line">{"★".repeat(5 - tersimpan.bintang)}</span>
          </p>
          {tersimpan.komentar && <p className="mt-2 text-[13.5px]">“{tersimpan.komentar}”</p>}
          <p className="mt-2 text-[12px] text-ink-2">Terkirim {new Date(tersimpan.tanggal).toLocaleDateString(lokal(), { day: "numeric", month: "long", year: "numeric" })}. Terima kasih!</p>
          <button type="button" className="mt-2 text-[13px] font-semibold text-link" onClick={() => { setBintang(tersimpan.bintang); setKomentar(tersimpan.komentar); setUbah(true); }}>Kirim ulasan baru</button>
        </div>
      ) : (
        <form
          className="space-y-3"
          onSubmit={async (e) => {
            e.preventDefault();
            if (!bintang || kirimin) return;
            setKirimin(true);
            const gagal = await kirim({ jenis: "Ulasan", bintang, pesan: komentar, perangkat, balasKe: balas ? email : "" });
            setKirimin(false);
            if (gagal) return flash(gagal);
            setTersimpan({ bintang, komentar: komentar.trim(), tanggal: new Date().toISOString() });
            setUbah(false);
            flash("Ulasanmu terkirim. Terima kasih!");
          }}
        >
          <div className="flex items-center gap-3">
            <div role="radiogroup" aria-label="Jumlah bintang" className="flex" onMouseLeave={() => setSorot(0)}>
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  role="radio"
                  aria-checked={bintang === n}
                  aria-label={`${n} bintang, ${KATA_BINTANG[n]}`}
                  onMouseEnter={() => setSorot(n)}
                  onClick={() => setBintang(n)}
                  className="px-0.5 text-[32px] leading-none transition-transform active:scale-90"
                  style={{ color: n <= tampil ? "var(--accent)" : "var(--line)" }}
                >
                  ★
                </button>
              ))}
            </div>
            <span className="text-[13px] font-semibold text-ink-2">{tampil ? KATA_BINTANG[tampil] : "Pilih bintang"}</span>
          </div>
          <textarea aria-label="Komentar" className={`${inputCls} min-h-[88px] resize-y`} placeholder="Apa yang kamu suka atau yang masih kurang? (boleh dikosongkan)" value={komentar} onChange={(e) => setKomentar(e.target.value)} maxLength={2000} />
          <BolehBalas email={email} on={balas} set={setBalas} />
          <div className="flex items-center gap-3">
            <button type="submit" className={btnCls} disabled={!bintang || kirimin}>
              <Icon name="send" className="h-4 w-4 shrink-0" />
              {kirimin ? "Mengirim…" : "Kirim ulasan"}
            </button>
            {ubah && <button type="button" className="text-[13px] font-semibold text-ink-2" onClick={() => setUbah(false)}>Batal</button>}
          </div>
        </form>
      )}
      <Toast text={toast} />
    </Card>
  );
}

/** Submenu Pengaturan → Saran & ulasan. */
export function MasukanView() {
  return (
    <>
      <KePengaturan />
      <PageHeader title="Saran & ulasan" sub="Kirim saran, laporkan bug, atau beri bintang. Semuanya langsung sampai ke tim Kreatorku." />
      <div className="grid items-start gap-3 lg:grid-cols-2">
        <KotakSaran />
        <KotakUlasan />
      </div>
    </>
  );
}
