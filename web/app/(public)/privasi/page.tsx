import { Prose } from "@/components/public/Chrome";
import { SITE } from "@/lib/site";

export const metadata = { title: "Kebijakan Privasi" };

export default function Page() {
  return (
    <Prose title="Kebijakan Privasi" updated="3 Desember 2026">
      <p>{SITE.name} dikelola oleh {SITE.brand}. Halaman ini menjelaskan data apa yang kami kumpulkan, untuk apa, dan hakmu sesuai UU No. 27 Tahun 2022 tentang Pelindungan Data Pribadi.</p>
      <h2>Data yang kami kumpulkan</h2>
      <ul>
        <li>Akun: nama, email, dan kata sandi (disimpan dalam bentuk hash), atau data dasar dari login Google.</li>
        <li>Data insight yang kamu unggah dari TikTok, Instagram, dan YouTube (angka per postingan, demografi audiens).</li>
        <li>Isi yang kamu buat: konten, tugas, ide, kerja sama, invoice, rate card.</li>
        <li>Data penagih untuk invoice: nama sesuai rekening, NIK, NPWP, nomor HP, rekening, dan tanda tangan.</li>
        <li>Data teknis: log masuk dan perangkat, untuk keamanan (disimpan 90 hari).</li>
      </ul>
      <h2>Untuk apa</h2>
      <ul>
        <li>Menampilkan dashboard, saran mingguan, dan laporan untukmu.</li>
        <li>Membuat invoice, kwitansi, dan rate card yang kamu unduh sendiri.</li>
        <li>Mengirim email penting (verifikasi, reset kata sandi, tagihan). Email promo hanya jika kamu setuju.</li>
      </ul>
      <p>Kami tidak menjual datamu dan tidak membagikannya ke brand atau pengiklan. Brand tidak memiliki akses ke website ini.</p>
      <h2>Pihak ketiga yang membantu kami</h2>
      <ul>
        <li>Hosting website dan database (server di Singapura atau region terdekat).</li>
        <li>Penyedia email transaksional dan pembayaran langganan.</li>
        <li>Penyedia AI, hanya jika izin Analisis AI menyala, untuk membaca screenshot insight dan menyusun saran.</li>
      </ul>
      <p>Karena sebagian server berada di luar Indonesia, datamu dapat ditransfer ke luar negeri dengan perlindungan yang setara.</p>
      <h2>Keamanan</h2>
      <p>Koneksi memakai HTTPS. Setiap baris data di database hanya bisa dibaca oleh akun pemiliknya. Data penagih hanya dipakai untuk invoice.</p>
      <h2>Hakmu</h2>
      <ul>
        <li>Mengakses dan mengunduh semua datamu (Akun → Privasi & data → Unduh semua data).</li>
        <li>Memperbaiki data kapan saja.</li>
        <li>Menarik persetujuan (izin AI, email promo) kapan saja.</li>
        <li>Menghapus akun dan semua datamu, dari aplikasi atau lewat halaman <a href="/hapus-akun" className="text-accent underline">/hapus-akun</a>.</li>
      </ul>
      <h2>Lama penyimpanan</h2>
      <p>Data disimpan selama akun aktif. Setelah akun dihapus, data hilang dari sistem seketika dan dari cadangan paling lambat 30 hari. Catatan pembayaran langganan disimpan terpisah sesuai kewajiban pajak.</p>
      <h2>Usia</h2>
      <p>Layanan ini untuk pengguna berusia 18 tahun ke atas.</p>
      <h2>Kebocoran data</h2>
      <p>Jika terjadi kebocoran, kami memberi tahu pengguna yang terdampak dan otoritas paling lambat 3 × 24 jam.</p>
      <h2>Kontak</h2>
      <p>Pertanyaan soal data pribadi: {SITE.privacyEmail}.</p>
    </Prose>
  );
}
