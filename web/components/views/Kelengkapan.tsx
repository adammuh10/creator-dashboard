"use client";
import { Icon } from "../ui/Icon";
import Link from "next/link";
import { useMemo, useState } from "react";
import { Modal, btnCls, btnGhost } from "../ui/Modal";
import { ASAL, SUMBER, instagramCoverage, jalurOf, tiktokCoverage, type Item, type Status } from "@/lib/coverage";
import { useData } from "@/lib/data-context";
import { usePrefs } from "@/lib/prefs";
import { useLocal } from "@/lib/store";

type P = "tiktok" | "instagram";
const NAMA: Record<P, string> = { tiktok: "TikTok", instagram: "Instagram" };

function useCoverage(p: P = "tiktok") {
  const { posts, daily, aud, log, periode } = useData();
  return useMemo(() => {
    const items = (p === "tiktok" ? tiktokCoverage : instagramCoverage)(posts, daily, aud, periode);
    const kurang = items.filter((i) => i.status === "tidak");
    const kira = items.filter((i) => i.status === "kira");
    const hasData = posts.some((x) => x.platform === p);
    const viaKoneksi = log.some((l) => l.platform === p && /Akun terhubung|Sinkron akun/.test(l.file));
    return { p, items, kurang, kira, ada: items.length - kurang.length - kira.length, hasData, viaKoneksi };
  }, [p, posts, daily, aud, log, periode]);
}

const MARK: Record<Status, { t: string; cls: string; sr: string }> = {
  ada: { t: "✓", cls: "bg-accent text-on-accent", sr: "terbaca" },
  kira: { t: "≈", cls: "bg-accent-soft text-link", sr: "sebagian" },
  tidak: { t: "–", cls: "border border-line text-ink-2", sr: "belum ada" },
};
export function Tanda({ s, sr }: { s: Status; sr?: string }) {
  return (
    <span className={`grid h-[18px] w-[18px] shrink-0 place-items-center rounded-full text-[11px] font-bold ${MARK[s].cls}`}>
      <span aria-hidden>{MARK[s].t}</span>
      {sr !== "" && <span className="sr-only">{sr ?? MARK[s].sr}</span>}
    </span>
  );
}

/** Untuk data yang belum ada: bisa diisi lewat cara apa saja. */
function BisaDari({ p, i, tanpaAkun }: { p: P; i: Item; tanpaAkun?: boolean }) {
  if (i.status !== "tidak") return null;
  // akun TikTok sudah terhubung: jangan sarankan hubungkan lagi
  const j = jalurOf(p, i.key).filter((x) => !(tanpaAkun && x === "Hubungkan akun"));
  const ket = ASAL[p][i.key]?.ket;
  return (
    <span className="block text-[12px] text-ink-2">
      {j.length > 0 && (
        <>
          Bisa dari:{" "}
          {j.map((x, n) => (
            <span key={x}>{n > 0 && " · "}<span>{x}</span></span>
          ))}
        </>
      )}
      {ket && <span className="block">{ket}</span>}
    </span>
  );
}

const LinkTabel = ({ onClose }: { onClose: () => void }) => (
  <Link href="/impor#sumber-data" onClick={onClose} className="mt-3 inline-block text-[13px] font-semibold text-link">
    Lihat tabel lengkap: data apa dari mana ›
  </Link>
);

