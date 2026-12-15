"use client";
import { lokal } from "@/lib/lokal";
import { useMataUang } from "../shell/UangProvider";
import { Card, CardHead } from "../ui/Card";
import { KURS_CADANGAN, MATA_UANG } from "@/lib/uang";

const rp = new Intl.NumberFormat("id-ID");

export function PilihMataUang() {
  const { kode, setKode, kurs } = useMataUang();
  const k = kurs?.idrPer ?? KURS_CADANGAN;
  const tanggal = kurs?.tanggal ? new Date(kurs.tanggal).toLocaleDateString(lokal(), { day: "numeric", month: "long", year: "numeric" }) : "";
  return (
    <Card>
      <CardHead title="Mata uang" sub="Untuk harga, invoice, rate card, dan media kit" />
      <div role="radiogroup" aria-label="Mata uang" className="grid gap-2 sm:grid-cols-3">
        {MATA_UANG.map((m) => (
          <label key={m.v} className={`flex cursor-pointer items-center gap-2.5 rounded-xl border p-3 ${kode === m.v ? "border-accent bg-accent-soft" : "border-line hover:bg-hl-soft"}`}>
            <input type="radio" name="mata-uang" className="h-4 w-4 accent-[var(--accent)]" checked={kode === m.v} onChange={() => setKode(m.v)} />
            <span>
              <span className="block text-[14px] font-semibold">{m.label}</span>
              <span className="tnum block text-[12px] text-ink-2">{m.ket}</span>
            </span>
          </label>
        ))}
      </div>
      <p className="mt-3 text-[12.5px] text-ink-2">
        Kurs: <b className="tnum text-ink">1 USD = Rp{rp.format(k.USD)}</b> · <b className="tnum text-ink">1 MYR = Rp{rp.format(k.MYR)}</b>
        {tanggal ? ` · per ${tanggal} (${kurs?.sumber})` : " · perkiraan, kurs terbaru belum termuat"}
      </p>
      <p className="mt-1.5 text-[12.5px] text-ink-2">Nominal yang sudah kamu isi tidak hilang nilainya. Rp10.000.000 akan tampil sekitar ${rp.format(Math.round(10_000_000 / k.USD))} saat memilih dolar, bukan $10.000.000.</p>
    </Card>
  );
}
