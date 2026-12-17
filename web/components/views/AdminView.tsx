"use client";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { PageHeader } from "./PageHeader";
import { Card, CardHead } from "../ui/Card";
import { Field, Modal, Toast, btnCls, btnGhost, inputCls } from "../ui/Modal";
import { Segmented } from "../ui/Segmented";
import { StatusPill } from "../ui/Tabel";
import { Icon } from "../ui/Icon";
import { namaPerangkat } from "@/lib/perangkat";
import {
  belumDipasang, emailUrl, linkDaftar, panggil, pesanGalat, pesanLink, pesanLupaSandi, samarkanEmail, waUrl, waktu,
  type BarisAdmin, type RingkasanAdmin, type RiwayatAdmin, type Saring, type SesiAdmin, type StatusBaris,
} from "@/lib/admin";

const STATUS: Record<StatusBaris, { l: string; c: string }> = {
  belum_dipakai: { l: "Link belum dipakai", c: "#3e7bfa" },
  terpakai: { l: "Sudah daftar", c: "#30a46c" },
  akun_dihapus: { l: "Akun dihapus pemiliknya", c: "#8b8d98" },
  dicabut: { l: "Link dicabut", c: "#8b8d98" },
  tanpa_pembelian: { l: "Tanpa pembelian", c: "#d97706" },
  admin: { l: "Admin", c: "#8e4ec6" },
  demo: { l: "Akun demo", c: "#8e4ec6" },
};
const KUNING = "#d97706";
const MERAH = "#e5484d";

const SARING: { value: Saring; label: string }[] = [
  { value: "semua", label: "Semua" },
  { value: "belum_dipakai", label: "Belum dipakai" },
  { value: "terpakai", label: "Sudah daftar" },
  { value: "tanpa_pembelian", label: "Tanpa pembelian" },
  { value: "dicabut", label: "Dicabut" },
  { value: "nonaktif", label: "Nonaktif" },
];

const AKSI: Record<string, string> = {
  buat_link: "Link dibuat",
  dipakai: "Link dipakai untuk daftar",
  ubah: "Data pembeli diubah",
  cabut: "Link dicabut",
  ganti_link: "Link diganti",
  pulihkan: "Akun salah ketik dihapus, link hidup lagi",
  konfirmasi_email: "Email dikonfirmasi admin",
  nonaktifkan: "Akun dinonaktifkan",
  aktifkan: "Akun diaktifkan lagi",
  keluarkan_semua: "Dikeluarkan dari semua perangkat",
  tandai_sah: "Ditandai sah",
};

const kunci = (b: BarisAdmin) => b.undangan_id ?? `u:${b.user_id}`;
const judulBaris = (b: BarisAdmin) => b.nama || b.email_akun || b.email_pembeli || "Tanpa nama";
const labelStatus = (b: BarisAdmin) => (b.status === "terpakai" && b.sah_manual ? { l: "Ditandai sah", c: "#30a46c" } : STATUS[b.status]);

async function salin(teks: string) {
  try {
    await navigator.clipboard.writeText(teks);
    return true;
  } catch {
    return false;
  }
}

