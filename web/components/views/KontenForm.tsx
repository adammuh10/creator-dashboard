"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Field, Modal, btnCls, btnGhost, inputCls } from "../ui/Modal";
import { Sampul } from "../ui/Sampul";
import { Icon } from "../ui/Icon";
import { Segmented } from "../ui/Segmented";
import { addDays, tgl, TODAY, type Deal } from "@/lib/cuan";
import { compact, pct } from "@/lib/format";
import { engagement } from "@/lib/data";
import { PLATFORM_LABEL, PLATFORMS } from "@/lib/platforms";
import { uid } from "@/lib/store";
import { ALUR, checklistAwal, postDariLink, type Alur, type Konten, type Prioritas } from "@/lib/tugas";
import type { Format, Platform, Post } from "@/lib/types";

const FORMAT: Record<Platform, Format[]> = {
  tiktok: ["Video", "Carousel", "Foto"],
  instagram: ["Reels", "Carousel", "Foto"],
  youtube: ["Shorts", "Video panjang"],
  facebook: ["Video", "Reels", "Foto"],
};
const BATAS: Record<Platform, number> = { tiktok: 4000, instagram: 2200, youtube: 5000, facebook: 5000 };
const PRIO: { v: Prioritas; l: string; c: string }[] = [
  { v: "rendah", l: "Rendah", c: "var(--c4)" },
  { v: "sedang", l: "Sedang", c: "var(--c3)" },
  { v: "tinggi", l: "Tinggi", c: "var(--c2)" },
];
export const warnaPrio = (p?: Prioritas) => PRIO.find((x) => x.v === p)?.c ?? "var(--c4)";

/** Perkecil gambar di browser (maks 360 px, JPEG) supaya tersimpan ringan di akun. */
async function kecilkan(file: File, maxW = 360) {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const s = Math.min(1, maxW / img.naturalWidth);
    const c = document.createElement("canvas");
    c.width = Math.round(img.naturalWidth * s);
    c.height = Math.round(img.naturalHeight * s);
    c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL("image/jpeg", 0.72);
  } finally {
    URL.revokeObjectURL(url);
  }
}

const kosong = (date?: string): Konten => ({ id: "", title: "", platform: "tiktok", format: "Video", date: date ?? addDays(TODAY, 4), stage: 0, alur: "daily", prioritas: "sedang", checklist: checklistAwal("Video") });

