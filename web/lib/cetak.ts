/** Unduh satu dokumen (.print-area) sebagai file PDF A4, tanpa dialog cetak browser.
 *  Dokumen disalin ke wadah selebar A4 di luar layar, difoto, lalu dipotong per halaman
 *  di batas blok supaya baris tidak terbelah. `judul` menjadi nama file. */
export async function cetak(judul = "Dokumen") {
  const semua = Array.from(document.querySelectorAll<HTMLElement>(".print-area"));
  const src = document.querySelector<HTMLElement>('[role="dialog"] .print-area') ?? semua.find((el) => el.offsetParent !== null) ?? semua[0];
  if (!src) return;

  // dokumen (invoice, rate card, media kit) difoto lebih sempit lalu diperbesar ke A4: teks lebih besar, halaman lebih padat
  const isDok = src.classList.contains("dok");
  let LEBAR = isDok ? 500 : 794;
  const wadah = document.createElement("div");
  wadah.className = "pdf-root";
  wadah.style.cssText = `position:fixed;left:-20000px;top:0;width:${LEBAR}px;`;
  wadah.appendChild(src.cloneNode(true));
  document.body.appendChild(wadah);
  document.body.style.cursor = "progress";
  try {
    const [{ toCanvas }, { jsPDF }] = await Promise.all([import("html-to-image"), import("jspdf")]);
    await document.fonts.ready;
    // warna latar dokumen dipakai untuk mengisi seluruh kertas, supaya tidak ada sisa putih
    const dok = wadah.querySelector<HTMLElement>(".dok") ?? (wadah.firstElementChild as HTMLElement);
    const bgDok = getComputedStyle(dok).backgroundColor;
    const latar = !bgDok || bgDok === "rgba(0, 0, 0, 0)" || bgDok === "transparent" ? "#ffffff" : bgDok;
    wadah.style.background = latar;
    // dokumen satu lembar: cari lebar terkecil yang membuat isinya muat satu halaman A4,
    // lalu bentang setinggi halaman supaya blok terakhir (rekening, tanda tangan, kontak) jatuh di dasar kertas
    if (isDok) {
      for (const w of [500, 530, 560, 600, 640, 700, 760, 794]) {
        LEBAR = w;
        wadah.style.width = `${w}px`;
        if (dok.scrollHeight <= (w * 297) / 210) break;
      }
      dok.style.minHeight = `${Math.round((LEBAR * 297) / 210)}px`;
    }
    // warna CSS apa pun (oklch, color-mix) → hex lewat kanvas 1 piksel
    const c1 = document.createElement("canvas").getContext("2d")!;
    c1.fillStyle = latar;
    c1.fillRect(0, 0, 1, 1);
    const hex = `#${Array.from(c1.getImageData(0, 0, 1, 1).data.slice(0, 3), (x) => x.toString(16).padStart(2, "0")).join("")}`;
    const kanvas = await toCanvas(wadah, {
      pixelRatio: 2,
      backgroundColor: latar,
      width: LEBAR,
      style: { position: "static", left: "0", top: "0" },
      cacheBust: false,
      // gambar dari domain lain (sampul TikTok/IG) kadang tidak bisa diambil: ganti kotak kosong
      imagePlaceholder: "data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==",
    });

    const pdf = new jsPDF({ unit: "mm", format: "a4", compress: true });
    const pxPerMm = LEBAR / 210;
    const M = 10; // jarak atas/bawah untuk halaman lanjutan (mm); halaman pertama penuh tanpa tepi
    const atasWadah = wadah.getBoundingClientRect().top;
    const batas = Array.from(wadah.querySelectorAll<HTMLElement>(".dok-blok, tr, li, figure, section, h2, h3, p"))
      .map((el) => Math.round(el.getBoundingClientRect().top - atasWadah))
      .filter((y) => y > 0)
      .sort((a, b) => a - b);
    const total = wadah.scrollHeight;
    const skala = kanvas.width / LEBAR;

    const satuHal = total <= Math.ceil(297 * pxPerMm) + 8;
    let mulai = 0;
    let hal = 0;
    while (mulai < total - 2) {
      const atas = hal ? M : 0;
      const tinggiHal = Math.floor((satuHal ? 297 : 297 - atas - M) * pxPerMm);
      let akhir = satuHal ? total : Math.min(total, mulai + tinggiHal);
      if (akhir < total) {
        const pas = batas.filter((y) => y > mulai + tinggiHal * 0.55 && y <= akhir).pop();
        if (pas) akhir = pas;
      }
      const potong = document.createElement("canvas");
      potong.width = kanvas.width;
      potong.height = Math.ceil((akhir - mulai) * skala);
      potong.getContext("2d")!.drawImage(kanvas, 0, Math.floor(mulai * skala), kanvas.width, potong.height, 0, 0, kanvas.width, potong.height);
      if (hal) pdf.addPage();
      pdf.setFillColor(hex);
      pdf.rect(0, 0, 210, 297, "F");
      pdf.addImage(potong.toDataURL("image/jpeg", 0.92), "JPEG", 0, atas, 210, satuHal ? 297 : (akhir - mulai) / pxPerMm);
      mulai = akhir;
      hal++;
    }
    pdf.save(`${judul.replace(/[\\/:*?"<>|]+/g, "-")}.pdf`);
  } finally {
    wadah.remove();
    document.body.style.cursor = "";
  }
}