export function AdminView() {
  const [keadaan, setKeadaan] = useState<"memuat" | "siap" | "bukan" | "belum" | "galat">("memuat");
  const [ring, setRing] = useState<RingkasanAdmin | null>(null);
  const [baris, setBaris] = useState<BarisAdmin[]>([]);
  const [memuat, setMemuat] = useState(false);
  const [cari, setCari] = useState("");
  const [saring, setSaring] = useState<Saring>("semua");
  const [pilih, setPilih] = useState<BarisAdmin | null>(null);
  const [buat, setBuat] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const flash = useCallback((t: string) => {
    setToast(t);
    setTimeout(() => setToast(null), 2600);
  }, []);

  const muatRing = useCallback(async () => {
    try {
      setRing(await panggil<RingkasanAdmin>("admin_ringkasan"));
      setKeadaan("siap");
    } catch (e) {
      setKeadaan(belumDipasang(e) ? "belum" : /bukan_admin/.test(String(e)) ? "bukan" : "galat");
    }
  }, []);

  const muatDaftar = useCallback(async () => {
    setMemuat(true);
    try {
      const rows = await panggil<BarisAdmin[]>("admin_daftar", { cari, saring });
      setBaris(rows ?? []);
      return rows ?? [];
    } catch (e) {
      flash(pesanGalat(e));
      return [];
    } finally {
      setMemuat(false);
    }
  }, [cari, saring, flash]);

  useEffect(() => {
    muatRing();
  }, [muatRing]);
  useEffect(() => {
    if (keadaan !== "siap") return;
    const t = setTimeout(muatDaftar, cari ? 300 : 0);
    return () => clearTimeout(t);
  }, [keadaan, muatDaftar, cari]);

  /** Muat ulang setelah ada aksi; detail yang terbuka ikut diperbarui. */
  const segarkan = useCallback(
    async (fokus?: string) => {
      muatRing();
      const rows = await muatDaftar();
      setPilih((p) => {
        if (fokus) return rows.find((r) => r.undangan_id === fokus) ?? p;
        if (!p) return null;
        return rows.find((r) => kunci(r) === kunci(p)) ?? rows.find((r) => p.user_id && r.user_id === p.user_id) ?? p;
      });
    },
    [muatRing, muatDaftar],
  );

  if (keadaan === "memuat") return <PageHeader title="Admin" sub="Memuat…" />;
  if (keadaan !== "siap")
    return (
      <>
        <PageHeader title="Admin" />
        <Card>
          <p className="text-[14px]">
            {keadaan === "bukan"
              ? "Halaman ini khusus pemilik Kreatorku."
              : keadaan === "belum"
                ? "Halaman Admin belum aktif: fungsi admin belum dipasang di database (supabase/admin.sql)."
                : "Halaman Admin belum bisa dimuat. Coba muat ulang sebentar lagi."}
          </p>
          <Link href="/ringkasan" className={`${btnGhost} mt-4`}>Kembali ke Ringkasan</Link>
        </Card>
      </>
    );

  const kuota = Number(ring?.kuota_early_bird ?? 100) || 0;
  return (
    <>
      <PageHeader title="Admin" sub="Kelola pembeli, link daftar sekali pakai, dan masalah akun.">
        <button className={btnCls} onClick={() => setBuat(true)}><Icon name="plus" className="h-4 w-4 shrink-0" />Buat link daftar</button>
      </PageHeader>

      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Angka label="Pembeli" nilai={ring?.pembeli ?? 0} ket={kuota ? `dari ${kuota} kuota early bird` : "link pembelian yang berlaku"} bar={kuota ? (ring?.pembeli ?? 0) / kuota : undefined} onClick={() => setSaring("semua")} />
        <Angka label="Link belum dipakai" nilai={ring?.link_aktif ?? 0} ket="sudah dikirim, belum daftar" onClick={() => setSaring("belum_dipakai")} />
        <Angka label="Akun tanpa pembelian" nilai={ring?.tanpa_pembelian ?? 0} ket={(ring?.tanpa_pembelian ?? 0) > 0 ? "perlu dicek" : "aman"} warna={(ring?.tanpa_pembelian ?? 0) > 0 ? KUNING : undefined} onClick={() => setSaring("tanpa_pembelian")} />
        <Angka label="Akun nonaktif" nilai={ring?.nonaktif ?? 0} ket={`dari ${ring?.akun ?? 0} akun`} onClick={() => setSaring("nonaktif")} />
      </div>

      <Card className="mb-4">
        <CardHead title="Pembeli & akun" sub="Ketuk satu baris untuk melihat bukti pemakaian link dan menyelesaikan masalahnya." />
        <div className="mb-3 flex flex-col gap-2 lg:flex-row lg:items-center">
          <label className="relative block lg:w-72">
            <span className="sr-only">Cari</span>
            <Icon name="search" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-2" />
            <input className={`${inputCls} pl-9`} placeholder="Cari nama, email, no. order, WA" value={cari} onChange={(e) => setCari(e.target.value)} />
          </label>
          <Segmented<Saring> label="Saring" size="sm" value={saring} onChange={setSaring} options={SARING} />
        </div>
        {baris.length === 0 ? (
          <p className="rounded-xl border border-dashed border-line px-4 py-8 text-center text-[13px] text-ink-2">
            {memuat ? "Memuat…" : cari || saring !== "semua" ? "Tidak ada yang cocok." : "Belum ada pembeli. Setiap ada pembelian di lynk.id, klik Buat link daftar lalu kirim linknya ke pembeli."}
          </p>
        ) : (
          <ul className="-mx-1 divide-y divide-line">
            {baris.map((b) => (
              <li key={kunci(b)}>
                <BarisItem b={b} onClick={() => setPilih(b)} />
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Setelan ring={ring} onUbah={() => muatRing()} flash={flash} />

      <BuatLink open={buat} onClose={() => setBuat(false)} onDibuat={(id) => segarkan(id)} flash={flash} />
      <Detail b={pilih} onClose={() => setPilih(null)} onUbah={segarkan} flash={flash} />
      <Toast text={toast} />
    </>
  );
}

function Angka({ label, nilai, ket, bar, warna, onClick }: { label: string; nilai: number; ket: string; bar?: number; warna?: string; onClick: () => void }) {
  return (
    <button onClick={onClick} className="kartu flex flex-col rounded-2xl border border-line bg-card p-3.5 text-left text-ink transition hover:border-accent sm:p-4">
      <span className="block text-[12.5px] text-ink-2">{label}</span>
      <span className="font-display mt-0.5 block text-[26px] font-bold leading-tight" style={warna ? { color: warna } : undefined}>{nilai}</span>
      {bar !== undefined && (
        <span className="mt-1.5 block h-1.5 overflow-hidden rounded-full bg-[var(--grid)]">
          <span className="block h-full rounded-full bg-[var(--c1)]" style={{ width: `${Math.min(100, bar * 100)}%` }} />
        </span>
      )}
      <span className="mt-1 block text-[12px] text-ink-2">{ket}</span>
    </button>
  );
}

function BarisItem({ b, onClick }: { b: BarisAdmin; onClick: () => void }) {
  const s = labelStatus(b);
  const email = b.email_akun || b.email_pembeli;
  const sub = [b.nama ? email : null, b.no_order ? `Order ${b.no_order}` : null, b.kontak || null].filter(Boolean).join(" · ");
  const kapan = b.dipakai_pada ? `Daftar ${waktu(b.dipakai_pada)}` : b.dibuat ? `Link dibuat ${waktu(b.dibuat)}` : `Akun dibuat ${waktu(b.akun_dibuat)}`;
  return (
    <button onClick={onClick} className="flex w-full items-start gap-3 rounded-xl px-1 py-3 text-left hover:bg-hl-soft">
      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-accent-soft text-[13px] font-bold text-link">{judulBaris(b).charAt(0).toUpperCase()}</span>
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <b className="[overflow-wrap:anywhere] text-[14px]">{judulBaris(b)}</b>
          <StatusPill s={s.l} c={s.c} />
          {b.nonaktif && <StatusPill s="Nonaktif" c={MERAH} />}
          {b.user_id && !b.email_dikonfirmasi && <StatusPill s="Email belum dikonfirmasi" c={KUNING} />}
        </span>
        {sub && <span className="mt-0.5 block [overflow-wrap:anywhere] text-[12.5px] text-ink-2">{sub}</span>}
        <span className="mt-0.5 block text-[12px] text-ink-2">
          {kapan}
          {b.user_id ? ` · ${b.jumlah_perangkat} perangkat aktif` : ""}
        </span>
      </span>
      <Icon name="arrow" className="mt-2 h-4 w-4 shrink-0 text-ink-2" />
    </button>
  );
}

/* ---------- Buat link ---------- */

const KOSONG = { nama: "", email: "", kontak: "", order: "", catatan: "" };

function BuatLink({ open, onClose, onDibuat, flash }: { open: boolean; onClose: () => void; onDibuat: (id: string) => void; flash: (t: string) => void }) {
  const [f, setF] = useState(KOSONG);
  const [hasil, setHasil] = useState<{ id: string; link: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [galat, setGalat] = useState<string | null>(null);
  const tutup = () => {
    onClose();
    setTimeout(() => {
      setF(KOSONG);
      setHasil(null);
      setGalat(null);
    }, 300);
  };
  const kirim = async () => {
    if (!f.nama.trim() && !f.email.trim()) return setGalat("Isi minimal nama atau email pembeli.");
    setBusy(true);
    setGalat(null);
    try {
      const r = await panggil<{ id: string; token: string }>("admin_buat_link", { p_nama: f.nama, p_email: f.email, p_kontak: f.kontak, p_order: f.order, p_catatan: f.catatan });
      setHasil({ id: r.id, link: linkDaftar(r.token) });
      onDibuat(r.id);
    } catch (e) {
      setGalat(pesanGalat(e));
    } finally {
      setBusy(false);
    }
  };
  return (
    <Modal
      open={open}
      onClose={tutup}
      title={hasil ? "Link siap dikirim" : "Buat link daftar"}
      footer={
        hasil ? (
          <>
            <button className={btnGhost} onClick={() => { setF(KOSONG); setHasil(null); }}>Buat link lain</button>
            <button className={btnGhost} onClick={tutup}>Selesai</button>
          </>
        ) : (
          <>
            <button className={btnGhost} onClick={tutup}>Batal</button>
            <button className={btnCls} onClick={kirim} disabled={busy}><Icon name="link" className="h-4 w-4 shrink-0" />{busy ? "Membuat…" : "Buat link"}</button>
          </>
        )
      }
    >
      {hasil ? (
        <KirimLink link={hasil.link} nama={f.nama} email={f.email} kontak={f.kontak} flash={flash} />
      ) : (
        <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); kirim(); }}>
          <p className="text-[13px] text-ink-2">Satu link untuk satu pembeli. Cocokkan dulu dengan pesanan di dashboard lynk.id, lalu kirim hanya ke kontak di pesanan itu.</p>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Nama pembeli"><input className={inputCls} value={f.nama} onChange={(e) => setF({ ...f, nama: e.target.value })} placeholder="mis. Sari" /></Field>
            <Field label="No. order lynk.id"><input className={inputCls} value={f.order} onChange={(e) => setF({ ...f, order: e.target.value })} placeholder="mis. LYNK-12345" /></Field>
            <Field label="Email pembeli"><input type="email" className={inputCls} value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} placeholder="email@contoh.com" /></Field>
            <Field label="WhatsApp (opsional)"><input inputMode="tel" className={inputCls} value={f.kontak} onChange={(e) => setF({ ...f, kontak: e.target.value })} placeholder="0812…" /></Field>
          </div>
          <Field label="Catatan (opsional)"><input className={inputCls} value={f.catatan} onChange={(e) => setF({ ...f, catatan: e.target.value })} placeholder="mis. beli harga early bird" /></Field>
          {galat && <p role="alert" className="rounded-xl border border-bad p-3 text-[13px]">{galat}</p>}
          <button type="submit" className="hidden" />
        </form>
      )}
    </Modal>
  );
}

/** Link + tombol salin / WhatsApp / email dengan pesan siap kirim. */
function KirimLink({ link, nama, email, kontak, flash }: { link: string; nama: string; email: string; kontak: string; flash: (t: string) => void }) {
  const teks = pesanLink(nama, link);
  const wa = kontak ? waUrl(kontak, teks) : null;
  const mail = email ? emailUrl(email, "Link daftar Kreatorku kamu", teks) : null;
  return (
    <div>
      <input readOnly className={`${inputCls} font-mono text-[13px]`} value={link} onFocus={(e) => e.currentTarget.select()} aria-label="Link daftar" />
      <div className="mt-2 flex flex-wrap gap-2">
        <button className={btnCls} onClick={async () => flash((await salin(teks)) ? "Pesan + link disalin" : "Gagal menyalin, salin manual dari kotak di atas")}>
          <Icon name="copy" className="h-4 w-4 shrink-0" />Salin pesan
        </button>
        {wa && <a className={btnGhost} href={wa} target="_blank" rel="noopener">Kirim WhatsApp</a>}
        {mail && <a className={btnGhost} href={mail}>Kirim email</a>}
        <button className={btnGhost} onClick={async () => flash((await salin(link)) ? "Link disalin" : "Gagal menyalin")}>Salin link saja</button>
      </div>
      <p className="mt-2 text-[12px] text-ink-2">Link bisa disalin lagi kapan saja dari daftar selama belum dipakai.</p>
    </div>
  );
}

/* ---------- Detail satu pembeli / akun ---------- */

function Bagian({ judul, children }: { judul: string; children: ReactNode }) {
  return (
    <section className="border-t border-line py-4 first:border-t-0 first:pt-1">
      <h3 className="mb-2 text-[12px] font-semibold uppercase tracking-wide text-ink-2">{judul}</h3>
      {children}
    </section>
  );
}

function Baris({ k, v, warna }: { k: string; v: ReactNode; warna?: string }) {
  return (
    <div className="flex flex-wrap justify-between gap-x-4 gap-y-0.5 py-1.5 text-[13.5px]">
      <dt className="text-ink-2">{k}</dt>
      <dd className="min-w-0 text-right font-medium [overflow-wrap:anywhere]" style={warna ? { color: warna } : undefined}>{v}</dd>
    </div>
  );
}

function Tindakan({ judul, ket, tombol, onClick, bahaya, busy }: { judul: string; ket: string; tombol: string; onClick: () => void; bahaya?: boolean; busy?: boolean }) {
  return (
    <div className="flex flex-col gap-2 py-2.5 sm:flex-row sm:items-center">
      <div className="min-w-0 flex-1">
        <p className="text-[13.5px] font-semibold">{judul}</p>
        <p className="text-[12.5px] text-ink-2">{ket}</p>
      </div>
      <button className={`${btnGhost} shrink-0 ${bahaya ? "border-bad text-bad" : ""}`} onClick={onClick} disabled={busy}>{tombol}</button>
    </div>
  );
}

function Detail({ b, onClose, onUbah, flash }: { b: BarisAdmin | null; onClose: () => void; onUbah: (fokus?: string) => Promise<void>; flash: (t: string) => void }) {
  const [sesi, setSesi] = useState<SesiAdmin[] | null>(null);
  const [riwayat, setRiwayat] = useState<RiwayatAdmin[]>([]);
  const [f, setF] = useState(KOSONG);
  const [sah, setSah] = useState({ order: "", catatan: "" });
  const [busy, setBusy] = useState(false);
  const k = b ? kunci(b) : "";
  const asal = useMemo(() => (b ? { nama: b.nama, email: b.email_pembeli, kontak: b.kontak, order: b.no_order, catatan: b.catatan } : KOSONG), [b]);

  useEffect(() => {
    if (!b) return;
    setF(asal);
    setSah({ order: "", catatan: "" });
    setSesi(null);
    if (b.user_id) panggil<SesiAdmin[]>("admin_sesi", { p_user: b.user_id }).then(setSesi, () => setSesi([]));
    panggil<RiwayatAdmin[]>("admin_riwayat", { p_undangan: b.undangan_id, p_user: b.user_id }).then((r) => setRiwayat(r ?? []), () => setRiwayat([]));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [k, b?.dipakai_pada, b?.dicabut, b?.nonaktif, b?.email_dikonfirmasi, b?.jumlah_perangkat]);

  if (!b) return <Modal open={false} onClose={onClose} title="">{null}</Modal>;

  const jalan = async (fn: string, args: Record<string, unknown>, sukses: string, tanya?: string) => {
    if (tanya && !confirm(tanya)) return;
    setBusy(true);
    try {
      const r = await panggil<{ id?: string } | null>(fn, args);
      flash(sukses);
      await onUbah(r && typeof r === "object" && "id" in r ? r.id : undefined);
    } catch (e) {
      flash(pesanGalat(e));
    } finally {
      setBusy(false);
    }
  };

  const s = labelStatus(b);
  const nama = b.nama || "kak";
  const adaAkun = !!b.user_id;
  const lewatLink = !!b.undangan_id && !b.sah_manual;
  const salahKetik = adaAkun && lewatLink && !b.email_dikonfirmasi && !b.login_terakhir;
  const ubahData = !!b.undangan_id && (f.nama !== asal.nama || f.email !== asal.email || f.kontak !== asal.kontak || f.order !== asal.order || f.catatan !== asal.catatan);
  const bukti = [
    `Data akun dari link daftar Kreatorku${b.no_order ? ` (order ${b.no_order})` : ""}:`,
    `- Link dipakai: ${waktu(b.dipakai_pada)}`,
    `- Email akun: ${b.email_akun ? samarkanEmail(b.email_akun) : "–"}`,
    `- Perangkat saat daftar: ${b.perangkat_pertama ? namaPerangkat(b.perangkat_pertama) : "belum tercatat"}`,
    `- Email dikonfirmasi: ${b.email_dikonfirmasi ? waktu(b.email_dikonfirmasi) : "belum"}`,
    `- Terakhir masuk: ${b.login_terakhir ? waktu(b.login_terakhir) : "belum pernah"}`,
  ].join("\n");

  return (
    <Modal
      open
      wide
      onClose={onClose}
      title={judulBaris(b)}
      footer={
        <>
          <button className={btnGhost} onClick={onClose}>Tutup</button>
          {b.undangan_id && (
            <button
              className={btnCls}
              disabled={!ubahData || busy}
              onClick={() => jalan("admin_ubah", { p_id: b.undangan_id, p_nama: f.nama, p_email: f.email, p_kontak: f.kontak, p_order: f.order, p_catatan: f.catatan }, "Data pembeli disimpan")}
            >
              <Icon name="save" className="h-4 w-4 shrink-0" />Simpan data pembeli
            </button>
          )}
        </>
      }
    >
      <div className="mb-2 flex flex-wrap gap-1.5">
        <StatusPill s={s.l} c={s.c} />
        {b.nonaktif && <StatusPill s="Nonaktif" c={MERAH} />}
        {adaAkun && !b.email_dikonfirmasi && <StatusPill s="Email belum dikonfirmasi" c={KUNING} />}
      </div>

      {b.status === "belum_dipakai" && b.token && (
        <Bagian judul="Link daftar">
          <KirimLink link={linkDaftar(b.token)} nama={b.nama} email={b.email_pembeli} kontak={b.kontak} flash={flash} />
          <div className="mt-3 divide-y divide-line">
            <Tindakan judul="Ganti link" ket="Link lama langsung mati dan diganti link baru. Pakai kalau link sempat tersebar ke orang lain." tombol="Ganti link" busy={busy}
              onClick={() => jalan("admin_ganti_link", { p_id: b.undangan_id }, "Link baru dibuat", "Ganti link? Link lama langsung tidak bisa dipakai.")} />
            <Tindakan judul="Cabut link" ket="Mis. pembeli refund sebelum daftar. Link tidak bisa dipakai lagi." tombol="Cabut" bahaya busy={busy}
              onClick={() => jalan("admin_cabut", { p_id: b.undangan_id }, "Link dicabut", "Cabut link ini? Link tidak bisa dipakai untuk daftar lagi.")} />
          </div>
        </Bagian>
      )}

      {b.status === "dicabut" && (
        <Bagian judul="Link daftar">
          <p className="text-[13.5px]">Link ini dicabut {waktu(b.dicabut)} dan tidak bisa dipakai.</p>
          <Tindakan judul="Buat link pengganti" ket="Untuk pembeli yang sama, mis. link tercabut tidak sengaja." tombol="Buat link pengganti" busy={busy}
            onClick={() => jalan("admin_ganti_link", { p_id: b.undangan_id }, "Link baru dibuat")} />
        </Bagian>
      )}

      {(adaAkun || b.status === "akun_dihapus") && (
        <Bagian judul={lewatLink ? "Bukti pemakaian link" : "Akun"}>
          <dl className="divide-y divide-line">
            {lewatLink && <Baris k="Link dipakai daftar" v={waktu(b.dipakai_pada)} />}
            {b.sah_manual && <Baris k="Status" v="Akun lama, ditandai sah admin" />}
            {b.status === "tanpa_pembelian" && <Baris k="Status" v="Dibuat tanpa link pembelian" warna={KUNING} />}
            <Baris k="Email akun" v={b.email_akun ?? "–"} />
            {adaAkun && <Baris k="Akun dibuat" v={waktu(b.akun_dibuat)} />}
            {lewatLink && <Baris k="Perangkat saat daftar" v={b.perangkat_pertama ? namaPerangkat(b.perangkat_pertama) : "Belum tercatat (dashboard belum dibuka)"} />}
            {adaAkun && <Baris k="Email dikonfirmasi" v={b.email_dikonfirmasi ? waktu(b.email_dikonfirmasi) : "Belum"} warna={b.email_dikonfirmasi ? undefined : KUNING} />}
            {adaAkun && <Baris k="Terakhir masuk" v={b.login_terakhir ? waktu(b.login_terakhir) : "Belum pernah"} />}
            {b.status === "akun_dihapus" && <Baris k="Akun" v="Sudah dihapus pemiliknya" />}
          </dl>
          {lewatLink && (
            <button className={`${btnGhost} mt-3`} onClick={async () => flash((await salin(bukti)) ? "Bukti disalin (email disamarkan)" : "Gagal menyalin")}>Salin bukti untuk pembeli</button>
          )}
        </Bagian>
      )}

      {adaAkun && (
        <Bagian judul={`Perangkat yang sedang login (${sesi?.length ?? b.jumlah_perangkat})`}>
          {sesi === null ? (
            <p className="text-[13px] text-ink-2">Memuat…</p>
          ) : sesi.length === 0 ? (
            <p className="text-[13px] text-ink-2">Tidak ada perangkat yang sedang login.</p>
          ) : (
            <ul className="divide-y divide-line">
              {sesi.map((x) => (
                <li key={x.id} className="flex flex-wrap justify-between gap-x-4 py-1.5 text-[13.5px]">
                  <span className="font-medium">{namaPerangkat(x.user_agent ?? "")}</span>
                  <span className="text-ink-2">masuk {waktu(x.dibuat)} · aktif {waktu(x.aktif)}</span>
                </li>
              ))}
            </ul>
          )}
        </Bagian>
      )}

      {(adaAkun || b.status === "akun_dihapus") && b.peran !== "admin" && (
        <Bagian judul="Atasi masalah">
          <div className="divide-y divide-line">
            {adaAkun && !b.email_dikonfirmasi && (
              <Tindakan judul="Email konfirmasi tidak sampai" ket="Konfirmasikan dari sini, pembeli langsung bisa masuk dengan email dan kata sandinya." tombol="Konfirmasi email" busy={busy}
                onClick={() => jalan("admin_konfirmasi_email", { p_user: b.user_id }, "Email dikonfirmasi")} />
            )}
            {salahKetik && (
              <Tindakan judul="Salah ketik email saat daftar" ket="Akun ini (belum dikonfirmasi, belum pernah masuk) dihapus, lalu link yang sama bisa dipakai daftar lagi." tombol="Hapus akun & hidupkan link" bahaya busy={busy}
                onClick={() => jalan("admin_pulihkan", { p_id: b.undangan_id }, "Akun dihapus, link hidup lagi", `Hapus akun ${b.email_akun} dan hidupkan lagi linknya?`)} />
            )}
            {b.status === "akun_dihapus" && b.token && (
              <Tindakan judul="Akunnya terhapus" ket="Pemilik menghapus akunnya sendiri. Hidupkan lagi link yang sama supaya bisa daftar ulang." tombol="Hidupkan link" busy={busy}
                onClick={() => jalan("admin_pulihkan", { p_id: b.undangan_id }, "Link hidup lagi")} />
            )}
            {adaAkun && (
              <Tindakan judul="Lupa kata sandi" ket="Kirim cara membuat kata sandi baru (lewat halaman Lupa kata sandi)." tombol="Salin pesan" busy={busy}
                onClick={async () => flash((await salin(pesanLupaSandi(nama))) ? "Pesan disalin" : "Gagal menyalin")} />
            )}
            {adaAkun && (sesi?.length ?? b.jumlah_perangkat) > 0 && (
              <Tindakan judul="Curiga dipakai bersama" ket="Keluarkan akun dari semua perangkat. Pemiliknya harus masuk lagi." tombol="Keluarkan semua" busy={busy}
                onClick={() => jalan("admin_keluarkan_semua", { p_user: b.user_id }, "Semua perangkat dikeluarkan", "Keluarkan akun ini dari semua perangkat?")} />
            )}
            {adaAkun && b.peran !== "demo" && (b.nonaktif ? (
              <Tindakan judul="Akun nonaktif" ket="Aktifkan lagi supaya pemiliknya bisa masuk." tombol="Aktifkan lagi" busy={busy}
                onClick={() => jalan("admin_set_aktif", { p_user: b.user_id, p_aktif: true }, "Akun aktif lagi")} />
            ) : (
              <Tindakan judul="Nonaktifkan akun" ket="Untuk refund atau pelanggaran syarat. Akun langsung keluar dan tidak bisa masuk; datanya tetap tersimpan." tombol="Nonaktifkan" bahaya busy={busy}
                onClick={() => jalan("admin_set_aktif", { p_user: b.user_id, p_aktif: false }, "Akun dinonaktifkan", `Nonaktifkan ${b.email_akun}? Akun langsung keluar dari semua perangkat.`)} />
            ))}
          </div>
        </Bagian>
      )}

      {b.status === "tanpa_pembelian" && (
        <Bagian judul="Tandai sah">
          <p className="mb-3 text-[13px] text-ink-2">Akun ini dibuat tanpa link pembelian (mis. akun tim atau pembeli awal). Kalau memang sah, catat di sini supaya tidak muncul sebagai tanpa pembelian. Kalau tidak, nonaktifkan.</p>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="No. order lynk.id (opsional)"><input className={inputCls} value={sah.order} onChange={(e) => setSah({ ...sah, order: e.target.value })} /></Field>
            <Field label="Catatan"><input className={inputCls} value={sah.catatan} onChange={(e) => setSah({ ...sah, catatan: e.target.value })} placeholder="mis. akun tim sendiri" /></Field>
          </div>
          <button className={`${btnGhost} mt-3`} disabled={busy} onClick={() => jalan("admin_tandai_sah", { p_user: b.user_id, p_nama: b.nama, p_order: sah.order, p_catatan: sah.catatan }, "Ditandai sah")}>Tandai sah</button>
        </Bagian>
      )}

      {b.undangan_id && (
        <Bagian judul="Data pembeli">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Nama"><input className={inputCls} value={f.nama} onChange={(e) => setF({ ...f, nama: e.target.value })} /></Field>
            <Field label="No. order lynk.id"><input className={inputCls} value={f.order} onChange={(e) => setF({ ...f, order: e.target.value })} /></Field>
            <Field label="Email pembeli"><input type="email" className={inputCls} value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></Field>
            <Field label="WhatsApp"><input inputMode="tel" className={inputCls} value={f.kontak} onChange={(e) => setF({ ...f, kontak: e.target.value })} /></Field>
            <Field label="Catatan" className="sm:col-span-2"><input className={inputCls} value={f.catatan} onChange={(e) => setF({ ...f, catatan: e.target.value })} /></Field>
          </div>
          {b.email_akun && b.email_pembeli && b.email_akun.toLowerCase() !== b.email_pembeli.toLowerCase() && (
            <p className="mt-2 text-[12.5px] text-ink-2">Email akun berbeda dengan email saat membeli. Itu boleh, asalkan pembelinya sama.</p>
          )}
        </Bagian>
      )}

      <Bagian judul="Riwayat">
        {riwayat.length === 0 ? (
          <p className="text-[13px] text-ink-2">Belum ada catatan.</p>
        ) : (
          <ul className="space-y-1.5">
            {riwayat.map((r, i) => (
              <li key={i} className="flex flex-wrap justify-between gap-x-4 text-[13px]">
                <span>{AKSI[r.aksi] ?? r.aksi}{r.detail && r.aksi !== "dipakai" && r.aksi !== "pulihkan" ? ` (${r.detail})` : ""}</span>
                <span className="text-ink-2">{waktu(r.waktu)}</span>
              </li>
            ))}
          </ul>
        )}
      </Bagian>
    </Modal>
  );
}

/* ---------- Setelan ---------- */

function Setelan({ ring, onUbah, flash }: { ring: RingkasanAdmin | null; onUbah: () => void; flash: (t: string) => void }) {
  const maks = ring?.maks_perangkat ?? "2";
  const [kuota, setKuota] = useState(ring?.kuota_early_bird ?? "100");
  useEffect(() => setKuota(ring?.kuota_early_bird ?? "100"), [ring?.kuota_early_bird]);
  const atur = async (kunci: string, nilai: string, pesan: string) => {
    try {
      await panggil("admin_atur", { p_kunci: kunci, p_nilai: nilai });
      flash(pesan);
      onUbah();
    } catch (e) {
      flash(pesanGalat(e));
    }
  };
  return (
    <Card>
      <CardHead title="Setelan" />
      <div className="space-y-4">
        <div>
          <p className="text-[13.5px] font-semibold">Batas perangkat per akun</p>
          <p className="mb-2 text-[12.5px] text-ink-2">Kalau akun dipakai masuk di perangkat yang melebihi batas, perangkat paling lama otomatis keluar. Akun admin dan demo tidak dibatasi.</p>
          <Segmented<string> label="Batas perangkat" size="sm" value={maks} onChange={(v) => atur("maks_perangkat", v, `Batas jadi ${v} perangkat`)} options={["1", "2", "3", "4", "5"].map((v) => ({ value: v, label: `${v} perangkat` }))} />
        </div>
        <div>
          <p className="text-[13.5px] font-semibold">Kuota early bird</p>
          <p className="mb-2 text-[12.5px] text-ink-2">Dipakai untuk menghitung sisa kuota di kartu Pembeli.</p>
          <div className="flex gap-2">
            <input inputMode="numeric" className={`${inputCls} !w-28`} value={kuota} onChange={(e) => setKuota(e.target.value.replace(/\D/g, ""))} aria-label="Kuota early bird" />
            <button className={btnGhost} disabled={!kuota || kuota === ring?.kuota_early_bird} onClick={() => atur("kuota_early_bird", kuota, "Kuota disimpan")}>Simpan</button>
          </div>
        </div>
      </div>
    </Card>
  );
}
