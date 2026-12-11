"use client";
import { useState, type ReactNode } from "react";
import { Card, CardHead } from "../ui/Card";
import { Segmented } from "../ui/Segmented";
import { heatStyle, NumBar } from "../ui/Tabel";
import { num } from "@/lib/format";

type Sel = string | number | { v: number; t: string };
export type TabelProps = {
  columns: string[];
  rows: Sel[][];
  /** bar: bar tipis per kolom angka; heat: warna sel makin pekat makin besar. */
  mode?: "bar" | "heat";
  /** Tambah baris total di bawah. */
  total?: boolean;
  /** Warna bar per kolom (indeks kolom). */
  warna?: (string | undefined)[];
};
const nilai = (c: Sel) => (typeof c === "object" ? c.v : typeof c === "number" ? c : NaN);
const teks = (c: Sel) => (typeof c === "object" ? c.t : typeof c === "number" ? num(c) : c);

/** Tabel data untuk tampilan "Tabel" di kartu grafik. */
export function TabelData({ table }: { table: TabelProps }) {
  const { columns, rows, mode = "bar", total, warna = [] } = table;
  const angka = columns.map((_, i) => i > 0 && rows.some((r) => !Number.isNaN(nilai(r[i]))));
  const maks = columns.map((_, i) => (angka[i] ? Math.max(0, ...rows.map((r) => nilai(r[i])).filter((x) => !Number.isNaN(x))) : 0));
  const maksAll = Math.max(0, ...maks);
  const lebar = angka.filter(Boolean).length <= 2 ? 160 : 64;
  return (
    <div className="-mx-4 max-h-80 overflow-auto sm:-mx-5">
      <table className={`tbl ${mode === "heat" ? "rapat" : ""}`}>
        <thead>
          <tr>
            {columns.map((c, i) => (
              <th key={c} className={`${i === 0 ? "pin" : angka[i] ? "num" : ""} ${mode === "heat" && i ? "!text-center" : ""}`}>{c}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, ri) => (
            <tr key={ri}>
              {r.map((c, i) => {
                const v = nilai(c);
                if (i === 0) return <td key={i} className="pin whitespace-nowrap font-medium">{teks(c)}</td>;
                if (!angka[i] || Number.isNaN(v)) return <td key={i} className="num text-ink-2">{teks(c)}</td>;
                if (mode === "heat") return <td key={i} className="heat"><span style={heatStyle(v, maksAll)}>{teks(c)}</span></td>;
                return (
                  <td key={i} className="num">
                    <NumBar v={v} max={maks[i]} warna={warna[i]} puncak={v === maks[i] && v > 0} lebar={lebar}>{teks(c)}</NumBar>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
        {total && (
          <tfoot>
            <tr>
              {columns.map((_, i) => (
                <td key={i} className={i === 0 ? "pin" : "num"}>{i === 0 ? "Total" : angka[i] ? num(rows.reduce((a, r) => a + (nilai(r[i]) || 0), 0)) : ""}</td>
              ))}
            </tr>
          </tfoot>
        )}
      </table>
    </div>
  );
}

/** Kartu grafik dengan pilihan Grafik / Tabel (supaya angka bisa dibaca tanpa warna). */
export function ChartCard({
  title,
  sub,
  table,
  children,
  className = "",
  right,
  bawah,
}: {
  title: string;
  sub?: string;
  table?: TabelProps;
  children: ReactNode;
  className?: string;
  right?: ReactNode;
  /** tampil di bawah grafik maupun tabel */
  bawah?: ReactNode;
}) {
  const [view, setView] = useState<"g" | "t">("g");
  return (
    <Card className={className}>
      <CardHead
        title={title}
        sub={sub}
        right={
          <div className="flex flex-wrap items-center gap-2">
            {right}
            {table && (
              <span className="no-pdf">
              <Segmented
                size="sm"
                label={`Tampilan ${title}`}
                value={view}
                onChange={setView}
                options={[
                  { value: "g", label: "Grafik" },
                  { value: "t", label: "Tabel" },
                ]}
              />
              </span>
            )}
          </div>
        }
      />
      {view === "g" || !table ? (
        children
      ) : (
        <TabelData table={table} />
      )}
      {bawah}
    </Card>
  );
}
