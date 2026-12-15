import { Prose } from "@/components/public/Chrome";
import { SITE } from "@/lib/site";

export const metadata = { title: "Syarat Layanan" };

export default function Page() {
  return (
    <Prose title="Syarat Layanan" updated="12 Desember 2026" lain="/terms">
      <p>Dengan membuat akun di {SITE.name} (kreatorku.my.id), kamu setuju dengan syarat berikut dan dengan <a href="/privasi" className="text-link underline">Kebijakan Privasi</a>.</p>
      <h2>Akun</h2>
      <ul>
        <li>Kamu berusia 18 tahun ke atas dan memberikan email yang benar.</li>
        <li>Kamu bertanggung jawab menjaga kata sandi akunmu.</li>
      </ul>
      <h2>Penggunaan</h2>
      <ul>
        <li>Website ini untuk kreator mengelola kontennya sendiri. Data yang kamu unggah harus milikmu atau kamu berhak memakainya.</li>
        <li>Dilarang memakai layanan untuk aktivitas melanggar hukum atau mengganggu sistem.</li>
        <li>Saat menghubungkan TikTok atau Instagram, kamu juga tunduk pada syarat platform tersebut. Kami hanya membaca data insight akunmu sendiri.</li>
      </ul>
      <h2>Angka dan saran</h2>
      <p>Saran mingguan, hasil bacaan AI, dan rate card otomatis dihitung dari datamu sebagai panduan, bukan jaminan hasil. Periksa angka hasil bacaan AI sebelum disimpan. Hitungan pajak di invoice adalah perkiraan berdasarkan tarif umum; tanggung jawab perpajakan tetap pada pengguna.</p>
      <h2>Akses dan pembayaran</h2>
      <ul>
        <li>Akses dibeli lewat lynk.id. Harga dan masa akses tertera di halaman pembelian sebelum membayar.</li>
        <li>Setelah pembayaran, undangan masuk dikirim ke email yang dipakai saat membeli.</li>
        <li>Pembayaran yang sudah berjalan tidak dikembalikan, kecuali ada kesalahan tagihan atau undangan tidak bisa dipakai dan tidak kami perbaiki.</li>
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
