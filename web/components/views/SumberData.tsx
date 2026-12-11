"use client";
// "Data apa dari mana": daftar data yang diberikan tiap sumber (screenshot, file ekspor, sinkron akun).
// Dashboard hanya menampilkan data yang benar-benar ada dari salah satu sumber ini, jadi panel ini
// menjelaskan kenapa sebuah grafik belum muncul.
import Link from "next/link";
import { useState } from "react";
import { Card, CardHead } from "../ui/Card";
import { Segmented } from "../ui/Segmented";

type Pf = "tiktok" | "instagram";
type Sumber = { judul: string; cara: string; ada: { bagian: string; isi: string }[]; tidak: string };

const SUMBER: Record<Pf, Sumber[]> = {
  tiktok: [
    {
      judul: "Screenshot TikTok Studio",
      cara: "HP: Profil → TikTok Studio → Analisis. Pilih periode (7, 28, 60, 365 hari atau tanggal sendiri).",
      ada: [
        { bagian: "Ikhtisar", isi: "Tayangan postingan, Tampilan profil, Suka, Komentar, Bagikan (total periode)" },
        { bagian: "Konten", isi: "Video teratas: judul, tanggal unggah, angkanya" },
        { bagian: "Penonton", isi: "Total penonton, Penonton baru, gender, umur, negara & kota, jam aktif (per hari yang dipilih)" },
        { bagian: "Pengikut", isi: "Jumlah pengikut, Pengikut neto, gender, umur, negara & kota, jam aktif" },
      ],
      tidak: "Angka per hari (grafik garisnya tanpa angka), follow dan unfollow terpisah. Angka di atas 1.000 ditulis singkat (11,2 rb), jadi dashboard juga menulisnya singkat.",
    },
    {
      judul: "File ekspor TikTok Studio (CSV/XLSX)",
      cara: "Laptop: tiktok.com/tiktokstudio → Analisis → Unduh data.",
      ada: [
        { bagian: "Overview", isi: "Views, tampilan profil, suka, komentar, bagikan PER HARI" },
        { bagian: "Content", isi: "Daftar video dan angkanya" },
        { bagian: "Viewers", isi: "Penonton baru vs kembali" },
        { bagian: "FollowerHistory", isi: "Jumlah pengikut per hari" },
        { bagian: "FollowerActivity", isi: "Jam aktif pengikut" },
        { bagian: "FollowerGender, FollowerTopTerritories", isi: "Gender dan negara pengikut" },
      ],
      tidak: "Umur, kota, dan data tab Penonton (gender/umur/lokasi penonton): ambil dari screenshot.",
    },
    {
      judul: "Sinkron akun TikTok",
      cara: "Tombol Hubungkan TikTok di menu Impor.",
      ada: [
        { bagian: "Profil", isi: "Jumlah pengikut, mengikuti, total suka, jumlah video. Pengikut dicatat tiap kali sinkron." },
        { bagian: "Video", isi: "Tiap video: tanggal, views, suka, komentar, bagikan" },
      ],
      tidak: "Demografi, jam aktif, angka per hari, tampilan profil. TikTok tidak membagikannya lewat koneksi akun.",
    },
  ],
  instagram: [
    {
      judul: "Screenshot Instagram Insights",
      cara: "HP: Profil → Dasbor profesional → Insight. Pilih periode (7, 30 hari, 6 bulan, 1 atau 2 tahun).",
      ada: [
        { bagian: "Performance", isi: "Views, Viewers, views dari followers & bukan followers, views per jenis konten, Interactions (suka, komentar, repost, bagikan, simpan), Profile visits, Bio link taps" },
        { bagian: "Content", isi: "Tiap postingan: views, viewers, follows, suka, komentar, bagikan, simpan" },
        { bagian: "Audience", isi: "Followers, Net, Follows, Unfollows, gender, umur, negara, kota, jam aktif followers (semua demografi = followers saja)" },
      ],
      tidak: "Angka per hari (grafik garisnya tanpa angka). Jam aktif hanya berupa batang tanpa angka. Perbandingan hanya dalam persen.",
    },
    {
      judul: "File ekspor Instagram (CSV)",
      cara: "Laptop: Meta Business Suite → Insight → Ekspor data.",
      ada: [
        { bagian: "Per hari", isi: "Views/jangkauan, kunjungan profil, followers baru per hari" },
        { bagian: "Per konten", isi: "Reel, carousel, foto, story: angka tiap postingan" },
        { bagian: "Audiens", isi: "Gender, umur, negara, kota (kalau ikut diekspor)" },
      ],
      tidak: "Jam aktif followers: ambil dari screenshot atau sinkron akun.",
    },
    {
      judul: "Sinkron akun Instagram",
      cara: "Tombol Hubungkan Instagram di menu Impor (akun profesional).",
      ada: [
        { bagian: "Profil", isi: "Jumlah followers" },
        { bagian: "Postingan", isi: "Views/jangkauan, suka, komentar, bagikan, simpan, kunjungan profil, follow dari postingan" },
        { bagian: "Per hari", isi: "Jangkauan dan followers baru per hari" },
        { bagian: "Audiens", isi: "Umur, gender, negara, kota followers, jam online followers" },
      ],
      tidak: "Story yang sudah lewat 24 jam dan angka sebelum akun dihubungkan.",
    },
  ],
};