function Rincian({ open, onClose, p = "tiktok" }: { open: boolean; onClose: () => void; p?: P }) {
  const c = useCoverage(p);
  const groups = ["Per video", "Akun", "Audiens"] as const;
  const tabs = [...new Set(c.kurang.map((i) => SUMBER[i.key]).filter(Boolean))];
  const shots = shotsFor(c.kurang.map((i) => i.key));
  if (p === "instagram") return <RincianIG open={open} onClose={onClose} c={c} />;
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Kelengkapan data TikTok"
      wide
      footer={
        <>
          <button className={btnGhost} onClick={onClose}>Tutup</button>
          {c.kurang.length > 0 && <Link href="/impor#pakai-ai" className={btnCls} onClick={onClose}><Icon name="arrow" className="h-4 w-4 shrink-0" />Lengkapi dengan screenshot</Link>}
        </>
      }
    >
      <p className="text-[13.5px] text-ink-2">
        <b className="text-ink">{c.ada} dari {c.items.length}</b> data terbaca
        {c.kira.length ? `, ${c.kira.length} sebagian` : ""}, {c.kurang.length} belum ada.
        {c.viaKoneksi && c.kurang.length ? ` Hubungkan akun TikTok hanya memberi ${Object.values(ASAL.tiktok).filter((a) => a.akun === "ya").length} data dasar. Sisanya hanya ada di TikTok Studio, lewat file ekspor atau screenshot.` : ""}
      </p>
      <div className="mt-4 grid gap-4 sm:grid-cols-3">
        {groups.map((g) => (
          <div key={g}>
            <p className="mb-2 text-[12px] font-semibold uppercase tracking-wide text-ink-2">{g}</p>
            <ul className="space-y-1.5">
              {c.items.filter((i) => i.group === g).map((i: Item) => (
                <li key={i.key} className="flex items-start gap-2 text-[13px]">
                  <span className={`mt-[1px] grid h-[18px] w-[18px] shrink-0 place-items-center rounded-full text-[11px] font-bold ${MARK[i.status].cls}`} aria-hidden>{MARK[i.status].t}</span>
                  <span className={i.status === "tidak" ? "text-ink-2" : "text-ink"}>
                    {i.label}
                    <span className="sr-only"> ({MARK[i.status].sr})</span>
                    {i.status === "kira" && i.note && <span className="block text-[11.5px] text-ink-2">{i.note}</span>}
                    {i.status !== "tidak" && i.dari && <span className="block text-[11.5px] text-ink-2">{i.dari}</span>}
                    <BisaDari p="tiktok" i={i} tanpaAkun={c.viaKoneksi} />
                  </span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <LinkTabel onClose={onClose} />
      {c.kurang.length > 0 && shots.length > 0 && (
        <div className="mt-5">
          <p className="text-[13.5px] font-semibold">Cara tercepat: screenshot dari HP</p>
          <p className="mb-2 text-[12.5px] text-ink-2">Ambil screenshot ini di aplikasi TikTok, lalu di Impor data baca semuanya sekaligus pakai ChatGPT, Gemini, atau Claude gratismu dan tempel tabelnya.</p>
          <PanduanScreenshot keys={shots.map((x) => x.key)} />
        </div>
      )}
      {tabs.length > 0 && (
        <div className="mt-4 rounded-2xl bg-hl-soft p-4 text-[13px]">
          <p className="font-semibold">{shots.length ? "Atau file ekspor dari laptop" : "File ekspor dari laptop"}</p>
          <ol className="mt-1.5 list-decimal space-y-1 pl-4 text-ink-2">
            <li>Buka TikTok Studio di laptop (tiktok.com/tiktokstudio) → Analitik.</li>
            <li>Di tab {tabs.join(", ")}, klik <b>Unduh data</b> dengan rentang terpanjang.</li>
            <li>Upload semua file sekaligus di Impor data. Sinkron berikutnya tidak menghapusnya.</li>
          </ol>
          <p className="mt-2 text-[12px] text-ink-2">File ekspor juga mengisi views dan followers per hari, yang tidak ada di screenshot.</p>
        </div>
      )}
    </Modal>
  );
}

function Daftar({ items, label }: { items: Item[]; label: (g: string) => string }) {
  return (
    <div className="mt-4 grid gap-4 sm:grid-cols-3">
      {(["Per video", "Akun", "Audiens"] as const).map((g) => (
        <div key={g}>
          <p className="mb-2 text-[12px] font-semibold uppercase tracking-wide text-ink-2">{label(g)}</p>
          <ul className="space-y-1.5">
            {items.filter((i) => i.group === g).map((i) => (
              <li key={i.key} className="flex items-start gap-2 text-[13px]">
                <span className={`mt-[1px] grid h-[18px] w-[18px] shrink-0 place-items-center rounded-full text-[11px] font-bold ${MARK[i.status].cls}`} aria-hidden>{MARK[i.status].t}</span>
                <span className={i.status === "tidak" ? "text-ink-2" : "text-ink"}>
                  {i.label}
                  <span className="sr-only"> ({MARK[i.status].sr})</span>
                  {i.status !== "tidak" && i.dari && <span className="block text-[11.5px] text-ink-2">{i.dari}</span>}
                  <BisaDari p="instagram" i={i} />
                </span>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

/** Rincian Instagram: sumbernya cuma koneksi akun, jadi sebab kosongnya beda dengan TikTok. */
function RincianIG({ open, onClose, c }: { open: boolean; onClose: () => void; c: ReturnType<typeof useCoverage> }) {
  const tidak = new Set(c.kurang.map((i) => i.key));
  const insight = ["views", "shares", "saves", "dfollow"].some((k) => tidak.has(k));
  const demo = ["age", "gender", "country", "city"].some((k) => tidak.has(k));
  const ss = tidak.has("profile") || tidak.has("active") || demo;
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Kelengkapan data Instagram"
      wide
      footer={
        <>
          <button className={btnGhost} onClick={onClose}>Tutup</button>
          {ss && <Link href="/impor" className={btnCls} onClick={onClose}><Icon name="arrow" className="h-4 w-4 shrink-0" />Lengkapi dengan screenshot</Link>}
        </>
      }
    >
      <p className="text-[13.5px] text-ink-2">
        <b className="text-ink">{c.ada} dari {c.items.length}</b> data terbaca, {c.kurang.length} belum ada.
      </p>
      <Daftar items={c.items} label={(g) => (g === "Per video" ? "Per postingan" : g)} />
      <LinkTabel onClose={onClose} />
      {(insight || ss) && (
        <div className="mt-4 rounded-2xl bg-hl-soft p-4 text-[13px]">
          <p className="font-semibold">Kenapa masih kosong</p>
          <ul className="mt-1.5 list-disc space-y-1 pl-4 text-ink-2">
            {insight && <li>Angka insight (views, dibagikan, disimpan, dll.) butuh izin <b>insight</b> saat login. Kalau izinnya baru ditambahkan, klik <b>Putuskan</b> lalu <b>Hubungkan</b> lagi, dan setujui semua izin.</li>}
            {tidak.has("profile") && <li>Kunjungan profil belum dibagikan Instagram untuk akun ini. Klik <b>Sinkronkan</b> sekali lagi; kalau masih kosong, isi dari screenshot <b>Dasbor profesional → Insight</b> (30 hari terakhir) di Impor data.</li>}
            {demo && <li>Umur, gender, negara, dan kota hanya dibagikan Instagram untuk akun dengan minimal <b>100 followers</b>.</li>}
            {tidak.has("active") && <li>Jam aktif followers kadang tidak dikirim Instagram lewat login walau followers sudah di atas 100 (data 30 hari terakhir sedang kosong di sisi Instagram). Sinkron berikutnya mencoba lagi otomatis. Kalau perlu sekarang: screenshot <b>Insight → Total followers → Waktu paling aktif</b> di HP, lalu upload di Impor data.</li>}
            {insight && <li>Postingan yang diunggah sebelum akun jadi akun Kreator/Bisnis tidak punya insight.</li>}
          </ul>
        </div>
      )}
    </Modal>
  );
}

/** Pemberitahuan di halaman analitik kalau sebagian data belum terbaca. */
export function KelengkapanBanner() {
  const { platform } = usePrefs();
  const c = useCoverage(platform === "instagram" ? "instagram" : "tiktok");
  const [open, setOpen] = useState(false);
  const sig = c.kurang.map((i) => i.key).join(",");
  const [tutup, setTutup] = useLocal<string>("notice-kelengkapan", "");
  if (!c.hasData || !c.kurang.length || (platform !== "all" && platform !== c.p) || tutup === sig) return null;
  const contoh = c.kurang.slice(0, 4).map((i) => i.label.toLowerCase().replace(/ \(.*\)/, ""));
  return (
    <>
      <div role="status" className="relative mb-3 flex flex-col gap-3 rounded-2xl border border-line bg-card px-4 py-3 sm:flex-row sm:items-center sm:gap-4">
        <div className="min-w-0 flex-1 pr-8 sm:pr-0">
          <p className="text-[13.5px] font-semibold">
            {c.kurang.length} dari {c.items.length} data {NAMA[c.p]} belum terbaca
          </p>
          <p className="text-[12.5px] text-ink-2">
            {c.viaKoneksi && c.p === "tiktok" ? "Login TikTok hanya membagikan data dasar. " : ""}
            Belum ada: {contoh.join(", ")}{c.kurang.length > 4 ? `, dan ${c.kurang.length - 4} lainnya` : ""}. Kartu yang memakai data ini tampil “–”.
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <button className={`${btnGhost} !px-3 !py-1.5 !text-[12.5px]`} onClick={() => setOpen(true)}>Lihat rincian</button>
          {c.p === "tiktok" && <Link href="/impor" className={`${btnCls} !px-3 !py-1.5 !text-[12.5px]`}><Icon name="arrow" className="h-4 w-4 shrink-0" />Lengkapi</Link>}
          <button className="absolute right-2 top-2 grid h-8 w-8 place-items-center rounded-lg text-ink-2 hover:bg-hl-soft sm:static" aria-label="Sembunyikan pemberitahuan" onClick={() => setTutup(sig)}>×</button>
        </div>
      </div>
      <Rincian open={open} onClose={() => setOpen(false)} p={c.p} />
    </>
  );
}

/** Satu baris ringkas di kartu platform pada halaman Impor. */
export function KelengkapanRingkas({ p = "tiktok" }: { p?: P }) {
  const c = useCoverage(p);
  const [open, setOpen] = useState(false);
  if (!c.hasData) return null;
  return (
    <>
      <button className="text-left text-[12px] text-ink-2 underline-offset-2 hover:underline" onClick={() => setOpen(true)}>
        Terbaca {c.ada} dari {c.items.length} data{c.kurang.length ? ` · ${c.kurang.length} belum ada, lihat rincian` : " · lengkap"}
      </button>
      <Rincian open={open} onClose={() => setOpen(false)} p={p} />
    </>
  );
}

/* ---------- Panduan screenshot dari HP ---------- */
export const SHOTS = [
  {
    key: "followers",
    judul: "Tab Pengikut (Followers)",
    dapat: "gender, umur, negara, kota, jam aktif",
    langkah: [
      "TikTok Studio → Analitik (Analytics) → Pengikut (Followers).",
      "Screenshot bagian Gender dan Usia.",
      "Scroll ke Wilayah teratas: screenshot Negara, ketuk Kota, screenshot lagi.",
      "Scroll ke Aktivitas pengikut (grafik per jam), screenshot.",
    ],
  },
  {
    key: "viewers",
    judul: "Tab Penonton (Viewers)",
    dapat: "gender, umur, lokasi penonton, penonton baru vs kembali",
    langkah: [
      "TikTok Studio → Analitik (Analytics) → Penonton (Viewers), BUKAN Pengikut (Followers).",
      "Screenshot bagian Penonton baru dan penonton yang kembali.",
      "Scroll ke Gender, Usia (Age), dan Lokasi (Locations): screenshot semuanya.",
    ],
  },
] as const;
const SHOT_OF: Record<string, (typeof SHOTS)[number]["key"]> = {
  age: "followers", gender: "followers", country: "followers", city: "followers", active: "followers", newv: "viewers", pdemo: "viewers",
};
export const shotsFor = (missing: string[]) => SHOTS.filter((s) => missing.some((k) => SHOT_OF[k] === s.key));

export function PanduanScreenshot({ keys }: { keys?: string[] }) {
  const list = keys ? SHOTS.filter((s) => (keys as string[]).includes(s.key)) : SHOTS;
  return (
    <ol className="grid gap-3 md:grid-cols-3">
      {list.map((s, i) => (
        <li key={s.key} className="rounded-2xl border border-line p-3">
          <p className="flex items-center gap-2 text-[13.5px] font-semibold">
            <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-accent text-[11px] font-bold text-on-accent">{i + 1}</span>
            {s.judul}
          </p>
          <p className="mt-0.5 text-[12px] text-ink-2">Mengisi: {s.dapat}</p>
          <ul className="mt-2 space-y-1 text-[12.5px] text-ink">
            {s.langkah.map((l) => (
              <li key={l} className="flex gap-1.5"><span aria-hidden className="text-ink-2">•</span><span>{l}</span></li>
            ))}
          </ul>
        </li>
      ))}
    </ol>
  );
}
