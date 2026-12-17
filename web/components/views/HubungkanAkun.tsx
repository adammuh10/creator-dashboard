"use client";
import { Icon } from "../ui/Icon";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { Card, CardHead } from "../ui/Card";
import { btnCls, btnGhost } from "../ui/Modal";
import { useAuth } from "@/lib/auth";
import { VERSI_SINKRON, connStatus, infoSinkron, mulaiHubung, putuskan, simpanInfo, tarikData, type ConnStatus, type Hasil, type InfoSinkron, type Prov } from "@/lib/connect";
import { akunDiData, cekAkun, rapiHandle, sisakanAkun, type HasilCek, type Pemilik } from "@/lib/akun-platform";
import { useData } from "@/lib/data-context";
import { PLATFORM_COLOR } from "@/lib/platforms";
import { uid, useLocal } from "@/lib/store";
import { KelengkapanRingkas } from "./Kelengkapan";
import { PROFILE } from "@/lib/demo";

const PROV: { p: Prov; label: string; note: string }[] = [
  { p: "tiktok", label: "TikTok", note: "Judul, waktu unggah, durasi, views, suka, komentar, dan bagikan tiap video, plus total followers." },
  { p: "instagram", label: "Instagram", note: "Khusus akun Kreator atau Bisnis. Views per hari, total 7, 14, 30, 60, 90 hari, kunjungan profil, follow/unfollow, umur, gender, kota, jam aktif." },
];

/** Akun demo: TikTok dan Instagram contoh tampil tersambung, tanpa memanggil server. */
const statusDemo = (): ConnStatus => {
  const u = PROFILE.handle.replace(/^@/, "");
  const t = (m: number) => new Date(Date.now() - m * 60000).toISOString();
  return {
    enabled: { tiktok: true, instagram: true },
    connections: { tiktok: { username: u, connectedAt: t(60 * 24 * 40), syncedAt: t(12) }, instagram: { username: u, connectedAt: t(60 * 24 * 40), syncedAt: t(9) } },
  };
};

const lalu = (iso?: string) => {
  if (!iso) return "belum pernah";
  const m = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (m < 1) return "baru saja";
  if (m < 60) return `${m} menit lalu`;
  if (m < 60 * 24) return `${Math.round(m / 60)} jam lalu`;
  return `${Math.round(m / 1440)} hari lalu`;
};

