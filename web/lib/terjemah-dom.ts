// Penerjemah tampilan: saat bahasa English dipilih, teks Indonesia di layar diganti memakai kamus.
// Kunci kamus = teks Indonesia persis seperti di kode; {0}, {1} = nilai yang berubah (angka, nama, tanggal).
// Hanya tampilan yang diganti (nodeValue dan atribut placeholder/title/aria-label/alt); data dan logika tidak tersentuh.
// Isi buatan pengguna (caption, catatan) tidak diterjemahkan kecuali kebetulan sama persis dengan kunci kamus.

export type Kamus = Record<string, string>;
type Pola = { re: RegExp; urut: number[]; en: string; kunci: string; huruf: number };

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
/** Nilai yang aman disisipkan ke pola pendek: angka, persen, tanggal pendek. */
const ANGKA = /^[−\-+]?[\d.,:]+(?:\s?[–-]\s?[\d.,:]+)?\s?(%|rb|jt|K|M|x|×|dtk|mnt)?$/;

const BULAN: Record<string, string> = { Mei: "May", Agu: "Aug", Okt: "Oct", Des: "Dec", Januari: "January", Februari: "February", Maret: "March", April: "April", Juni: "June", Juli: "July", Agustus: "August", September: "September", Oktober: "October", November: "November", Desember: "December" };
const HARI: Record<string, string> = { Senin: "Monday", Selasa: "Tuesday", Rabu: "Wednesday", Kamis: "Thursday", Jumat: "Friday", Sabtu: "Saturday", Minggu: "Sunday", Sen: "Mon", Sel: "Tue", Rab: "Wed", Kam: "Thu", Jum: "Fri", Sab: "Sat", Min: "Sun" };

