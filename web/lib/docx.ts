"use client";
// Storyline jadi file Word (.docx) langsung di browser, tanpa server dan tanpa izin akun apa pun.
import { strToU8, zipSync } from "fflate";

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "");
const run = (t: string, tebal = false, ukuran?: number) =>
  `<w:r>${tebal || ukuran ? `<w:rPr>${tebal ? "<w:b/>" : ""}${ukuran ? `<w:sz w:val="${ukuran}"/>` : ""}</w:rPr>` : ""}<w:t xml:space="preserve">${esc(t)}</w:t></w:r>`;
const par = (isi: string, spasiBawah = 120) => `<w:p><w:pPr><w:spacing w:after="${spasiBawah}"/></w:pPr>${isi}</w:p>`;

/** Baris seperti "HOOK:" atau "SCENE 1:" ditebalkan, sama seperti tampilan di editor. */
function badan(judul: string, teks: string) {
  const baris = teks.split("\n").map((b) => {
    if (!b.trim()) return par("", 0);
    const m = b.match(/^([A-Z][A-Z0-9 ()\-–.,/]{1,40}:)(.*)$/);
    return par(m ? run(m[1], true) + run(m[2]) : run(b));
  });
  return par(run(judul, true, 36), 240) + baris.join("");
}

export function storylineDocx(judul: string, teks: string): Blob {
  const dok = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${badan(judul, teks)}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1440" w:right="1440" w:bottom="1440" w:left="1440" w:header="708" w:footer="708" w:gutter="0"/></w:sectPr></w:body></w:document>`;
  const files = {
    "[Content_Types].xml": strToU8(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>`),
    "_rels/.rels": strToU8(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>`),
    "word/document.xml": strToU8(dok),
  };
  return new Blob([zipSync(files)], { type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" });
}

/** Unduh storyline sebagai .docx. Nama file mengikuti judul tugas. */
export function unduhStoryline(judul: string, teks: string) {
  const nama = `${(judul.trim() || "Storyline").replace(/[\\/:*?"<>|]+/g, "-").slice(0, 80)} - storyline.docx`;
  const url = URL.createObjectURL(storylineDocx(judul.trim() || "Storyline", teks));
  const a = document.createElement("a");
  a.href = url;
  a.download = nama;
  a.rel = "noopener";
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