/** Kartu "Hubungkan akun" di halaman Impor. */
export function HubungkanAkun({ onInfo }: { onInfo: (t: string) => void }) {
  const { demo } = useAuth();
  const { ready, gabung, setLog, posts, daily, setPosts, setDaily, setAud, setPeriode, setAudMeta } = useData();
  const [pemilik, setPemilik, siapPemilik] = useLocal<Pemilik>("akun-platform", {});
  /** hasil sinkron yang ditahan karena akunnya beda dengan pemilik data */
  const [tahan, setTahan] = useState<Partial<Record<Prov, { cek: Exclude<HasilCek, { ok: true }>; h: Hasil }>>>({});
  const [st, setSt] = useState<ConnStatus | null>(null);
  const [busy, setBusy] = useState<Partial<Record<Prov, "hubung" | "sinkron" | "putus">>>({});
  const [gagal, setGagal] = useState<string | null>(null);
  const [yakin, setYakin] = useState<Prov | null>(null);
  const q = useSearchParams();
  const router = useRouter();
  const path = usePathname();
  const handled = useRef(false);
  const [info, setInfo] = useState<Partial<Record<Prov, InfoSinkron>>>({});
  useEffect(() => {
    const baca = () => setInfo(infoSinkron());
    baca();
    window.addEventListener("cd-sync-info", baca);
    return () => window.removeEventListener("cd-sync-info", baca);
  }, []);

  const muat = useCallback(() => connStatus().then(setSt, () => setSt({ enabled: {}, connections: {} })), []);

  const nama = (p: Prov) => (p === "tiktok" ? "TikTok" : "Instagram");
  /** Masukkan hasil sinkron ke dashboard dan catat akun pemiliknya. */
  const masukkan = useCallback(
    (p: Prov, h: Hasil, pertama: boolean) => {
      gabung(p, h);
      if (h.akun?.username) setPemilik((x) => ({ ...x, [p]: h.akun }));
      simpanInfo(p, h);
      setInfo(infoSinkron());
      setTahan((t) => ({ ...t, [p]: undefined }));
      setLog((l) => [{ id: uid(), platform: p, file: pertama ? "Akun terhubung" : "Sinkron akun", kind: `${h.akun?.username ? `@${h.akun.username} · ` : ""}${h.ringkas}`, rows: h.posts.length, at: new Date().toLocaleDateString("sv-SE") }, ...l].slice(0, 40));
      onInfo(pertama ? `${nama(p)} terhubung. ${h.ringkas} masuk ke dashboard.` : `Data ${nama(p)} diperbarui: ${h.ringkas}.`);
    },
    [gabung, setPemilik, setLog, onInfo],
  );

  const sinkron = useCallback(
    async (p: Prov, pertama = false, ganti = false) => {
      setBusy((b) => ({ ...b, [p]: "sinkron" }));
      setGagal(null);
      try {
        const h = await tarikData(p);
        const c = cekAkun(p, h.akun, pemilik, posts);
        // akun beda dengan pemilik data: jangan digabung sebelum pengguna memilih
        if (c.ok) masukkan(p, h, pertama);
        else if (ganti && c.jenis === "beda") gantiAkun(p, h);
        else setTahan((t) => ({ ...t, [p]: { cek: c, h } }));
        await muat();
      } catch (e) {
        setGagal(e instanceof Error ? e.message : "Data tidak bisa diambil.");
      } finally {
        setBusy((b) => ({ ...b, [p]: undefined }));
      }
    },
    [pemilik, posts, masukkan, muat], // eslint-disable-line react-hooks/exhaustive-deps
  );

  /** Ganti pemilik data ke akun yang baru tersambung: semua data lama platform ini dihapus dulu. */
  function gantiAkun(p: Prov, h: Hasil) {
    setPosts((l) => l.filter((x) => x.platform !== p));
    setDaily((l) => l.filter((x) => x.platform !== p));
    setAud((x) => ({ ...x, [p]: undefined }));
    setPeriode((l) => l.filter((x) => x.platform !== p));
    setAudMeta((x) => ({ ...x, [p]: undefined }));
    masukkan(p, h, false);
  }
  /** Batal: putuskan akun yang salah, data lama tetap. */
  const batalAkun = async (p: Prov) => {
    setBusy((x) => ({ ...x, [p]: "putus" }));
    try {
      await putuskan(p);
      setTahan((t) => ({ ...t, [p]: undefined }));
      onInfo(`Akun ${nama(p)} yang salah sudah diputuskan. Datamu tidak berubah.`);
      await muat();
    } catch (e) {
      setGagal(e instanceof Error ? e.message : "Gagal memutuskan.");
    } finally {
      setBusy((x) => ({ ...x, [p]: undefined }));
    }
  };
  /** Data lama tercampur beberapa akun: simpan hanya akun yang dipilih sebagai milik pengguna. */
  const pilihPemilik = (p: Prov, username: string) => {
    const r = sisakanAkun(posts, daily, p, username);
    setPosts(() => r.posts);
    setDaily(() => r.daily);
    const baru: Pemilik = { ...pemilik, [p]: pemilik[p] && rapiHandle(pemilik[p]!.username) === rapiHandle(username) ? pemilik[p] : { username } };
    setPemilik(() => baru);
    onInfo(r.dibuang.length ? `Postingan dari ${r.dibuang.map((u) => `@${u}`).join(", ")} sudah dihapus. Data ${nama(p)} sekarang hanya dari @${username}.` : `@${username} disimpan sebagai akun ${nama(p)}-mu.`);
    const t = tahan[p];
    if (t) {
      const c = cekAkun(p, t.h.akun, baru, r.posts);
      if (c.ok) masukkan(p, t.h, false);
      else setTahan((x) => ({ ...x, [p]: { cek: c, h: t.h } }));
    }
  };

  useEffect(() => {
    if (demo) setSt(statusDemo());
    else muat();
  }, [demo, muat]);

  // kembali dari halaman izin TikTok/Instagram
  useEffect(() => {
    if (handled.current || demo || !ready || !siapPemilik) return;
    const ok = q.get("hubung") as Prov | null;
    const no = q.get("hubung_gagal");
    if (!ok && !no) return;
    handled.current = true;
    router.replace(path);
    if (no) setGagal(`${no === "instagram" ? "Instagram" : "TikTok"} belum terhubung. ${q.get("alasan") || "Coba lagi sebentar lagi."}`);
    if (ok === "tiktok" || ok === "instagram") sinkron(ok, true);
  }, [q, demo, ready, siapPemilik, router, path, sinkron]);

  const anyOn = PROV.some(({ p }) => st?.enabled[p]);

  return (
    <Card className="mb-3">
      <CardHead
        title="Hubungkan akun"
        sub={anyOn || !st ? "Login sekali, data ditarik otomatis setiap kamu membuka dashboard. Tanpa file ekspor." : "Segera hadir. Sementara itu, pakai file ekspor di bawah."}
      />
      {gagal && <p role="alert" className="mb-3 rounded-xl border border-line bg-hl-soft px-3 py-2 text-[13px] text-ink">{gagal}</p>}
      <ul className="grid gap-2 sm:grid-cols-2">
        {PROV.map(({ p, label, note }) => {
          const c = st?.connections[p];
          const on = st?.enabled[p];
          const b = busy[p];
          return (
            <li key={p} className="flex flex-col gap-2 rounded-2xl border border-line p-3">
              <div className="flex items-center gap-2.5">
                {c?.avatar ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={c.avatar} alt="" className="h-9 w-9 rounded-full object-cover" referrerPolicy="no-referrer" />
                ) : (
                  <span className="grid h-9 w-9 place-items-center rounded-full text-[13px] font-bold text-white" style={{ background: PLATFORM_COLOR[p] }} aria-hidden>
                    {label[0]}
                  </span>
                )}
                <div className="min-w-0 flex-1">
                  <p className="text-[14px] font-semibold">{c ? `@${c.username}` : label}</p>
                  <p className="text-[12px] text-ink-2">{c ? `${label} · ${c.syncedAt ? `sinkron ${lalu(c.syncedAt)}` : "belum sinkron"}` : note}</p>
                  {c && <KelengkapanRingkas p={p} />}
                </div>
              </div>
              {c && !!info[p]?.kosong.length && (
                <div className="rounded-xl bg-hl-soft px-3 py-2 text-[12.5px] text-ink-2">
                  <p>
                    <b className="text-ink">{`Tidak dikirim ${label} di sinkron terakhir:`}</b> {info[p]!.kosong.join(", ")}.
                  </p>
                  {!!info[p]!.galat.length && (
                    <details className="mt-1">
                      <summary className="cursor-pointer font-semibold text-ink">{`Alasan dari ${label}`}</summary>
                      <ul className="mt-1 list-disc space-y-0.5 pl-4 [overflow-wrap:anywhere]">
                        {info[p]!.galat.map((g) => (
                          <li key={g}>{g}</li>
                        ))}
                      </ul>
                    </details>
                  )}
                </div>
              )}
              <AkunPanel
                label={label}
                koneksi={c?.username}
                pemilik={pemilik[p]?.username}
                dataAkun={akunDiData(posts, p)}
                tahan={tahan[p]?.cek}
                busy={!!b}
                onGanti={() => (tahan[p] ? gantiAkun(p, tahan[p]!.h) : sinkron(p, false, true))}
                onBatal={() => batalAkun(p)}
                onPilih={(u) => pilihPemilik(p, u)}
              />
              <div className="flex flex-wrap gap-2">
                {!st ? (
                  <span className="text-[12.5px] text-ink-2">Memuat…</span>
                ) : c ? (
                  <>
                    <button className={`${btnCls} !px-3 !py-1.5 !text-[12.5px]`} disabled={!!b || !on} onClick={() => (demo ? onInfo(`Akun demo: data ${label} di sini data contoh, jadi tidak perlu disinkron.`) : sinkron(p))}>
                      <Icon name="refresh" className="h-4 w-4 shrink-0" />{b === "sinkron" ? "Mengambil data…" : "Sinkronkan"}
                    </button>
                    <button
                      className={`${btnGhost} !px-3 !py-1.5 !text-[12.5px]`}
                      disabled={!!b}
                      onClick={async () => {
                        if (demo) return onInfo(`Akun demo: ${label} contoh tidak bisa diputuskan.`);
                        if (yakin !== p) {
                          setYakin(p);
                          setTimeout(() => setYakin(null), 4000);
                          return;
                        }
                        setYakin(null);
                        setBusy((x) => ({ ...x, [p]: "putus" }));
                        try {
                          await putuskan(p);
                          onInfo(`${label} diputuskan. Data yang sudah masuk tetap ada; hapus di "Data tersimpan" kalau mau.`);
                          await muat();
                        } catch (e) {
                          setGagal(e instanceof Error ? e.message : "Gagal memutuskan.");
                        } finally {
                          setBusy((x) => ({ ...x, [p]: undefined }));
                        }
                      }}
                    >
                      {yakin === p ? "Yakin putuskan?" : "Putuskan"}
                    </button>
                  </>
                ) : on ? (
                  <button
                    className={`${btnCls} !px-3 !py-1.5 !text-[12.5px]`}
                    disabled={!!b}
                    onClick={async () => {
                      setBusy((x) => ({ ...x, [p]: "hubung" }));
                      setGagal(null);
                      try {
                        await mulaiHubung(p);
                      } catch (e) {
                        setGagal(e instanceof Error ? e.message : "Tidak bisa membuka halaman login.");
                        setBusy((x) => ({ ...x, [p]: undefined }));
                      }
                    }}
                  >
                    <Icon name="link" className="h-4 w-4 shrink-0" />{b === "hubung" ? "Membuka…" : `Hubungkan ${label}`}
                  </button>
                ) : (
                  <span className="rounded-lg bg-hl-soft px-2.5 py-1 text-[12px] font-semibold text-ink-2">Segera hadir</span>
                )}
                {st && !c && on && (
                  <p className="w-full text-[12px] text-ink-2">Cek nama akun di halaman izin {label}. Kalau yang muncul akun orang lain, keluar dulu dari {label} di browser ini.</p>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}

/** Peringatan kalau akun TikTok/Instagram yang tersambung bukan pemilik data, atau data lama tercampur beberapa akun. */
function AkunPanel(props: {
  label: string;
  koneksi?: string;
  pemilik?: string;
  dataAkun: { username: string; n: number }[];
  tahan?: Exclude<HasilCek, { ok: true }>;
  busy: boolean;
  onGanti: () => void;
  onBatal: () => void;
  onPilih: (username: string) => void;
}) {
  const { label, koneksi, pemilik, dataAkun, tahan, busy } = props;
  const kecil = "!px-3 !py-1.5 !text-[12.5px]";
  const kotak = "rounded-xl border border-line bg-hl-soft px-3 py-2.5 text-[12.5px] text-ink";
  const campur = tahan?.jenis === "campur" || (!pemilik && dataAkun.length > 1);
  if (campur) {
    const daftar = dataAkun.length ? dataAkun : (tahan?.jenis === "campur" ? tahan.akun.map((username) => ({ username, n: 0 })) : []);
    return (
      <div role="alert" className={kotak}>
        <p><b>Data {label} di dashboard ini tercampur dari {daftar.length} akun.</b> Pilih akun milikmu. Postingan dari akun lain akan dihapus dari dashboard ini.</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {daftar.map((a) => (
            <button key={a.username} type="button" className={`${btnGhost} ${kecil}`} disabled={busy} onClick={() => props.onPilih(a.username)}>
              Milikku: @{a.username}{a.n ? ` (${a.n} postingan)` : ""}
            </button>
          ))}
        </div>
      </div>
    );
  }
  const baru = tahan?.jenis === "beda" ? tahan.baru.username : koneksi && pemilik && rapiHandle(koneksi) !== rapiHandle(pemilik) ? koneksi : null;
  const lama = tahan?.jenis === "beda" ? tahan.lama.username : pemilik;
  if (baru && lama) {
    return (
      <div role="alert" className={kotak}>
        <p>
          <b>Akun {label} yang tersambung (@{baru}) bukan pemilik data di dashboard ini (@{lama}).</b> Datanya belum dimasukkan supaya tidak tercampur.
          Kalau salah akun, putuskan lalu keluar dulu dari {label} di browser ini sebelum menghubungkan lagi.
        </p>
        <div className="mt-2 flex flex-wrap gap-2">
          <button type="button" className={`${btnGhost} ${kecil}`} disabled={busy} onClick={props.onBatal}>Salah akun, putuskan @{baru}</button>
          <button type="button" className={`${btnGhost} ${kecil}`} disabled={busy} onClick={props.onGanti}>Ganti ke @{baru} (data {label} @{lama} dihapus)</button>
        </div>
      </div>
    );
  }
  const lain = pemilik ? dataAkun.filter((a) => a.username !== rapiHandle(pemilik)) : [];
  if (lain.length) {
    return (
      <div role="alert" className={kotak}>
        <p><b>Ada postingan dari akun {label} lain:</b> {lain.map((a) => `@${a.username} (${a.n})`).join(", ")}. Akun {label}-mu: @{pemilik}.</p>
        <button type="button" className={`${btnGhost} ${kecil} mt-2`} disabled={busy} onClick={() => props.onPilih(pemilik!)}>Hapus postingan akun lain</button>
      </div>
    );
  }
  return null;
}

/** Sinkron diam-diam saat dashboard dibuka (maks. sekali per 6 jam per akun, kecuali ada data baru yang bisa ditarik). */
let autoDone = false;
export function AutoSync() {
  const { demo } = useAuth();
  const { ready, gabung, posts } = useData();
  const [pemilik, setPemilik, siapPemilik] = useLocal<Pemilik>("akun-platform", {});
  useEffect(() => {
    if (demo || !ready || !siapPemilik || autoDone) return;
    autoDone = true;
    if (new URLSearchParams(window.location.search).has("hubung")) return;
    connStatus()
      .then(async (s) => {
        for (const p of ["tiktok", "instagram"] as Prov[]) {
          const c = s.connections[p];
          if (!c || !s.enabled[p]) continue;
          const baru = (infoSinkron()[p]?.v ?? 0) < VERSI_SINKRON[p];
          if (!baru && c.syncedAt && Date.now() - new Date(c.syncedAt).getTime() < 6 * 3600 * 1000) continue;
          try {
            const h = await tarikData(p);
            // akun beda dengan pemilik data: lewati, pengguna memilih sendiri di halaman Impor data
            if (!cekAkun(p, h.akun, pemilik, posts).ok) continue;
            gabung(p, h);
            if (h.akun?.username) setPemilik((x) => ({ ...x, [p]: h.akun }));
            simpanInfo(p, h);
            window.dispatchEvent(new Event("cd-sync-info"));
          } catch {}
        }
      })
      .catch(() => {});
  }, [demo, ready, siapPemilik, gabung]); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}