/** Form lengkap untuk membuat atau mengubah konten. */
export function KontenForm({
  open,
  onClose,
  onSave,
  onDelete,
  awal,
  pilarList,
  saranJam,
  deals = [],
  posts = [],
}: {
  open: boolean;
  onClose: () => void;
  onSave: (k: Konten) => void;
  onDelete?: (id: string) => void;
  awal?: Konten | null;
  pilarList: string[];
  saranJam?: string;
  deals?: Deal[];
  posts?: Post[];
}) {
  const [k, setK] = useState<Konten>(awal ?? kosong());
  const [cekBaru, setCekBaru] = useState("");
  const [fuBaru, setFuBaru] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const file = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (open) {
      setK(awal ?? kosong());
      setErr(null);
      setFuBaru("");
    }
  }, [open, awal]);
  const set = <K extends keyof Konten>(f: K, v: Konten[K]) => setK((x) => ({ ...x, [f]: v }));
  const cek = k.checklist ?? [];
  const selesai = cek.filter((c) => c.ok).length;
  const edit = !!awal?.id;
  const alur: Alur = k.alur ?? "daily";
  const langkah = ALUR[alur];
  const post = postDariLink(posts, k.link);
  const tambahFu = () => {
    if (!fuBaru.trim()) return;
    set("fu", [...(k.fu ?? []), { id: uid(), tgl: TODAY, teks: fuBaru.trim() }]);
    setFuBaru("");
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={edit ? "Ubah konten" : "Konten baru"}
      wide
      footer={
        <>
          <button className={btnCls} type="submit" form="form-konten">{edit ? "Simpan perubahan" : "Simpan konten"}</button>
          {edit && onDelete && (
            <button
              type="button"
              className={btnGhost}
              onClick={() => {
                if (confirm(`Hapus "${k.title}"?`)) {
                  onDelete(k.id);
                  onClose();
                }
              }}
            >
              Hapus
            </button>
          )}
        </>
      }
    >
      <form
        id="form-konten"
        onSubmit={(e) => {
          e.preventDefault();
          if (!k.title.trim()) return setErr("Judul wajib diisi.");
          if (alur === "endorse" && !k.brand?.trim()) return setErr("Isi nama brand untuk konten endorse.");
          if (fuBaru.trim()) k.fu = [...(k.fu ?? []), { id: uid(), tgl: TODAY, teks: fuBaru.trim() }];
          onSave({ ...k, id: k.id || uid(), title: k.title.trim() });
          onClose();
        }}
      >
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <Segmented<Alur>
            label="Jenis konten"
            value={alur}
            onChange={(v) => setK((x) => ({ ...x, alur: v, stage: Math.min(x.stage, ALUR[v].length - 1), menunggu: false, sejak: undefined, tenggat: undefined }))}
            options={[{ value: "daily", label: "Konten harian" }, { value: "endorse", label: "Endorse" }]}
          />
          <p className="text-[12px] text-ink-2">{alur === "endorse" ? "Alur kerja sama: rate card → invoice → storyline → draft → posting → pelunasan → insight." : "Rencana → rekam → edit → posting."}</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-[170px_1fr]">
          {/* sampul + prioritas */}
          <div className="space-y-3">
            <div>
              <span className="mb-1 block text-[12px] font-medium text-ink-2">Sampul / thumbnail</span>
              <button type="button" onClick={() => file.current?.click()} className="group relative block w-full max-w-[170px]" aria-label="Pilih gambar sampul">
                <Sampul p={{ title: k.title || "Judul kontenmu", topic: k.pilar || k.title || "x", format: k.format ?? "Video", platform: k.platform, cover: k.sampul }} className="aspect-[4/5] rounded-2xl" />
                <span className="absolute inset-x-2 bottom-2 rounded-lg bg-black/60 py-1 text-center text-[11.5px] font-semibold text-white opacity-90 group-hover:opacity-100">
                  {k.sampul ? "Ganti gambar" : "Upload gambar"}
                </span>
              </button>
              <input
                ref={file}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={async (e) => {
                  const f = e.target.files?.[0];
                  e.target.value = "";
                  if (!f) return;
                  try {
                    set("sampul", await kecilkan(f));
                    setErr(null);
                  } catch {
                    setErr("Gambar tidak bisa dibaca. Coba JPG atau PNG.");
                  }
                }}
              />
              {k.sampul && (
                <button type="button" onClick={() => set("sampul", undefined)} className="mt-1 text-[12px] font-semibold text-link">
                  Hapus gambar
                </button>
              )}
              {!k.sampul && <p className="mt-1 text-[11px] text-ink-2">Tanpa gambar, sampul dibuat dari judul.</p>}
            </div>
            <div>
              <span className="mb-1 block text-[12px] font-medium text-ink-2">Prioritas</span>
              <div className="flex gap-1.5" role="radiogroup" aria-label="Prioritas">
                {PRIO.map((p) => (
                  <button
                    key={p.v}
                    type="button"
                    role="radio"
                    aria-checked={k.prioritas === p.v}
                    onClick={() => set("prioritas", p.v)}
                    className={`flex-1 rounded-lg border px-1 py-1.5 text-[12px] font-semibold ${k.prioritas === p.v ? "border-ink" : "border-line text-ink-2"}`}
                  >
                    <span className="mr-1 inline-block h-2 w-2 rounded-full" style={{ background: p.c }} />
                    {p.l}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* identitas */}
          <div className="space-y-3">
            <Field label="Judul *">
              <input className={inputCls} value={k.title} onChange={(e) => set("title", e.target.value)} placeholder="mis. Hair oil part 8" autoFocus={!edit} />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Platform">
                <select
                  className={inputCls}
                  value={k.platform}
                  onChange={(e) => {
                    const pf = e.target.value as Platform;
                    setK((x) => ({ ...x, platform: pf, format: FORMAT[pf].includes(x.format as Format) ? x.format : FORMAT[pf][0] }));
                  }}
                >
                  {PLATFORMS.map((p) => <option key={p} value={p}>{PLATFORM_LABEL[p]}</option>)}
                </select>
              </Field>
              <Field label="Format">
                <select
                  className={inputCls}
                  value={k.format}
                  onChange={(e) => {
                    const f = e.target.value as Format;
                    // checklist ikut format kalau belum ada yang dicentang
                    setK((x) => ({ ...x, format: f, checklist: (x.checklist ?? []).some((c) => c.ok) ? x.checklist : checklistAwal(f) }));
                  }}
                >
                  {FORMAT[k.platform].map((f) => <option key={f}>{f}</option>)}
                </select>
              </Field>
              <Field label="Tanggal posting">
                <input type="date" className={inputCls} value={k.date} onChange={(e) => set("date", e.target.value)} />
              </Field>
              <Field label="Jam unggah">
                <input type="time" className={inputCls} value={k.jam ?? ""} onChange={(e) => set("jam", e.target.value || undefined)} />
              </Field>
            </div>
            {saranJam && <p className="-mt-1 text-[11.5px] text-ink-2">Saran dari datamu: {saranJam}</p>}
            <div className="grid grid-cols-2 gap-3">
              <Field label="Pilar / seri">
                <input className={inputCls} list="pilar-list" value={k.pilar ?? ""} onChange={(e) => set("pilar", e.target.value || undefined)} placeholder="mis. Seri hair oil" />
                <datalist id="pilar-list">{pilarList.map((p) => <option key={p} value={p} />)}</datalist>
              </Field>
              {alur === "endorse" && (
                <Field label="Brand *">
                  <input className={inputCls} list="brand-list" value={k.brand ?? ""} onChange={(e) => set("brand", e.target.value || undefined)} placeholder="mis. Kopi Kerja" />
                  <datalist id="brand-list">{Array.from(new Set(deals.map((d) => d.brand))).map((b) => <option key={b} value={b} />)}</datalist>
                </Field>
              )}
            </div>
            {alur === "endorse" && (
              <Field label="Kerja sama di menu Cuan">
                <select
                  className={inputCls}
                  value={k.dealId ?? ""}
                  onChange={(e) => {
                    const d = deals.find((x) => x.id === e.target.value);
                    setK((x) => ({ ...x, dealId: d?.id, brand: d ? d.brand : x.brand, date: d ? d.postDate : x.date }));
                  }}
                >
                  <option value="">Belum dihubungkan (brand masih nego)</option>
                  {deals.map((d) => (
                    <option key={d.id} value={d.id}>{d.brand} · {d.items.map((i) => i.desc).join(", ")} · posting {tgl(d.postDate)}</option>
                  ))}
                </select>
              </Field>
            )}
          </div>
        </div>

        {/* progres langkah */}
        <div className="mt-4 rounded-2xl border border-line p-3">
          <div className="mb-2 flex items-center justify-between gap-2">
            <span className="text-[12.5px] font-semibold">Progres</span>
            {alur === "endorse" && k.dealId ? (
              <Link href={`/cuan?deal=${k.dealId}`} className="text-[12px] font-semibold text-link">Invoice di Cuan →</Link>
            ) : (
              <span className="text-[11.5px] text-ink-2">Ketuk langkah untuk memindah</span>
            )}
          </div>
          <ol className="flex flex-wrap gap-1.5">
            {[...langkah.map((l) => l.nama), "Beres"].map((nama, i) => {
              const now = i === k.stage;
              const done = i < k.stage;
              return (
                <li key={nama}>
                  <button
                    type="button"
                    onClick={() => setK((x) => ({ ...x, stage: i, menunggu: false, sejak: undefined, tenggat: undefined }))}
                    className={`flex items-center gap-1 rounded-full border px-2.5 py-1 text-[12px] font-semibold ${now ? "border-transparent bg-[var(--btn)] text-[var(--on-btn)]" : done ? "border-line bg-hl-soft text-ink-2" : "border-line text-ink-2"}`}
                  >
                    {done && <span aria-hidden>✓</span>}
                    {nama}
                    {now && k.menunggu && <span className="opacity-80">· menunggu brand</span>}
                  </button>
                </li>
              );
            })}
          </ol>
        </div>

        {/* catatan follow up */}
        <div className="mt-3 rounded-2xl border border-line p-3">
          <p className="mb-2 flex items-center gap-1.5 text-[12.5px] font-semibold"><Icon name="chat" className="h-4 w-4" />Catatan & follow up</p>
          {(k.fu ?? []).length > 0 && (
            <ul className="mb-2 max-h-44 space-y-1.5 overflow-y-auto">
              {(k.fu ?? []).map((c) => (
                <li key={c.id} className="group flex gap-2 rounded-xl bg-hl-soft px-2.5 py-1.5 text-[12.5px]">
                  <span className="tnum shrink-0 text-ink-2">{tgl(c.tgl).replace(` ${TODAY.slice(0, 4)}`, "")}</span>
                  <span className="min-w-0 flex-1">{c.teks}</span>
                  <button type="button" onClick={() => set("fu", (k.fu ?? []).filter((x) => x.id !== c.id))} className="px-1 text-ink-2 opacity-50 hover:opacity-100" aria-label="Hapus catatan">✕</button>
                </li>
              ))}
            </ul>
          )}
          <div className="flex gap-2">
            <input
              className={inputCls}
              value={fuBaru}
              onChange={(e) => setFuBaru(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  tambahFu();
                }
              }}
              placeholder={alur === "endorse" ? "mis. Sudah chat PIC di WA, dibalas besok" : "Tulis catatan, lalu Enter"}
            />
            <button type="button" className={btnGhost} onClick={tambahFu}>Catat</button>
          </div>
        </div>

        {/* link postingan → data postingan */}
        <div className="mt-3">
          <Field label="Link postingan (isi setelah posting)">
            <input type="url" className={inputCls} value={k.link ?? ""} onChange={(e) => set("link", e.target.value || undefined)} placeholder="https://www.tiktok.com/@kamu/video/…" />
          </Field>
          {k.link && (
            post ? (
              <div className="mt-2 grid grid-cols-4 gap-2 rounded-2xl bg-hl-soft p-2.5 text-center">
                {[["Views", compact(post.views)], ["Suka", compact(post.likes)], ["Komentar", compact(post.comments)], ["ER", pct(engagement(post))]].map(([l, v]) => (
                  <div key={l}>
                    <p className="tnum text-[15px] font-bold">{v}</p>
                    <p className="text-[11px] text-ink-2">{l}</p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="mt-1 text-[11.5px] text-ink-2">Angka views & suka muncul di sini setelah data akun disinkronkan dan postingan ini terbaca.</p>
            )
          )}
        </div>

        {/* isi */}
        <div className="mt-4 space-y-3">
          <Field label={`Hook 3 detik pertama (${(k.hook ?? "").length}/100)`}>
            <input className={inputCls} maxLength={100} value={k.hook ?? ""} onChange={(e) => set("hook", e.target.value || undefined)} placeholder="Kalimat pembuka yang bikin orang berhenti scroll" />
          </Field>
          <Field label="Ide & alur">
            <textarea className={`${inputCls} min-h-[72px]`} value={k.deskripsi ?? ""} onChange={(e) => set("deskripsi", e.target.value || undefined)} placeholder="Poin-poin isi, urutan adegan, pesan brand…" />
          </Field>
          <Field label={`Naskah / caption (${(k.naskah ?? "").length}/${BATAS[k.platform]})`}>
            <textarea className={`${inputCls} min-h-[88px]`} maxLength={BATAS[k.platform]} value={k.naskah ?? ""} onChange={(e) => set("naskah", e.target.value || undefined)} placeholder="Tulis caption lengkap dengan hashtag" />
          </Field>
          <Field label="Link referensi / inspirasi">
            <input type="url" className={inputCls} value={k.referensi ?? ""} onChange={(e) => set("referensi", e.target.value || undefined)} placeholder="https://…" />
          </Field>

          <div>
            <div className="mb-1 flex items-center justify-between">
              <span className="text-[12px] font-medium text-ink-2">Checklist</span>
              <span className="tnum text-[12px] font-semibold">{selesai}/{cek.length}</span>
            </div>
            <div className="mb-2 h-1.5 overflow-hidden rounded-full bg-[var(--grid)]">
              <div className="h-full rounded-full bg-[var(--c1)] transition-all" style={{ width: `${cek.length ? (selesai / cek.length) * 100 : 0}%` }} />
            </div>
            <ul className="space-y-1">
              {cek.map((c) => (
                <li key={c.id} className="group flex items-center gap-2 rounded-lg px-1 py-1 hover:bg-hl-soft">
                  <input type="checkbox" className="h-4 w-4 accent-[var(--c1)]" checked={c.ok} onChange={() => set("checklist", cek.map((x) => (x.id === c.id ? { ...x, ok: !x.ok } : x)))} aria-label={c.teks} />
                  <span className={`flex-1 text-[13.5px] ${c.ok ? "text-ink-2 line-through" : ""}`}>{c.teks}</span>
                  <button type="button" onClick={() => set("checklist", cek.filter((x) => x.id !== c.id))} className="px-1 text-[12px] text-ink-2 opacity-60 hover:opacity-100" aria-label={`Hapus ${c.teks}`}>✕</button>
                </li>
              ))}
            </ul>
            <div className="mt-1.5 flex gap-2">
              <input
                className={inputCls}
                value={cekBaru}
                onChange={(e) => setCekBaru(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    if (cekBaru.trim()) set("checklist", [...cek, { id: uid(), teks: cekBaru.trim(), ok: false }]);
                    setCekBaru("");
                  }
                }}
                placeholder="Tambah langkah, lalu Enter"
              />
              <button type="button" className={btnGhost} onClick={() => { if (cekBaru.trim()) set("checklist", [...cek, { id: uid(), teks: cekBaru.trim(), ok: false }]); setCekBaru(""); }}>
                Tambah
              </button>
            </div>
          </div>

          <Field label="Catatan">
            <textarea className={`${inputCls} min-h-[56px]`} value={k.catatan ?? ""} onChange={(e) => set("catatan", e.target.value || undefined)} placeholder="Lokasi, properti, outfit, jadwal rekam…" />
          </Field>
        </div>

        {err && <p className="mt-3 rounded-xl border border-line p-2.5 text-[13px]" role="alert">{err}</p>}
        {!edit && <p className="mt-2 text-[12px] text-ink-2">{alur === "endorse" ? "Tenggat tiap langkah dihitung dari tanggal posting: rate card H-14, storyline H-10, take H-6, draft H-4, kirim draft H-3." : "Tenggat tiap langkah dihitung mundur dari tanggal posting: rencana H-3, rekam H-2, edit H-1."}</p>}
      </form>
    </Modal>
  );
}
