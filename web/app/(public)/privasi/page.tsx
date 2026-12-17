import { Prose } from "@/components/public/Chrome";
import { SITE } from "@/lib/site";

export const metadata = { title: "Kebijakan Privasi" };

export default function Page() {
  return (
    <Prose title="Kebijakan Privasi" updated="17 Desember 2026" lain="/privacy">
      <p>{SITE.name} (kreatorku.my.id) dikelola oleh {SITE.brand}. Halaman ini menjelaskan data apa yang kami kumpulkan, untuk apa, dan hakmu sesuai UU No. 27 Tahun 2022 tentang Pelindungan Data Pribadi.</p>
      <h2>Data yang kami kumpulkan</h2>
      <ul>
        <li>Akun: nama, email, dan kata sandi (disimpan dalam bentuk hash).</li>
        <li>Data insight yang kamu unggah dari TikTok, Instagram, YouTube, dan Facebook (angka per postingan, demografi audiens).</li>
        <li>Angka dari screenshot analitik. Screenshot tidak diunggah ke server kami: kamu membacanya lewat aplikasi AI pilihanmu (ChatGPT, Gemini, Claude) lalu menempelkan tabel angkanya, dan hanya angka itu yang kami simpan.</li>
        <li>Kalau kamu menghubungkan akun TikTok atau Instagram: nama pengguna, foto profil, jumlah followers, daftar postingan beserta angkanya (views, suka, komentar, bagikan, simpan), dan untuk Instagram juga demografi followers (umur, gender, kota, negara) serta jam online. Kami hanya membaca; kami tidak pernah memposting, mengirim pesan, atau mengubah apa pun di akunmu.</li>
        <li>Isi yang kamu buat: konten, tugas, ide, kerja sama, invoice, rate card.</li>
        <li>Data penagih untuk invoice: nama sesuai rekening, NIK, NPWP, nomor HP, rekening, dan tanda tangan.</li>
        <li>Data pembelian: nama, email, nomor WhatsApp, dan nomor order lynk.id, serta waktu dan perangkat saat link daftar dipakai. Dipakai untuk membuktikan pembelian dan membantu kalau ada kendala akun, dan disimpan selama akunmu ada.</li>
        <li>Data teknis: log masuk dan perangkat, untuk keamanan dan batas perangkat per akun (disimpan 90 hari).</li>
        <li>Catatan error: kalau halaman mengalami error, kami mencatat pesan error, halaman, jenis browser, dan versi aplikasi, tanpa nama, email, atau isi datamu. Catatan ini dipakai untuk memperbaiki masalah dan terhapus otomatis dalam beberapa hari.</li>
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
        <li>Cloudflare, untuk menjalankan website dan mengamankan lalu lintasnya (jaringan global, termasuk server terdekat dari Indonesia).</li>
        <li>Supabase, untuk akun, database, dan penyimpanan gambar (server di Singapura).</li>
        <li>TikTok dan Meta (Instagram), hanya jika kamu menghubungkan akun, sebagai sumber data insight-mu.</li>
        <li>Google Gemini, hanya jika kamu memasang kunci Gemini milikmu sendiri untuk fitur AI (mis. menyusun storyline). Permintaan dikirim langsung dari browsermu ke Google memakai kuncimu; kunci itu hanya tersimpan di browsermu.</li>
        <li>Penyedia email transaksional dan lynk.id sebagai tempat pembelian akses.</li>
      </ul>
      <p>Karena sebagian server berada di luar Indonesia, datamu dapat ditransfer ke luar negeri dengan perlindungan yang setara, sesuai Pasal 56 UU PDP.</p>
      <h2>Keamanan</h2>
      <p>Koneksi memakai HTTPS. Setiap baris data di database hanya bisa dibaca oleh akun pemiliknya. Data penagih hanya dipakai untuk invoice. Token akses akun TikTok dan Instagram disimpan terenkripsi (AES-256) dan hanya dipakai server kami untuk mengambil data insight-mu.</p>
      <h2>Hakmu</h2>
      <ul>
        <li>Mengakses dan mengunduh semua datamu (Pengaturan → Akun → Data & hapus akun → Unduh semua data).</li>
        <li>Memperbaiki data kapan saja.</li>
        <li>Menarik persetujuan (fitur AI, email promo) kapan saja.</li>
        <li>Memutuskan akun TikTok atau Instagram kapan saja di halaman Impor data (tombol Putuskan). Token langsung dihapus. Kamu juga bisa mencabut izin dari pengaturan TikTok (Keamanan → Izin aplikasi) atau Instagram (Situs web dan aplikasi).</li>
        <li>Menghapus akun dan semua datamu, dari aplikasi atau lewat halaman <a href="/hapus-akun" className="text-link underline">/hapus-akun</a>.</li>
      </ul>
      <h2>Lama penyimpanan</h2>
      <p>Data disimpan selama akun aktif. Setelah akun dihapus, data hilang dari sistem seketika dan dari cadangan paling lambat 30 hari. Catatan pembelian disimpan terpisah sesuai kewajiban pajak.</p>
      <h2>Usia</h2>
      <p>Layanan ini untuk pengguna berusia 18 tahun ke atas.</p>
      <h2>Kebocoran data</h2>
      <p>Jika terjadi kebocoran, kami memberi tahu pengguna yang terdampak dan otoritas paling lambat 3 × 24 jam.</p>
      <h2>Kontak</h2>
      <p>Pertanyaan soal data pribadi: {SITE.privacyEmail}.</p>
    </Prose>
  );
}
