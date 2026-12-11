"use client";
import { Icon } from "../ui/Icon";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { Card, CardHead } from "../ui/Card";
import { btnCls, btnGhost } from "../ui/Modal";
import { useAuth } from "@/lib/auth";
import { VERSI_SINKRON, connStatus, infoSinkron, mulaiHubung, putuskan, simpanInfo, tarikData, type ConnStatus, type InfoSinkron, type Prov } from "@/lib/connect";
import { useData } from "@/lib/data-context";
import { PLATFORM_COLOR } from "@/lib/platforms";
import { uid } from "@/lib/store";
import { KelengkapanRingkas } from "./Kelengkapan";

const PROV: { p: Prov; label: string; note: string }[] = [
  { p: "tiktok", label: "TikTok", note: "Followers, likes, serta views, suka, komentar, dan bagikan tiap video." },
  { p: "instagram", label: "Instagram", note: "Khusus akun Kreator atau Bisnis. Views per hari, total 7, 14, 30, 60, 90 hari, kunjungan profil, follow/unfollow, umur, gender, kota, jam aktif." },
];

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
  const { gabung, setLog } = useData();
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

  const sinkron = useCallback(
    async (p: Prov, pertama = false) => {
      setBusy((b) => ({ ...b, [p]: "sinkron" }));
      setGagal(null);
      try {
        const h = await tarikData(p);
        gabung(p, h);
        simpanInfo(p, h);
        setInfo(infoSinkron());
        setLog((l) => [{ id: uid(), platform: p, file: pertama ? "Akun terhubung" : "Sinkron akun", kind: h.ringkas, rows: h.posts.length, at: new Date().toLocaleDateString("sv-SE") }, ...l].slice(0, 40));
        onInfo(pertama ? `${p === "tiktok" ? "TikTok" : "Instagram"} terhubung. ${h.ringkas} masuk ke dashboard.` : `Data ${p === "tiktok" ? "TikTok" : "Instagram"} diperbarui: ${h.ringkas}.`);
        await muat();
      } catch (e) {
        setGagal(e instanceof Error ? e.message : "Data tidak bisa diambil.");
      } finally {
        setBusy((b) => ({ ...b, [p]: undefined }));
      }
    },
    [gabung, setLog, onInfo, muat],
  );

  useEffect(() => {
    if (demo) return;
    muat();
  }, [demo, muat]);

  // kembali dari halaman izin TikTok/Instagram
  useEffect(() => {
    if (handled.current || demo) return;
    const ok = q.get("hubung") as Prov | null;
    const no = q.get("hubung_gagal");
    if (!ok && !no) return;
    handled.current = true;
    router.replace(path);
    if (no) setGagal(`${no === "instagram" ? "Instagram" : "TikTok"} belum terhubung. ${q.get("alasan") || "Coba lagi sebentar lagi."}`);
    if (ok === "tiktok" || ok === "instagram") sinkron(ok, true);
  }, [q, demo, router, path, sinkron]);

  if (demo) return null;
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
                  <p className="text-[12px] text-ink-2">{c ? `${label} · sinkron ${lalu(c.syncedAt)}` : note}</p>
                  {c && <KelengkapanRingkas p={p} />}
                </div>
              </div>
              {c && !!info[p]?.kosong.length && (
                <div className="rounded-xl bg-hl-soft px-3 py-2 text-[12.5px] text-ink-2">
                  <p>
                    <b className="text-ink">Tidak dikirim {label} di sinkron terakhir:</b> {info[p]!.kosong.join(", ")}.
                  </p>
                  {!!info[p]!.galat.length && (
                    <details className="mt-1">
                      <summary className="cursor-pointer font-semibold text-ink">Alasan dari {label}</summary>
                      <ul className="mt-1 list-disc space-y-0.5 pl-4 [overflow-wrap:anywhere]">
                        {info[p]!.galat.map((g) => (
                          <li key={g}>{g}</li>
                        ))}
                      </ul>
                    </details>
                  )}
                </div>
              )}
              <div className="flex flex-wrap gap-2">
                {!st ? (
                  <span className="text-[12.5px] text-ink-2">Memuat…</span>
                ) : c ? (
                  <>
                    <button className={`${btnCls} !px-3 !py-1.5 !text-[12.5px]`} disabled={!!b || !on} onClick={() => sinkron(p)}>
                      <Icon name="refresh" className="h-4 w-4 shrink-0" />{b === "sinkron" ? "Mengambil data…" : "Sinkronkan"}
                    </button>
                    <button
                      className={`${btnGhost} !px-3 !py-1.5 !text-[12.5px]`}
                      disabled={!!b}
                      onClick={async () => {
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
              </div>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}

/** Sinkron diam-diam saat dashboard dibuka (maks. sekali per 6 jam per akun, kecuali ada data baru yang bisa ditarik). */
let autoDone = false;
export function AutoSync() {
  const { demo } = useAuth();
  const { ready, gabung } = useData();
  useEffect(() => {
    if (demo || !ready || autoDone) return;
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
            gabung(p, h);
            simpanInfo(p, h);
            window.dispatchEvent(new Event("cd-sync-info"));
          } catch {}
        }
      })
      .catch(() => {});
  }, [demo, ready, gabung]);
  return null;
}