const SATUAN: Record<string, string> = { hari: "day", minggu: "week", bulan: "month", tahun: "year", jam: "hour", menit: "minute" };
const BATAS = /[.!?]\s+(?=[A-Z0-9"“(])/;

/** Teks bertanggal/berangka yang tidak ada di kamus: nama bulan dan hari di tanggal, "rb"/"jt", "3 hari lalu". */
function kata(s: string): string | null {
  if (!/\d/.test(s)) return null;
  const sat = s.match(/^(\d+) (hari|minggu|bulan|tahun|jam|menit)( lalu| terakhir| lagi)?$/);
  if (sat) {
    const [, n, u, x] = sat;
    const w = `${n} ${SATUAN[u]}${n === "1" ? "" : "s"}`;
    return x === " lalu" ? `${w} ago` : x === " terakhir" ? `last ${w}` : x === " lagi" ? `${w} to go` : w;
  }
  const out = s
    .replace(/(\d+) (hari|minggu|bulan|tahun)(?=\)|:)/g, (_, n, u) => `${n} ${SATUAN[u]}${n === "1" ? "" : "s"}`)
    .replace(/(\d{1,2}(?:[–-]\d{1,2})? )(Mei|Agu|Okt|Des|Januari|Februari|Maret|Juni|Juli|Agustus|Oktober|Desember)\b/g, (_, d, m) => d + (BULAN[m] ?? m))
    .replace(/\b(Mei|Agu|Okt|Des|Januari|Februari|Maret|Juni|Juli|Agustus|Oktober|Desember)(?= \d{4}\b)/g, (m) => BULAN[m] ?? m)
    .replace(/\b(Senin|Selasa|Rabu|Kamis|Jumat|Sabtu|Minggu|Sen|Sel|Rab|Kam|Jum|Sab|Min)(?=,? \d)/g, (m) => HARI[m] ?? m)
    .replace(/(\d+)(?:,(\d+))? ?(rb|jt)\b/g, (_, a, b, u) => `${a}${b ? "." + b : ""}${u === "rb" ? "K" : "M"}`);
  return out === s ? null : out;
}

export function buatPenerjemah(kamus: Kamus) {
  const teks = new Map<string, string>();
  const pola: Pola[] = [];
  for (const [idAsli, enAsli] of Object.entries(kamus)) {
    if (!/\{\d+\}/.test(idAsli)) {
      teks.set(idAsli, enAsli);
      continue;
    }
    // placeholder berdempetan ("{0}{1}") tidak bisa dipisah: gabungkan jadi satu kalau urutannya sama di English
    let id = idAsli;
    let en = enAsli;
    for (const deret of idAsli.match(/(?:\{\d+\}){2,}/g) ?? []) {
      if (!en.includes(deret)) continue;
      const satu = deret.match(/\{\d+\}/)![0];
      id = id.replace(deret, satu);
      en = en.replace(deret, satu);
    }
    const bagian = id.split(/(\{\d+\})/);
    let re = "^";
    let lit = "";
    let kunci = "";
    const urut: number[] = [];
    for (const b of bagian) {
      const m = b.match(/^\{(\d+)\}$/);
      if (m) {
        re += "(.*?)";
        urut.push(+m[1]);
      } else {
        re += esc(b);
        lit += b;
        if (b.trim().length > kunci.length) kunci = b.trim();
      }
    }
    const huruf = (lit.match(/\p{L}/gu) || []).length;
    if (huruf < 3) continue; // pola terlalu umum ("{0} {1}") berbahaya untuk isi pengguna
    pola.push({ re: new RegExp(re + "$", "s"), urut, en, kunci, huruf });
  }
  pola.sort((a, b) => b.huruf - a.huruf);
  // nama platform dan deret angka ("7 & 14 & 30") aman jadi isi pola pendek seperti "Hubungkan {0}"
  const NAMA = /^(TikTok|Instagram|YouTube|Facebook|Meta|Google|Gemini|Claude|ChatGPT|Threads)$/;
  const DERET = /^[\d.,]+(\s*[&,/]\s*[\d.,]+)+$/;
  const nilaiKamus = (v: string) => teks.has(v) || ANGKA.test(v) || NAMA.test(v) || DERET.test(v) || kata(v) !== null;

  // urutan coba: kamus persis → pola → per kalimat/bagian → simbol di tepi → label + angka → tanggal & satuan
  const coba = (s: string, dalam: number): string | null =>
    teks.get(s) ?? pakaiPola(s, dalam) ?? kalimat(s, dalam) ?? tepi(s, dalam) ?? labelAngka(s, dalam) ?? kata(s);

  const pakaiPola = (s: string, dalam: number): string | null => {
    if (dalam > 2 || s.length > 600) return null;
    for (const p of pola) {
      if (p.kunci && !s.includes(p.kunci)) continue;
      const m = p.re.exec(s);
      if (!m) continue;
      const nilai = m.slice(1);
      // nilai yang memuat batas kalimat berarti pola salah potong: biarkan diterjemahkan per kalimat
      if (nilai.some((v) => BATAS.test(v)) && !BATAS.test(p.kunci)) continue;
      // pola pendek ("{0} dari {1}") hanya untuk angka/teks kamus, supaya caption pengguna tidak ikut berubah
      if (p.huruf < 10 && !nilai.every((v) => nilaiKamus(v.trim()))) continue;
      return p.en.replace(/\{(\d+)\}/g, (_, n) => {
        const i = p.urut.indexOf(+n);
        const v = i >= 0 ? nilai[i] : "";
        const t = v.trim();
        if (!t || !/\p{L}/u.test(t)) return v;
        const ganti = coba(t, dalam + 1);
        return ganti === null ? v : v.replace(t, ganti);
      });
    }
    return null;
  };

  /** Teks gabungan beberapa kalimat atau potongan "a · b", "a → b": terjemahkan per bagian. */
  const PISAH = /(?<=[.!?])\s+(?=[A-Z0-9"“(])|\s+[·→]\s+/g;
  const kalimat = (s: string, dalam: number): string | null => {
    if (dalam > 2) return null;
    const bagian = s.split(PISAH);
    if (bagian.length < 2) return null;
    const pemisah = s.match(PISAH) ?? [];
    let ubah = false;
    const hasil = bagian.map((b) => {
      const t = b ? coba(b, dalam + 1) : null;
      if (t !== null && t !== b) ubah = true;
      return t ?? b;
    });
    return ubah ? hasil.map((h, i) => h + (pemisah[i] ?? "")).join("") : null;
  };

  /** "Mulai take konten ›", "• Catatan:" → terjemahkan isinya, simbol di tepi tetap. */
  const tepi = (s: string, dalam: number): string | null => {
    const m = s.match(/^([^\p{L}\d"“(]*)(.*?)([\s:›»→…*•]*)$/u);
    if (!m || (!m[1] && !m[3]) || !m[2] || dalam > 2) return null;
    const t = teks.get(m[2]) ?? pakaiPola(m[2], dalam + 1);
    return t === null ? null : m[1] + t + m[3];
  };

  /** "kunjungan profil 553" / "553 kunjungan profil" → label diterjemahkan, angka tetap. */
  const labelAngka = (s: string, dalam: number): string | null => {
    if (dalam > 2) return null;
    let m = s.match(/^(\p{L}[^\d]*?)(:?\s+)([−\-+]?[\d.,]+\s?(?:%|K|M|rb|jt)?)$/u);
    if (m && teks.has(m[1])) return `${teks.get(m[1])}${m[2]}${kata(m[3]) ?? m[3]}`;
    m = s.match(/^([−\-+]?[\d.,]+\s?(?:%|K|M|rb|jt)?)\s+(\p{L}[^\d]*)$/u);
    if (m && teks.has(m[2])) return `${kata(m[1]) ?? m[1]} ${teks.get(m[2])}`;
    return null;
  };

  const cache = new Map<string, string>();
  return (mentah: string) => {
    const c = cache.get(mentah);
    if (c !== undefined) return c;
    let out = mentah;
    if (/\p{L}/u.test(mentah)) {
      const m = mentah.match(/^(\s*)([\s\S]*?)(\s*)$/)!;
      const isi = m[2].replace(/\s+/g, " ");
      const t = coba(isi, 0);
      if (t !== null && t !== isi) out = m[1] + t + m[3];
    }
    if (cache.size > 30000) cache.clear();
    cache.set(mentah, out);
    return out;
  };
}

const ATRIBUT = ["placeholder", "title", "aria-label", "alt"];
const LEWATI = "script,style,textarea,code,pre,[contenteditable='true'],[translate='no'],[data-asli]";

/** Pasang penerjemah di seluruh halaman. Mengembalikan fungsi untuk melepas dan mengembalikan teks asli. */
export function pasangPenerjemah(tr: (s: string) => string) {
  const catatTeks = new WeakMap<Text, { asli: string; hasil: string }>();
  const catatAtr = new WeakMap<Element, Record<string, { asli: string; hasil: string }>>();

  const teks = (n: Text) => {
    const v = n.nodeValue ?? "";
    const rek = catatTeks.get(n);
    if (rek && v === rek.hasil) return;
    const hasil = tr(v);
    if (hasil !== v) {
      catatTeks.set(n, { asli: v, hasil });
      n.nodeValue = hasil;
    } else if (rek) catatTeks.delete(n);
  };
  const atr = (el: Element) => {
    for (const a of ATRIBUT) {
      const v = el.getAttribute(a);
      if (v == null) continue;
      const rek = catatAtr.get(el)?.[a];
      if (rek && v === rek.hasil) continue;
      const hasil = tr(v);
      if (hasil === v) continue;
      const r = catatAtr.get(el) ?? {};
      r[a] = { asli: v, hasil };
      catatAtr.set(el, r);
      el.setAttribute(a, hasil);
    }
  };
  const tolak = (n: Node) => n.nodeType === 1 && ((n as Element).matches(LEWATI) || (n as Element).tagName === "SCRIPT");
  const jalan = (akar: Node, cekLeluhur = true) => {
    if (cekLeluhur && akar.parentElement?.closest(LEWATI)) return;
    if (akar.nodeType === 3) return teks(akar as Text);
    if (akar.nodeType !== 1 || tolak(akar)) return;
    atr(akar as Element);
    const w = document.createTreeWalker(akar, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, {
      acceptNode: (n) => (tolak(n) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT),
    });
    for (let n = w.nextNode(); n; n = w.nextNode()) {
      if (n.nodeType === 3) teks(n as Text);
      else atr(n as Element);
    }
  };

  const mo = new MutationObserver((rek) => {
    for (const r of rek) {
      if (r.type === "characterData") {
        if (!r.target.parentElement?.closest(LEWATI)) teks(r.target as Text);
      } else if (r.type === "attributes") {
        if (!(r.target as Element).closest(LEWATI)) atr(r.target as Element);
      } else r.addedNodes.forEach((n) => jalan(n));
    }
  });
  jalan(document.head.querySelector("title") ?? document.head, false);
  jalan(document.body, false);
  mo.observe(document.documentElement, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATRIBUT });

  // dialog bawaan browser (konfirmasi hapus, dll.)
  const asliConfirm = window.confirm;
  const asliAlert = window.alert;
  const asliPrompt = window.prompt;
  window.confirm = (m?: string) => asliConfirm.call(window, m == null ? m : tr(String(m)));
  window.alert = (m?: string) => asliAlert.call(window, m == null ? m : tr(String(m)));
  window.prompt = (m?: string, d?: string) => asliPrompt.call(window, m == null ? m : tr(String(m)), d);

  return () => {
    mo.disconnect();
    window.confirm = asliConfirm;
    window.alert = asliAlert;
    window.prompt = asliPrompt;
    const w = document.createTreeWalker(document.documentElement, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
    for (let n = w.nextNode(); n; n = w.nextNode()) {
      if (n.nodeType === 3) {
        const r = catatTeks.get(n as Text);
        if (r && n.nodeValue === r.hasil) n.nodeValue = r.asli;
      } else {
        const r = catatAtr.get(n as Element);
        if (r) for (const [a, x] of Object.entries(r)) if ((n as Element).getAttribute(a) === x.hasil) (n as Element).setAttribute(a, x.asli);
      }
    }
  };
}