const GRAFIK: { g: string; dari: string }[] = [
  { g: "Views per hari", dari: "File ekspor (Overview TikTok, ekspor harian Instagram). Screenshot tidak memuat angka per hari." },
  { g: "Naik turun followers per hari", dari: "File FollowerHistory TikTok, file ekspor Instagram, atau sinkron Instagram." },
  { g: "Penonton TikTok (gender, umur, lokasi)", dari: "Screenshot tab Penonton." },
  { g: "Pengikut / followers (gender, umur, lokasi)", dari: "Screenshot tab Pengikut (TikTok) atau Audience (Instagram), file Follower… TikTok, atau sinkron Instagram." },
  { g: "Jam aktif", dari: "Screenshot (pilih satu hari, ulangi untuk hari lain), file FollowerActivity TikTok, atau sinkron Instagram." },
  { g: "Dari mana views-mu", dari: "Screenshot Performance Instagram (views dari followers, per jenis konten)." },
  { g: "Postingan teratas, kalender posting", dari: "Sinkron akun, screenshot tab Konten, atau file Content." },
];

export function SumberData() {
  const [pf, setPf] = useState<Pf>("tiktok");
  return (
    <div id="sumber-data" className="mt-3 scroll-mt-4">
      <Card>
        <CardHead
          title="Data apa saja dari tiap sumber"
          sub="Dashboard hanya menampilkan data yang memang diberikan TikTok dan Instagram. Kalau ada grafik yang tidak muncul, datanya belum masuk dari sumber mana pun."
          right={<Segmented<Pf> size="sm" label="Platform" value={pf} onChange={setPf} options={[{ value: "tiktok", label: "TikTok" }, { value: "instagram", label: "Instagram" }]} />}
        />
        <div className="grid gap-3 md:grid-cols-3">
          {SUMBER[pf].map((s) => (
            <section key={s.judul} className="rounded-2xl border border-line p-3">
              <h3 className="text-[14px] font-semibold">{s.judul}</h3>
              <p className="mt-0.5 text-[11.5px] text-ink-2">{s.cara}</p>
              <ul className="mt-2 space-y-1.5">
                {s.ada.map((x) => (
                  <li key={x.bagian} className="flex gap-2 text-[12.5px]">
                    <span aria-hidden className="mt-[3px] grid h-3.5 w-3.5 shrink-0 place-items-center rounded-full bg-[var(--c1)] text-[9px] font-bold text-[var(--on-c1)]">✓</span>
                    <span><b>{x.bagian}:</b> {x.isi}</span>
                  </li>
                ))}
              </ul>
              <p className="mt-2 rounded-lg bg-hl-soft px-2.5 py-1.5 text-[12px] text-ink-2"><b className="text-ink">Tidak ada:</b> {s.tidak}</p>
            </section>
          ))}
        </div>
        <details className="mt-3">
          <summary className="cursor-pointer text-[13.5px] font-semibold">Grafik di dashboard butuh data dari mana?</summary>
          <ul className="mt-2 divide-y divide-line">
            {GRAFIK.map((x) => (
              <li key={x.g} className="grid gap-0.5 py-2 text-[12.5px] sm:grid-cols-[220px_1fr] sm:gap-3">
                <span className="font-semibold">{x.g}</span>
                <span className="text-ink-2">{x.dari}</span>
              </li>
            ))}
          </ul>
        </details>
      </Card>
    </div>
  );
}

/** Tautan kecil ke panel di atas, untuk halaman yang grafiknya bisa tidak muncul. */
export function KenapaKosong({ className = "" }: { className?: string }) {
  return (
    <Link href="/impor#sumber-data" className={`inline-block text-[12.5px] font-semibold text-link underline-offset-2 hover:underline ${className}`}>
      Kenapa ada grafik yang tidak muncul? →
    </Link>
  );
}
