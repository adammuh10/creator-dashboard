/** Unduh satu dokumen (.print-area) sebagai file PDF A4, tanpa dialog cetak browser.
 *  Dokumen disalin ke wadah selebar A4 di luar layar, difoto, lalu dipotong per halaman
 *  di batas blok supaya baris tidak terbelah. `judul` menjadi nama file. */
export async function cetak(judul = "Dokumen") {
  const semua = Array.from(document.querySelectorAll<HTMLElement>(".print-area"));
  const src = document.querySelector<HTMLElement>('[role="dialog"] .print-area') ?? semua.find((el) => el.offsetParent !== null) ?? semua[0];
  if (!src) return;

  const LEBAR = 794; // A4 pada 96 dpi
  const wadah = document.createElement("div");
  wadah.className = "pdf-root";
  wadah.style.cssText = `position:fixed;left:-20000px;top:0;width:${LEBAR}px;background:#fff;padding:0 49px;`;
  wadah.appendChild(src.cloneNode(true));
  document.body.appendChild(wadah);
  document.body.style.cursor = "progress";
  try {
    const [{ toCanvas }, { jsPDF }] = await Promise.all([import("html-to-image"), import("jspdf")]);
    await document.fonts.ready;
    const kanvas = await toCanvas(wadah, {
      pixelRatio: 2,
      backgroundColor: "#ffffff",
      width: LEBAR,
      style: { position: "static", left: "0", top: "0" },
      cacheBust: false,
      // gambar dari domain lain (sampul TikTok/IG) kadang tidak bisa diambil: ganti kotak kosong
      imagePlaceholder: "data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==",
    });

    const pdf = new jsPDF({ unit: "mm", format: "a4", compress: true });
    const M = 12; // margin atas & bawah (mm)
    const pxPerMm = LEBAR / 210;
    const tinggiHal = Math.floor((297 - M * 2) * pxPerMm); // tinggi isi per halaman, px CSS
    const atasWadah = wadah.getBoundingClientRect().top;
    const batas = Array.from(wadah.querySelectorAll<HTMLElement>(".dok-blok, tr, li, figure, section, h2, h3, p"))
      .map((el) => Math.round(el.getBoundingClientRect().top - atasWadah))
      .filter((y) => y > 0)
      .sort((a, b) => a - b);
    const total = wadah.scrollHeight;
    const skala = kanvas.width / LEBAR;

    let mulai = 0;
    let hal = 0;
    while (mulai < total - 2) {
      let akhir = Math.min(total, mulai + tinggiHal);
      if (akhir < total) {
        const pas = batas.filter((y) => y > mulai + tinggiHal * 0.55 && y <= akhir).pop();
        if (pas) akhir = pas;
      }
      const potong = document.createElement("canvas");
      potong.width = kanvas.width;
      potong.height = Math.ceil((akhir - mulai) * skala);
      potong.getContext("2d")!.drawImage(kanvas, 0, Math.floor(mulai * skala), kanvas.width, potong.height, 0, 0, kanvas.width, potong.height);
      if (hal) pdf.addPage();
      pdf.addImage(potong.toDataURL("image/jpeg", 0.92), "JPEG", 0, M, 210, (akhir - mulai) / pxPerMm);
      mulai = akhir;
      hal++;
    }
    pdf.save(`${judul.replace(/[\\/:*?"<>|]+/g, "-")}.pdf`);
  } finally {
    wadah.remove();
    document.body.style.cursor = "";
  }
}
