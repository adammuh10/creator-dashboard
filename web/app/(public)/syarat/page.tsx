import { Prose } from "@/components/public/Chrome";
import { SITE } from "@/lib/site";

export const metadata = { title: "Syarat Layanan" };

export default function Page() {
  return (
    <Prose title="Syarat Layanan" updated="3 Desember 2026">
      <p>Dengan membuat akun di {SITE.name}, kamu setuju dengan syarat berikut.</p>
      <h2>Akun</h2>
      <ul>
        <li>Kamu berusia 18 tahun ke atas dan memberikan email yang benar.</li>
        <li>Kamu bertanggung jawab menjaga kata sandi akunmu.</li>
      </ul>
      <h2>Penggunaan</h2>
      <ul>
        <li>Website ini untuk kreator mengelola kontennya sendiri. Data yang kamu unggah harus milikmu atau kamu berhak memakainya.</li>
        <li>Dilarang memakai layanan untuk aktivitas melanggar hukum atau mengganggu sistem.</li>
      </ul>
      <h2>Angka dan saran</h2>
      <p>Saran mingguan dan rate card otomatis dihitung dari datamu sebagai panduan, bukan jaminan hasil. Hitungan pajak di invoice adalah perkiraan berdasarkan tarif umum; tanggung jawab perpajakan tetap pada pengguna.</p>
      <h2>Langganan dan pengembalian dana</h2>
      <ul>
        <li>Paket Pro ditagih per bulan. Harga dan tanggal tagihan berikutnya ditampilkan sebelum membayar.</li>
        <li>Kamu bisa membatalkan kapan saja dari menu Akun. Pro tetap aktif sampai akhir periode yang sudah dibayar.</li>
        <li>Pembayaran yang sudah berjalan tidak dikembalikan, kecuali ada kesalahan tagihan dari pihak kami.</li>
      </ul>
      <h2>Penghentian</h2>
      <p>Kamu bisa menghapus akun kapan saja. Kami dapat menonaktifkan akun yang melanggar syarat ini setelah pemberitahuan.</p>
      <h2>Perubahan</h2>
      <p>Jika syarat berubah, kami memberi tahu lewat email atau di dalam aplikasi sebelum berlaku.</p>
      <h2>Kontak</h2>
      <p>{SITE.email}</p>
    </Prose>
  );
}
