/** Cetak satu dokumen saja. Dokumen disalin ke akar <body> supaya tidak terpotong
 *  oleh modal yang bisa di-scroll, lalu sisa halaman disembunyikan saat mencetak.
 *  `judul` menjadi nama file PDF bawaan browser. */
export function cetak(judul?: string) {
  const semua = Array.from(document.querySelectorAll<HTMLElement>(".print-area"));
  const src =
    document.querySelector<HTMLElement>('[role="dialog"] .print-area') ??
    semua.find((el) => el.offsetParent !== null) ??
    semua[0];
  if (!src) return window.print();

  document.querySelectorAll(".print-root").forEach((el) => el.remove());
  const root = document.createElement("div");
  root.className = "print-root";
  root.appendChild(src.cloneNode(true));
  document.body.appendChild(root);
  document.body.classList.add("mencetak");
  const judulAsal = document.title;
  if (judul) document.title = judul;

  const selesai = () => {
    root.remove();
    document.body.classList.remove("mencetak");
    document.title = judulAsal;
    window.removeEventListener("afterprint", selesai);
  };
  window.addEventListener("afterprint", selesai);
  window.print();
}
