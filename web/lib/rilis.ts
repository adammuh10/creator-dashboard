"use client";
// Catatan rilis untuk pengguna. Setiap perubahan yang terasa oleh pengguna WAJIB ditambahkan di sini
// (versi baru paling atas). Tulis dari sudut pandang pengguna, bukan detail teknis.
import { useEffect, useState } from "react";

export type Rilis = { versi: string; tanggal: string; judul: string; poin: string[] };

export const RILIS: Rilis[] = [
  {
    versi: "1.32",
    tanggal: "2026-12-17",
    judul: "Link daftar sekali pakai dan batas perangkat",
    poin: [
      "Akun baru sekarang dibuat lewat link daftar khusus yang dikirim setelah pembelian. Satu link hanya untuk satu akun: begitu dipakai, link itu tidak bisa dipakai lagi oleh orang lain.",
      "Membuka link yang sudah dipakai, dicabut, atau terpotong sekarang langsung memberi tahu apa yang terjadi dan apa yang harus dilakukan.",
      "Satu akun bisa dipakai masuk di maksimal 2 perangkat sekaligus (mis. HP dan laptop). Kalau masuk di perangkat ketiga, perangkat yang paling lama otomatis keluar, dan halaman Masuk menjelaskan alasannya.",
      "Akun yang dinonaktifkan sekarang mendapat pesan yang jelas saat mencoba masuk.",
      "Syarat Layanan dan Kebijakan Privasi diperbarui: satu akun untuk satu orang, link daftar tidak boleh dibagikan, dan data pembelian yang kami simpan.",
    ],
  },
  {
    versi: "1.31",
    tanggal: "2026-12-17",
    judul: "Hubungkan TikTok terbuka untuk semua",
    poin: [
      "Hubungkan TikTok sekarang bisa dipakai semua akun TikTok, tidak lagi terbatas akun uji coba. Buka Impor data, lalu klik Hubungkan TikTok.",
      "Lewat login, TikTok membagikan judul, waktu unggah, durasi, views, suka, komentar, dan bagikan tiap video, plus total followers. Data audiens dan views per hari tetap dilengkapi lewat screenshot atau file dari TikTok Studio.",
      "Tabel baru Data apa dari mana di bagian bawah Impor data: untuk TikTok dan Instagram, terlihat data mana yang didapat dari Hubungkan akun, mana yang hanya ada di file ekspor, dan mana yang bisa dibaca dari screenshot lewat AI. Rincian kelengkapan data juga menyebut cara mengisi tiap data yang masih kosong.",
      "Kalau kamu pernah menyambungkan TikTok sebelumnya, putuskan lalu hubungkan ulang sekali supaya sinkron berjalan lagi.",
    ],
  },
  {
    versi: "1.30",
    tanggal: "2026-12-16",
    judul: "Barter, DP, dan tabel To-do yang bisa diubah langsung",
    poin: [
      "Kerja sama sekarang bisa barter: kamu dapat barang, brand dapat promosi. Catat barangnya dan perkiraan nilainya. Status bayarnya jadi Barang belum dikirim, Barang dikirim brand, dan Barang diterima, tanpa invoice.",
      "Kerja sama berbayar bisa pakai syarat DP: DP di awal sebelum mulai storyline, atau DP setelah storyline disetujui sebelum produksi. Persennya bisa diatur (bawaan 50%).",
      "Tugas endorse ikut syarat itu: muncul langkah Menunggu DP atau Menunggu barang di To-do list (kolom Followup brand). Begitu DP masuk atau barang diterima, tugas lanjut sendiri ke langkah berikutnya, dan status bayar di Endorsement ikut berubah.",
      "Invoice untuk kerja sama ber-DP dibuat dua kali: invoice DP dulu, lalu invoice pelunasan untuk sisanya. Keduanya tetap mencantumkan SOW lengkap; di bawahnya tertulis nilai kerja sama, DP yang ditagih, atau DP yang sudah dibayar sebagai pengurang. Invoice DP yang ditandai lunas langsung mencatat DP masuk.",
      "Kerja sama yang sudah dicatat sekarang bisa diubah: buka titik tiga di daftar kerja sama, pilih Ubah kerja sama. Status bayar juga bisa diubah langsung dengan mengetuk labelnya.",
      "Pemasukan, Belum dibayar, dan Laporan menghitung DP di bulan DP masuk dan sisanya di bulan lunas. Barter tidak dihitung sebagai uang masuk; nilainya ditampilkan terpisah, dan Laporan kampanye memakai nilai barang untuk biaya per 1.000 views.",
      "Tabel To-do list sekarang bisa diubah langsung seperti Notion: ketuk Status konten, Tgl post, Status bayar, Tgl bayar, Platform, atau Akun, lalu pilih atau ketik isinya tanpa membuka detail. Bisa juga di HP.",
      "Fee dan SOW cukup diubah di invoice (selama masih draft). Kerja sama di Endorsement serta kolom Fee dan SOW di To-do list otomatis ikut isi invoice, jadi angkanya tidak pernah beda. Ketuk angka fee di tabel untuk membuka invoice-nya.",
      "Saat menandai tugas Selesai, kamu diminta menempelkan link postingan supaya views dan sampulnya tersambung. Belum ada link? Ketuk Lewati di tabel, atau Selesai tanpa link di detail tugas.",
    ],
  },
  {
    versi: "1.29",
    tanggal: "2026-12-16",
    judul: "Akun demo dengan TikTok dan Instagram tersambung",
    poin: [
      "Akun demo kini menampilkan TikTok dan Instagram dalam keadaan tersambung di Impor data, lengkap dengan waktu sinkron terakhir, jadi tampilan setelah akun terhubung bisa dilihat tanpa login ke TikTok atau Instagram. Nama contohnya kini John Doe (@johndoe.creates).",
    ],
  },
  {
    versi: "1.28",
    tanggal: "2026-12-15",
    judul: "Dashboard lengkap dalam bahasa Inggris",
    poin: [
      "Bahasa English sekarang menerjemahkan seluruh dashboard, bukan cuma menu: semua halaman, tombol, grafik, pesan, panduan impor, dan catatan rilis. Pilih di Pengaturan → Bahasa.",
      "Dalam English, angka ditulis gaya internasional: 11.2K, 1.3M, 1,234, dan desimal pakai titik. Isian angka juga dibaca dengan gaya yang sama. Rupiah tetap ditulis Rp1.200.000.",
      "Isi buatanmu sendiri (judul konten, caption, catatan, nama brand) tidak ikut diterjemahkan.",
      "Kartu Hubungkan akun di menu Impor juga ikut berbahasa Inggris: tombol Connect, waktu sinkron terakhir, dan pesan setelah akun tersambung.",
      "Kalau kamu masih masuk lalu membuka Beranda, Kebijakan Privasi, Syarat, atau Hapus akun, tombol di kanan atas kini Buka dashboard, bukan Masuk. Membuka halaman Masuk juga langsung mengantarmu ke dashboard tanpa login ulang.",
      "Kebijakan Privasi, Syarat Layanan, dan Hapus akun kini tersedia dalam bahasa Inggris. Klik Read in English di atas judul untuk pindah bahasa.",
      "Setelah ada update, halaman tidak lagi tampil polos tanpa gaya (kucing besar dan teks hitam). Browser selalu mengambil versi terbaru, dan kalau file tampilan sempat gagal dimuat, halaman dibuka ulang otomatis.",
    ],
  },
  {
    versi: "1.27",
    tanggal: "2026-12-12",
    judul: "Kreatorku: alamat, nama, dan logo baru",
    poin: [
      "Dashboard sekarang punya alamat sendiri: kreatorku.my.id. Alamat lama otomatis dipindah ke sana. Masuk lagi sekali di alamat baru, semua datamu ikut. Kunci Gemini perlu diisi ulang karena hanya tersimpan di browser.",
      "Nama dan logo baru: Kreatorku. Logonya kucing gamagerplis di dalam bingkai bidik kamera: siap bikin konten.",
      "Halaman depan sekarang lebih halus saat digulir di HP: animasi yang bergerak terus dipindah ke kartu grafis HP, jadi tidak patah-patah lagi.",
      "Pindah antarmenu di HP lebih mulus: animasi masuk halaman dan bar atas dibuat lebih ringan.",
      "Pindah menu lebih cepat dan hemat kuota internet: data yang tidak berubah tidak diunduh ulang setiap kali membuka halaman.",
      "Kebijakan Privasi dan Syarat Layanan diperbarui: penyedia layanan yang dipakai (Cloudflare, Supabase), cara angka dari screenshot dibaca lewat AI pilihanmu, catatan error tanpa data pribadi, dan cara pembelian akses lewat lynk.id.",
      "Halaman masuk dan daftar sekarang dijaga pemeriksaan anti-bot otomatis (biasanya tidak terlihat). Kalau gagal masuk, pesannya kini menjelaskan penyebab sebenarnya, tidak selalu \"kata sandi salah\".",
      "Halaman masuk tidak lagi kosong setelah keluar akun: formnya langsung tampil, dan kalau browser masih memakai versi lama, halaman dimuat ulang otomatis.",
      "Storyline di To-do list sekarang bisa diunduh sebagai file Word (.docx) dengan satu klik, tanpa perlu izin Google. Mau brand bisa komentar? Upload ke Google Drive, buka dengan Google Docs, lalu tempel link-nya di tugas.",
      "Dashboard jauh lebih mulus di HP, terutama Android: animasi yang bergerak terus dan efek kaca buram dimatikan di layar sentuh, diganti muncul pelan. Halaman Audiens (peta dunia) tidak lagi patah-patah saat digulir.",
      "Sinkron Instagram diperbaiki: sebelumnya gagal dengan pesan \"Sambungan tidak bisa disimpan\" dan banyak periode serta audiens kosong. Sekarang data ditarik bertahap sampai lengkap (sekitar 20–40 detik). Sinkron ulang berjalan otomatis saat kamu membuka dashboard.",
      "Data tidak lagi tercampur kalau salah akun: dashboard mengingat akun TikTok dan Instagram milikmu. Kalau yang tersambung akun lain (misalnya browser sedang login akun teman), datanya ditahan dan kamu ditanya dulu: putuskan, atau ganti akun. Halaman izin TikTok dan Instagram juga selalu muncul dengan nama akunnya.",
      "Aplikasi tidak lagi tertahan di layar kucing setelah masuk. Kalau sinyal lemah membuat sesi lama tak kunjung tersambung, kamu otomatis diarahkan ke halaman masuk, dan setelah 9 detik muncul tombol Muat ulang dan Masuk lagi.",
      "Daftar \"Perangkat yang login\" di Akun kini akurat: isinya browser yang benar-benar masih login ke akunmu. Browser yang sudah keluar langsung hilang, dan yang tidak dipakai lebih dari 30 hari dikeluarkan otomatis. Tiap baris menampilkan kapan terakhir aktif dan tanggal masuk, jadi dua Safari · Mac bisa dibedakan. Tombol Keluarkan sekarang langsung memutus sesi browser itu.",
      "Alamat cadangan creator-dashboard-web.vercel.app kini otomatis pindah ke kreatorku.my.id, karena menghubungkan TikTok dan Instagram hanya bisa dari alamat utama. Masuk lagi sekali di kreatorku.my.id kalau diminta.",
      "Data yang sudah tercampur bisa dibereskan: di Impor data, pilih akun milikmu dan postingan dari akun lain langsung dihapus.",
    ],
  },
  {
    versi: "1.26",
    tanggal: "2026-12-12",
    judul: "Tabel & kalender di HP seperti di laptop, tanda tangan ikut di PDF",
    poin: [
      "To-do (Tabel) di HP kembali berbentuk tabel seperti di laptop: kolom Konten, Status, dan satu kolom pilihan (Tgl post, Platform, Status bayar, atau Fee) yang diganti lewat pilihan di atas tabel. Status bayar tetap bisa diubah langsung dari tabel.",
      "Postingan (Tabel) di HP juga berbentuk tabel: pilih angka yang mau dilihat (Views, Suka, Komentar, dan seterusnya), lalu ketuk judul kolom untuk membalik urutan.",
      "Kalender To-do di HP tampil seperti di laptop: kotak per tanggal dengan label berwarna. Ketuk tanggal untuk melihat daftar lengkap tugas hari itu di bawah kalender.",
      "Arsip invoice di menu Endorsement tampil sebagai tabel ringkas di HP (Invoice, Total net, Status), tanpa geser ke samping.",
      "Perbaikan: di HP, memilih Hitung otomatis di Rate card tidak lagi membuat seluruh halaman mengecil. Tabel rumusnya tampil per format dengan kotak Harga kamu yang mudah diisi.",
      "Perbaikan: tanda tangan sekarang ikut tercetak saat mengunduh PDF invoice dari iPhone.",
      "Perbaikan: PDF invoice, kwitansi, dan rate card bergaya Kaca tidak lagi punya pita polos di bagian atas. Hasil PDF sekarang sama persis dengan pratinjaunya.",
      "Pilihan yang dibagi dua baris di HP kini selalu memenuhi lebar, tidak ada lagi tombol yang tersisa sendirian dengan ruang kosong di sebelahnya.",
      "Impor data sekarang menerima file .zip. Unggah langsung zip hasil ekspor TikTok Studio, Instagram, atau YouTube tanpa perlu diekstrak; semua file .csv dan .xlsx di dalamnya dibaca sekaligus.",
      "Perbaikan: kartu Suka di Ringkasan TikTok sekarang terisi dari file Overview (angka suka per hari), jadi tidak perlu diisi sendiri lagi. Komentar dan bagikan ikut terhitung.",
      "File Overview yang diupload sebelum 11 Des belum menyimpan suka per hari. Untuk data seperti itu, kotak ketiga di Ringkasan menampilkan Interaksi (suka + komentar + bagikan) supaya tidak kosong, dan tabel Data per periode punya baris Interaksi. Upload ulang Overview 365 hari sekali untuk memunculkan Suka; pengingatnya ada di Impor data.",
      "Perbaikan: Views 1 tahun tidak lagi kosong kalau ada hari tanpa views, termasuk untuk file Overview lama. Hari yang di file TikTok tertulis 0 sekarang dihitung sebagai 0, bukan dianggap tidak ada data.",
      "Audiens TikTok: kalau angka penonton belum ada, dua kotak terakhir menampilkan Pengikut naik dan Pengikut turun di periode itu (dari jumlah pengikut tiap hari), bukan tanda –.",
      "Kalau dashboard diperbarui saat tab-mu masih terbuka, muncul tombol Muat ulang supaya perbaikan terbaru langsung terpakai.",
      "Audiens Instagram periode Semua tidak lagi kosong: tiap kotak memakai data terpanjang yang ada (mis. total 30 hari dari sinkron) dengan rentang tanggalnya, dan grafik followers baru hanya selebar data yang ada, jadi tidak lagi satu batang besar.",
      "Perbaikan: pemberitahuan \"Belum ada postingan\" tidak lagi muncul keliru di Instagram yang punya postingan tapi tidak punya views per hari.",
      "Screenshot tab Penonton TikTok sekarang tersimpan sebagai data penonton walau AI-mu menulisnya sebagai Pengikut. Di layar cek ada pilihan Tab Pengikut / Tab Penonton untuk membetulkannya sebelum disimpan.",
      "Panduan screenshot TikTok kini menulis nama tab dua bahasa (Penonton = Viewers, Pengikut = Followers), dan layar cek memberi tahu kalau yang kamu tempel ternyata tab Pengikut sementara data penonton belum ada.",
      "Media kit: Konten terbaik kini 6 video, dan video yang sama di TikTok dan Instagram hanya tampil sekali (diganti video lain).",
      "Media kit: rate card tampil lengkap dengan Add-on, Paket bundling, dan Syarat & ketentuan, disusun dua kolom supaya rapi.",
      "Kelengkapan data TikTok kini menjelaskan bahwa gender, umur, dan lokasi penonton tidak ada di file ekspor TikTok Studio, lalu menunjukkan cara mengisinya lewat screenshot tab Penonton. Sebelumnya kamu malah diarahkan mengunduh file yang tidak berisi data itu.",
    ],
  },
  {
    versi: "1.25",
    tanggal: "2026-12-12",
    judul: "Tampilan HP dirombak: menu hamburger, tanpa geser ke samping, tulisan lebih besar",
    poin: [
      "Menu di HP pindah ke tombol ☰ di pojok kiri atas. Ketuk untuk membuka daftar semua menu dari samping; profil, tombol Keluar, dan tombol tampilan ada di bagian bawahnya. Menu bawah dihapus supaya layar lebih lega.",
      "Tidak ada lagi tab atau pilihan yang harus digeser ke samping. Semua pilihan (platform, periode, bagian halaman) tampil sekaligus selebar layar; kalau tidak muat, dibagi rapi jadi dua baris.",
      "Tabel yang dulu harus digeser ke samping di HP sekarang tampil sebagai kartu: To-do (Tabel), Postingan (Tabel), dan papan skor postingan di Ringkasan. Di Postingan, urutan dipilih lewat pilihan di atas daftar.",
      "Papan To-do di HP tersusun ke bawah per kolom (Hari ini, Besok, dan seterusnya), dan Views terbanyak di Postingan tampil sebagai grid.",
      "Data per periode di menu Impor: di HP pilih satu periode (atau satu jenis angka untuk Per hari) dan tabelnya pas selebar layar.",
      "Tulisan di HP minimal 12 px, termasuk label grafik, peta, dan pratinjau dokumen. Kotak isian 16 px supaya layar tidak ikut membesar saat diketuk.",
      "Angka panjang seperti Rp10.000.000 otomatis mengecil supaya selalu muat di kartunya.",
      "Unduh PDF di HP sekarang benar-benar menyimpan file ke folder Unduhan, bukan cuma membuka pratinjau. Kalau browser menolak (mis. di dalam aplikasi lain), ketuk Simpan PDF di bar bawah untuk simpan ke File, WhatsApp, atau Drive.",
    ],
  },
  {
    versi: "1.24",
    tanggal: "2026-12-12",
    judul: "Sampul tugas otomatis dari postingan, foto profil lebih ringan",
    poin: [
      "To-do list: kotak upload sampul di detail tugas dihapus. Sampul sekarang muncul otomatis dari thumbnail postingan setelah link postingannya ditempel dan cocok dengan datamu.",
      "Detail tugas yang sudah tayang menampilkan postingan yang cocok (thumbnail, judul, views, suka, komentar, bagikan), dan kartu di kolom Beres ikut menampilkan thumbnail-nya.",
      "Foto profil sekarang disimpan sebagai file terpisah, bukan di dalam datamu, jadi sinkron antar perangkat lebih ringan. Gambar lama dipindahkan otomatis saat kamu membuka aplikasi.",
    ],
  },
  {
    versi: "1.23",
    tanggal: "2026-12-12",
    judul: "Impor lewat AI-mu sendiri, kerja sama bisa dihapus, grafik Ringkasan & Audiens baru",
    poin: [
      "Impor screenshot sekarang lewat AI-mu sendiri (ChatGPT, Gemini, atau Claude, gratis): salin perintah, kirim bersama screenshot, lalu tempel tabel balasannya di kotak Impor. Tidak perlu simpan file atau kunci API. Perintahnya menyuruh AI membaca periode tiap screenshot dulu dan membedakan persen (Instagram) dari angka (TikTok). Hasilnya tetap dicek dulu sebelum disimpan.",
      "Membaca screenshot langsung di dalam aplikasi dihapus. File ekspor .xlsx/.csv dan sinkron akun tetap jalan seperti biasa.",
      "Kerja sama dan invoice bisa dihapus. Di tabel Endorsement, buka ikon titik tiga (•••) di ujung baris lalu pilih Hapus kerja sama (tugas dan invoice-nya ikut terhapus, dan masih ada konfirmasi sekali lagi). Tombol Hapus invoice ada di bawah editor invoice.",
      "Laporan kampanye: postingan tersambung otomatis dari link postingan di tugas To-do kerja sama itu. Bisa juga tempel link TikTok atau Instagram langsung di laporan, angka views, suka, komentar, dan simpan terisi sendiri, dan link-nya ikut tersimpan ke tugasnya.",
      "Audiens Instagram: tabel Followers baru per hari tidak lagi punya kolom unfollow dan bersih yang kosong. Perbandingan follow vs unfollow untuk satu periode tampil di bawah grafik maupun tabel.",
      "Grafik gender baru: 10 orang berwarna (\"dari 10 orang, sekitar 7 perempuan\") dengan persen besar di bawahnya.",
      "Peta lokasi bisa diperbesar dan dijelajahi: tombol + dan −, cubit dua jari, Ctrl + scroll, atau ketuk dua kali, lalu seret petanya.",
      "Ringkasan: kartu Target sekarang berupa bar progres per target, lengkap dengan persen dan sisa yang perlu dikejar.",
      "Ringkasan: Views dan Interaksi per hari digabung dalam satu grafik. Area untuk views, garis oranye untuk interaksi dengan sumbu kanan sendiri.",
      "Dari mana views-mu: baris aneh seperti CAROUSEL_ITEM dan DEFAULT_DO_NOT_USE hilang. Carousel digabung ke Foto & carousel.",
      "Saran AI: Rumus hook tidak lagi memakai kata pengisi seperti \"beberapa\" sebagai topik. Pilih topik dari niche dan kata khasmu, lalu tiap hook menampilkan rumusnya dan contoh yang sudah diisi.",
      "Saran & ulasan pindah ke submenu sendiri: Pengaturan → Saran & ulasan.",
    ],
  },
  {
    versi: "1.22",
    tanggal: "2026-12-12",
    judul: "Mode gelap, pilihan mata uang, SOW dari rate card, Pengaturan yang benar-benar jalan",
    poin: [
      "Kerja sama baru: SOW tinggal dipilih dari rate card-mu (format, add-on, dan paket). Harganya langsung terisi dan tetap bisa diubah untuk deal itu saja. Klik lagi untuk menambah jumlahnya. Ada juga pilihan tulis SOW sendiri.",
      "To-do list tidak bisa dobel lagi: kerja sama yang sudah punya tugas (termasuk yang dibuat otomatis saat kamu mencatatnya di Endorsement) tidak bisa dipilih lagi di Tugas baru. Kalau kamu mengetik brand yang sudah punya tugas, muncul tombol Buka tugas itu supaya kamu cukup melanjutkan tugas yang sudah ada.",
      "Jam unggah dipilih dari panel kecil berisi jam 00–23 dan menit .00/.15/.30/.45, bukan daftar panjang lagi.",
      "Tabel To-do list kini berwarna selang-seling per baris supaya mudah dibaca. Inisial di depan nama dihapus.",
      "Di menu Impor ada penjelasan: makin lengkap data yang kamu masukkan, makin banyak grafik yang tampil. Tautan \"Kenapa ada grafik yang tidak muncul?\" di halaman lain dihapus.",
      "Mode gelap: pilih Terang, Gelap, atau Ikuti perangkat di Pengaturan → Tampilan. Berlaku untuk kelima warna dan ketiga gaya dashboard. Dokumen (invoice, rate card, media kit) tetap terang seperti kertas.",
      "Mata uang: pilih Rupiah, Dolar AS, atau Ringgit Malaysia di Pengaturan. Nominal yang sudah kamu isi otomatis dihitung ulang dengan kurs terbaru (Rp10 juta tampil senilai kursnya dalam dolar, bukan jadi $10 juta). Kursnya terlihat di Pengaturan.",
      "Kotak saran & laporan bug dan Beri ulasan (bintang 1–5 plus komentar) ada di Pengaturan → Saran & ulasan. Pesanmu langsung terkirim ke tim Kreatorku.",
      "Foto profil: unggah fotomu atau pilih salah satu avatar di Akun. Fotonya ikut tampil di media kit dan rate card.",
      "Daftar perangkat yang login sekarang asli: terlihat perangkat mana saja yang membuka dashboard dan kapan terakhir aktif. Satu perangkat bisa dikeluarkan, atau keluar dari semua perangkat lain sekaligus.",
      "Tombol Keluar di menu sekarang hanya mengeluarkan perangkat yang sedang kamu pakai, perangkat lain tetap masuk.",
      "Unduh semua data kini benar-benar mengunduh file berisi semua isian akunmu (termasuk yang tersimpan di server).",
      "Ganti kata sandi dengan konfirmasi dua kali, atau kirim link atur ulang kata sandi ke emailmu. Hapus akun langsung menghapus akun dan semua isiannya.",
      "Pengingat impor mingguan sekarang muncul di atas dashboard pada hari dan jam pilihanmu. Bisa dimatikan di Akun. Pilihan email yang belum berjalan dihapus supaya tidak membingungkan.",
      "PDF rapor dirombak: tata letaknya sama seperti di layar, tabel dan grafik tidak lagi berdempetan atau terpotong, halaman dipotong di antara kartu, dan tombol tidak ikut tercetak.",
      "Gaya dokumen baru: Kaca, panel bening di atas gradasi lembut. Bisa dipakai di media kit, rate card, invoice, dan laporan kampanye.",
      "Setiap PDF (rate card, invoice, kwitansi, media kit, laporan kampanye, rapor) punya tanda kecil \"Dibuat dengan Kreatorku by gamagerplis\" di bagian bawah.",
    ],
  },
  {
    versi: "1.21",
    tanggal: "2026-12-12",
    judul: "Tampilan lebih rapi, To-do lebih gampang, invoice lebih bersih",
    poin: [
      "Periode Instagram sekarang 7, 14, 30, 60, dan 90 hari, sama seperti pilihan di Insight Instagram. Pilihan 180 hari dan 1 tahun yang selalu kosong dihapus. Buka dashboard sekali supaya sinkron menarik angka 14, 60, dan 90 hari.",
      "Ringkasan lebih rapi: tabel Juara per kategori punya kolom yang jelas dan tidak berdempetan, kartu menyesuaikan isinya, dan tidak ada lagi kartu yang berdiri sendiri dengan ruang kosong di sampingnya.",
      "Audiens: kalau Instagram tidak memberi unfollow per hari, sekarang ada perbandingan follow vs unfollow untuk periode yang sama, lengkap dengan angka bersihnya.",
      "Saran AI: Ciri judul yang menaikkan views kini juga membaca kata-kata khas dari judulmu sendiri (tanda \"khas kamu\"), jadi tidak sama untuk semua kreator. Kartu hook terbaik tampil dengan sampul, peringkat, dan kelipatan views.",
      "Ide & Tren: kalau belum ada pencarian Google Indonesia yang pas dengan niche-mu, kamu tetap melihat berita terbaru seputar niche-mu dan tren umum hari ini. Niche yang sudah tersimpan juga langsung terbaca, tidak perlu diisi ulang.",
      "To-do list: cukup satu tombol Tambah tugas. Pilih Endorse atau Non-endorse di dalam formnya.",
      "Tampilan Tabel di To-do list kembali seperti tabel Notion: satu baris per konten dengan kolom Brand, Status konten, Tgl post, Status bayar, Tgl bayar, Fee, Platform, Akun, dan SOW, lengkap dengan label berwarna.",
      "Detail tugas lebih jelas: status sekarang tampil paling atas dalam kotak berwarna (biru dikerjakan, kuning menunggu brand, merah telat, hijau selesai), lengkap dengan langkah berikutnya. Info posting, platform, akun, dan prioritas cukup jadi satu baris; tombol dan label yang tidak bisa diklik dihapus.",
      "Jam unggah sekarang dipilih dari daftar jam (per 15 menit), jadi pasti bisa diisi.",
      "Dokumen brief yang salah unggah bisa diganti atau dihapus. Brief dan naskah yang panjang tampil ringkas dulu, buka semua saat mau mengubah.",
      "Komentar dan aktivitas tampil sebagai timeline bergaris, lengkap dengan tanggal dan jam.",
      "Saran AI dan baca brief lebih cepat. Saran AI yang belum dipakai tetap tersimpan walau detail tugas ditutup. Mau pakai ChatGPT, Claude, atau Gemini milikmu sendiri? Tekan Pakai AI milikmu: perintahnya tersalin dan aplikasinya terbuka.",
      "Pindahkan tugas ke hari ini, besok, lusa, atau minggu depan lewat tombol Pindah di kartu.",
      "Invoice: rekening kedua sekarang ikut tercetak. Kolom rekening kedua baru muncul setelah kamu menekan Tambah rekening kedua. Tulisan meterai dihapus.",
      "Rate card: paket bundling bisa berisi add-on juga.",
      "Kolom yang belum diisi sekarang berwarna abu-abu, jadi tidak terlihat seperti sudah terisi.",
      "Saat tur dimulai, latar di belakang kartu tur jadi gelap dan menu yang sedang dijelaskan disorot, supaya fokus ke tur.",
    ],
  },
  {
    versi: "1.20",
    tanggal: "2026-12-12",
    judul: "Menu Cuan jadi Endorsement, data Instagram langsung terisi",
    poin: [
      "Menu Cuan sekarang bernama Endorsement. Isinya sama: kerja sama brand, invoice, kwitansi, dan rate card.",
      "Setelah dashboard diperbarui, sinkron Instagram otomatis langsung jalan lagi saat kamu membuka dashboard, tanpa menunggu 6 jam. Jadi angka 7 dan 30 hari, views per hari, dan kunjungan profil langsung masuk ke Ringkasan, Audiens, dan Laporan.",
      "Kotak Followers baru di Ringkasan dan grafik follow di Audiens kini memakai followers baru per hari dari Instagram. Sebelumnya grafiknya kosong karena dihitung dari selisih jumlah followers.",
      "Di kartu Hubungkan akun (menu Impor) sekarang tertulis data apa yang tidak dikirim Instagram pada sinkron terakhir, beserta alasannya. Jadi jelas mana yang perlu diisi dari screenshot.",
      "Pesan saat angka masih kosong di Ringkasan, Audiens, dan Laporan sekarang menyarankan tombol Sinkronkan untuk Instagram, bukan langsung upload screenshot.",
    ],
  },
  {
    versi: "1.19",
    tanggal: "2026-12-12",
    judul: "Sinkron Instagram membaca hampir semuanya",
    poin: [
      "Sekali sinkron Instagram, angka total 7 dan 30 hari terakhir langsung terisi tanpa screenshot: views, akun yang dijangkau, interaksi, suka, komentar, dibagikan, disimpan, kunjungan profil, klik link bio, follow dan unfollow, views dari followers vs non-followers, serta views dan interaksi per jenis konten (Reels, Posts).",
      "Views dan interaksi Instagram per hari (30 hari terakhir) ikut ditarik, jadi grafik harian tidak bolong lagi.",
      "Angka dari sinkron diberi tanda \"dari akun terhubung\" di tabel Data per periode. Angka yang kamu isi sendiri tidak pernah ditimpa sinkron.",
      "Jam aktif followers dicoba ulang dengan cara lain setiap sinkron. Penjelasan di Kelengkapan data sekarang hanya menyebut yang memang masih kosong, lengkap dengan cara mengisinya.",
    ],
  },
  {
    versi: "1.18",
    tanggal: "2026-12-11",
    judul: "Tiga gaya tampilan: Ceria, Minimalis, Kaca",
    poin: [
      "Dashboard sekarang punya 3 gaya. Pilih lewat tombol palet (pojok kanan atas di HP, samping nama di laptop), bagian Gaya dashboard. Gaya dan warna bisa dipadukan bebas: 3 gaya x 5 warna.",
      "Ceria: tampilan yang sudah kamu kenal, berwarna dengan ilustrasi lucu.",
      "Minimalis: nada warna lebih lembut, tanpa hiasan, garis tipis, judul polos tanpa coretan. Grafik ikut melembut otomatis.",
      "Kaca: gaya yang lagi tren. Kartu, menu samping, dan popup tembus pandang dengan efek buram di atas latar gradasi yang diambil dari warna pilihanmu.",
      "Ilustrasi ikut gayanya: stiker bergaris tebal di Ceria, garis tipis dengan warna pastel di Minimalis, dan bentuk mengkilap bergradasi dengan pinggiran putih di Kaca. Ikon di samping judul halaman juga tampil lagi di Minimalis dengan gaya garis tipis.",
    ],
  },
  {
    versi: "1.17",
    tanggal: "2026-12-11",
    judul: "To-do mengikuti alur kerja kreator",
    poin: [
      "Status to-do kini mengikuti alur kerja nyata: Tulis storyline, Storyline terkirim ke brand, Take konten, Edit draft video, Draft terkirim ke brand, Siap posting, lalu Selesai. To-do baru selalu mulai dari Tulis storyline, dan konten harian melewati storyline, take, edit, dan posting.",
      "Status hanya pindah lewat tombol konfirmasi di detail tugas. Kirim storyline ke brand muncul setelah storyline ada. Saat menunggu brand ada kotak catatan revisi dengan tombol Revisi (kembali ke langkah sebelumnya dengan tanda revisi) atau lanjut. Video siap diposting meminta tanggal dan jam posting, dan Selesai meminta link videonya. Semua bisa diurungkan.",
      "Take konten dan edit draft video punya batas 3 hari. Lewat dari itu muncul peringatan merah \"Sudah X hari belum di-take\" atau \"Sudah X hari draft video belum dikerjakan\" di kartu, tabel, dan detail.",
      "Storyline punya editor seperti dokumen: unggah brief (.docx, .pdf, .txt, atau screenshot) atau tempel link brief, pilih gaya tulisan (gaya saya, santai, profesional, lucu, storytelling, edukatif, atau tulis sendiri), lalu AI menulis storyline, mengubah gayanya, atau menulis ulang bagian yang kamu blok. Hasil AI selalu tampil sebagai saran dulu.",
      "Export ke Google Docs: akun yang masuk dengan Google bisa langsung membuat dokumennya di Drive (bisa dikomentari brand), dan link-nya otomatis tersimpan di tugas. Akun lain lewat salin-tempel ke dokumen baru.",
      "Form to-do baru lebih ringkas: tanpa checklist, pilar, hook, dan pilihan tahap. Platform bisa TikTok, Instagram, atau TikTok + Instagram (mirroring), dengan pilihan owning untuk endorse. Akun terisi otomatis dari TikTok dan Instagram yang tersambung.",
      "Invoice yang sudah terbit di Cuan langsung membuat to-do endorse di tahap Tulis storyline.",
      "Tabel to-do tidak perlu digeser ke samping lagi: 4 kolom di laptop dan kartu bertumpuk di HP. Filter Semua ada paling depan dan jadi pilihan awal.",
      "Teks penting tidak lagi dipotong dengan titik tiga: judul postingan, nama brand, hook, label, dan catatan tampil utuh di semua menu. Hook terbaikmu di Saran juga tidak lagi berisi judul yang cuma tagar.",
      "Tab dan kartu Story Instagram dihapus dari Postingan dan Ringkasan.",
    ],
  },
  {
    versi: "1.16",
    tanggal: "2026-12-11",
    judul: "Saran jadi Jurus, semua menu saling nyambung",
    poin: [
      "Saran dirombak jadi Jurus: konten siap dibuat yang disusun dari datamu sendiri, misalnya lanjutkan video yang melesat, jawab kata yang dicari penonton di TikTok, pemikat follower, balas komentar jadi video, bangunkan topik lama, dan momen yang memang nyambung dengan niche-mu. Tiap jurus punya judul (plus judul lain), hook 3 detik, isi, ajakan, alasan berangka, dan jadwal di jam terbaikmu.",
      "Jadwal 7 hari kini berisi jurus, bukan judul umum. Ada juga daftar Yang sebaiknya dikurangi: kebiasaan yang di datamu justru menurunkan views.",
      "Ide & Tren: berita umum diganti kata yang dicari penontonmu di TikTok Studio dan yang sedang dicari seputar niche-mu. Usulan judul kini dibuat dari tiap pencarian nyata, jadi tiap topik dapat judul yang berbeda. Momen hanya menawarkan sudut khusus niche kalau memang nyambung; sisanya ditandai sebagai sudut umum.",
      "Bank ide menunjukkan postingan lamamu yang mirip beserta hasilnya, supaya tahu ide itu layak diulang atau perlu sudut lain.",
      "Bikin to-do baru kini lewat 3 langkah pendek: Jenis & judul, Tayang di mana, lalu Jadwal. Tekan Enter untuk lanjut. Jam terbaikmu bisa dipakai dengan sekali ketuk, sekalian mengisi harinya.",
      "Tautan otomatis: ketik nama brand endorse dan to-do langsung tersambung ke kerja samanya di Cuan, lengkap dengan tanggal dan tahapnya. Postingan dari impor atau sinkron yang judulnya cocok langsung tersambung ke to-do-nya dan to-do ikut maju, tanpa tempel link. To-do dari Bank ide atau Saran mencatat asalnya.",
      "Postingan Instagram punya tab terpisah: Reels & carousel, dan Story (views tiap story, story teratas, balasan, klik link, dan yang keluar).",
      "Tombol utama kini selalu berikon dan berwarna penuh, tombol kedua tanpa ikon dengan garis tepi, supaya mudah dibedakan.",
    ],
  },
  {
    versi: "1.15",
    tanggal: "2026-12-11",
    judul: "Ringkasan lebih kaya, Rapor lengkap lagi",
    poin: [
      "Ringkasan punya tiga bagian baru di bawah: Penonton (penonton baru vs kembali, sumber lalu lintas, kata yang dicari penonton, dan perjalanan dari nonton sampai follow), Interaksi (suka, komentar, bagikan, simpan, repost, balasan story beserta jumlahnya per 1.000 views, dan setiap angka per hari), serta Konten & momentum (juara per kategori dengan papan skor postingan, rata-rata views per hari tiap rentang, dan ringkasan Story Instagram).",
      "Kata yang dicari penonton bisa diketuk untuk langsung mencari ide dan judul dari kata itu di Ide & Tren.",
      "Rapor di Laporan kembali lengkap seperti desain sebelumnya: kartu besar dengan nilai rata-rata, nilai A–E per bagian (pertumbuhan views, konsistensi, followers baru, interaksi), tabel tiap platform, grafik views per hari, apa yang berhasil dan yang kurang jalan, resep unggah, cuan, galeri paling melesat, dan rencana 4 minggu. Semua angkanya dari sumber yang sama dengan tabel Data per periode.",
      "Screenshot kini juga membaca Sumber lalu lintas dan Kueri pencarian di TikTok Studio, serta Repost dan Balasan di Instagram Insight.",
      "File ekspor: suka, komentar, bagikan, dan simpan per hari ikut dibaca. Unfollow Instagram per hari dihitung dari followers harian dan follow kalau file-nya tidak menyebut unfollow.",
      "Akun demo kini terisi penuh: angka screenshot untuk semua periode TikTok dan Instagram, audiens Penonton TikTok, interaksi per jenis, dan Story, supaya semua bagian dashboard bisa dicoba. Judul postingan contoh juga tidak lagi kembar.",
    ],
  },
  {
    versi: "1.14",
    tanggal: "2026-12-11",
    judul: "Angka sama persis dengan TikTok dan Instagram",
    poin: [
      "Angka yang di aplikasinya ditulis singkat (mis. TikTok “11,2 rb”) kini juga ditulis singkat di dashboard, tidak lagi dibuat seolah angka pasti. Angka yang di aplikasinya ditulis lengkap (mis. Instagram “16,115”) tetap lengkap.",
      "Pilihan periode Instagram kini sama dengan aplikasinya: 7 hari, 30 hari, 180 hari, 1 tahun, 2 tahun. Gabungan TikTok + Instagram hanya memakai periode yang ada di keduanya (7 hari dan 1 tahun), supaya angkanya tidak dicampur dari rentang berbeda.",
      "Dihapus: grafik dan angka yang tidak disediakan TikTok/Instagram, yaitu total periode yang dihitung dari tanggal unggah postingan, grafik per hari tanpa angka harian asli, “umur × gender” hasil perkiraan, dan jam aktif hari lain yang dikira-kira dari hari yang ada.",
      "Grafik per hari (views, followers) tetap muncul kalau kamu mengimpor file ekspor atau datanya datang dari sinkron akun.",
      "Jam aktif hanya menampilkan hari yang benar-benar ada datanya. Total followers ditulis lengkap seperti di aplikasinya.",
      "Dihapus juga hitungan buatan dashboard yang tidak ada di TikTok/Instagram: engagement rate, “× median / dari biasanya”, jam unggah terbaik, corong per 1.000 views, respons per 1.000 views, peta kualitas konten, nilai A–E dan pola di Rapor, serta rata-rata durasi video. Yang tersisa hanya angka yang memang ditampilkan aplikasinya, dari sinkron akun, atau dari file ekspor.",
      "Ringkasan: kotak ketiga kini “Suka” (TikTok, dengan komentar dan bagikan di bawahnya) atau “Interaksi” (Instagram), persis seperti di aplikasinya. Tabel Data per periode TikTok memakai nama kotak di TikTok Studio: Tayangan postingan, Tampilan profil, Suka, Komentar, Bagikan, Total penonton, Penonton baru, Pengikut neto.",
      "Audiens TikTok kini dipisah seperti di TikTok Studio: Pengikut (dari tab Pengikut) dan Penonton (dari tab Penonton), masing-masing dengan gender, umur, lokasi, dan jam aktif. Instagram menampilkan Followers, Net, Follows, Unfollows. Persen ditulis seperti di aplikasinya (55% atau 41,4%). Data audiens TikTok yang tersimpan sebelumnya masuk ke Pengikut; upload ulang screenshot tab Penonton untuk mengisi bagian Penonton.",
      "Rapor di Laporan kini berisi tabel angka tiap platform dibanding periode sebelumnya, grafik per hari (kalau ada), postingan teratas, dan cuan. Media kit memakai followers, views 28/30 hari, dan demografi followers seperti di aplikasinya.",
      "Baru di Impor: panel “Data apa saja dari tiap sumber” yang menjelaskan data apa yang didapat dari screenshot TikTok/Instagram, file ekspor CSV/XLSX, dan sinkron akun, plus grafik mana butuh data dari mana. Kalau ada grafik yang tidak muncul, ketuk “Kenapa ada grafik yang tidak muncul?” di Ringkasan, Audiens, atau Laporan.",
    ],
  },
  {
    versi: "1.13",
    tanggal: "2026-12-10",
    judul: "Tur fitur untuk pengguna baru",
    poin: [
      "Pengguna baru disambut tur singkat yang berpindah ke setiap menu dan menjelaskan isinya, dari Impor data sampai Pengaturan. Menu yang sedang dijelaskan ditandai di samping.",
      "Tur bisa dilewati kapan saja, dan diputar lagi dari Pengaturan → Tur fitur.",
      "Teman yang kamu undang kini bisa mendaftar sendiri lewat link daftar khusus, lalu mengonfirmasi lewat email. Nama panggilan yang diisi saat daftar langsung dipakai untuk menyapa.",
      "Perbaikan Gemini (baca screenshot dan storyline AI): kalau model lama sudah tidak ada, aplikasi otomatis mencari model Gemini Flash yang aktif di kuncimu. Kalau server Gemini sedang penuh, aplikasi mencoba ulang dulu, dan pesannya kini menyebut penyebab yang sebenarnya, bukan lagi “Model Gemini sedang tidak tersedia”.",
      "Data per periode: tanggal tiap kolom kini kamu yang tentukan. Ketuk tanggal di atas kolom (mis. 7 hari) lalu pilih tanggal akhirnya sesuai screenshot, misalnya 8 Des untuk periode 2–8 Des. Angka yang kamu isi ikut pindah ke tanggal itu, dan Ringkasan memakai tanggal yang sama.",
    ],
  },
  {
    versi: "1.12",
    tanggal: "2026-12-10",
    judul: "Ide & Tren kini hanya menampilkan yang sesuai niche-mu",
    poin: [
      "Langkah baru di Ide & Tren: pastikan niche-mu dulu. Aplikasi menebak dari hashtag postinganmu (lengkap dengan jumlah postingan dan rata-rata views tiap hashtag), lalu kamu pilih, tambah, atau hapus kata kuncinya. Kreator baru bisa memilih niche umum seperti Karier, Beauty, atau Kuliner.",
      "Tren hari ini hanya menampilkan pencarian Google Indonesia yang masuk niche-mu. Tren di luar niche tidak ditampilkan lagi.",
      "Baru: berita 3 hari terakhir dengan kata kunci niche-mu, masing-masing bisa langsung dijadikan ide.",
      "Baru: Inspo di TikTok & Instagram. Setiap kata kunci niche punya tombol untuk membuka pencarian dan hashtag-nya langsung di TikTok dan Instagram.",
      "Cari ide memakai kata kunci niche-mu, dan storyline AI di To-do list ikut memakai niche yang sudah kamu pastikan.",
    ],
  },
  {
    versi: "1.11",
    tanggal: "2026-12-10",
    judul: "To-do list: tabel ala Notion, detail ala Trello, dan storyline dari brief",
    poin: [
      "Tampilan baru Tabel di To-do list, seperti tabel Notion: brand, status konten, tanggal posting, platform, akun, status bayar, tanggal bayar, fee, dan SOW dalam satu baris. Status, tanggal, platform, akun, dan status bayar bisa diubah langsung di tabel. Baris Total menjumlah fee yang sudah lunas dan yang belum.",
      "Pilihan “Tayang di”: Akun sendiri, Mirroring (video yang sama diunggah di TikTok dan Instagram), atau Owning (diunggah di akun brand). Konten mirroring muncul di filter TikTok maupun Instagram, dan link postingan kedua platform bisa disimpan.",
      "Detail tugas dirombak seperti kartu Trello: kolomnya terlihat di atas, label dan tanggal, lalu bagian Progres, Brief dari brand, Storyline, Checklist, Lampiran & ide, dan Info konten. Komentar & aktivitas ada di sisi kanan (di HP: paling bawah).",
      "Semua perubahan di detail tugas kini tersimpan otomatis. Tidak perlu lagi menekan Simpan.",
      "Checklist punya garis progres dan tiap item bisa diberi tanggal. Item yang lewat tanggal berwarna merah.",
      "Brief dari brand bisa diubah dengan tombol Ubah. Dari brief itu, tekan “Buat storyline” untuk dibuatkan storyline oleh AI sesuai niche-mu di Media kit dan gaya naskah-naskah lamamu (pilih naskah mana yang dijadikan contoh). Pakai kunci Gemini gratis milikmu, atau “Salin perintah” untuk ditempel ke ChatGPT, Gemini, atau Claude.",
      "Storyline + Google Docs: tempel link Google Docs supaya brand bisa merevisi langsung di sana. Tombol “Buat dokumen baru” membuka Google Docs dan ikut menyalin storyline-mu. Saat langkah “Kirim storyline ke brand”, link dokumennya bisa disalin sekali tekan.",
      "Kegiatan otomatis (rate disetujui, invoice terkirim, revisi diminta) kini dibedakan dari komentar yang kamu tulis sendiri.",
      "Perbaikan: tombol di bagian bawah popup tidak lagi tertutup menu bawah di HP.",
    ],
  },
  {
    versi: "1.10",
    tanggal: "2026-12-10",
    judul: "Menu Pengaturan, pilihan bahasa, dan dua rekening bank",
    poin: [
      "Menu baru: Pengaturan. Akun dan Apa yang baru kini ada di dalamnya, jadi menu utama lebih ringkas. Tanda “baru” muncul di Pengaturan kalau ada pembaruan.",
      "Pilih bahasa di Pengaturan: Bahasa Indonesia, English, atau Bahasa Melayu. Menu, judul halaman, dan Ringkasan sudah diterjemahkan; halaman lain menyusul bertahap.",
      "Menu Tugas berganti nama menjadi To-do list.",
      "Cuan → Data penagih: kini bisa mengisi dua rekening bank. Rekening kedua boleh atas nama yang sama atau berbeda.",
      "Saat membuat invoice, pilih rekening tujuan: rekening 1, rekening 2, atau keduanya sekaligus tercetak di invoice.",
    ],
  },
  {
    versi: "1.9",
    tanggal: "2026-12-10",
    judul: "Ringkasan ikut periode yang kamu pilih, dan angka kosong bisa langsung diisi",
    poin: [
      "Pilih 7, 30, 90 hari atau 1 tahun: SEMUA bagian di Ringkasan ikut berubah, termasuk kotak paling atas (dulu selalu “Minggu ini”), target, temuan, jam unggah terbaik, postingan teratas, dan kalender.",
      "Pilihan periode sama dengan aplikasinya: TikTok 7/28/60 hari/1 tahun, Instagram 7/14/30/60/90 hari/1 tahun. Pilihan “Semua” dihapus dari Ringkasan.",
      "Baru: pilihan Gabungan untuk melihat TikTok + Instagram sekaligus. Kalau tanggal data terbaru kedua platform berbeda, tanggal masing-masing ditulis.",
      "Kartu “Angka akun dari screenshot” dihapus. Angkanya kini masuk ke tempatnya: views, followers baru, engagement, dan kunjungan profil di kotak atas, plus kartu baru “Dari mana views-mu” (followers vs belum follow, views per jenis konten).",
      "Engagement Instagram kini terisi dari interaksi per jenis konten di screenshot Insight (mis. Story + Reels + Foto).",
      "Angka yang belum ada bisa langsung diisi: tekan “+ Isi angka” di kotaknya. Angka yang salah bisa diganti lewat “Ubah”. Setiap angka menulis asalnya: dari screenshot, dari data per hari, dihitung, atau diisi sendiri.",
      "Kalau data terbarumu belum sampai hari ini (mis. file TikTok berisi sampai 1 Des), “28 hari terakhir” memakai 28 hari terakhir yang ada datanya, dan tanggalnya ditulis. Angka tidak lagi kosong hanya karena beberapa hari terakhir belum diimpor.",
      "Target kini disesuaikan dengan periode (target bulanan × panjang periode) dan memakai angka yang sama dengan kotak di sebelahnya. Followers yang minus dihitung 0: lingkarannya tidak lagi berputar mundur.",
      "Bahasa lebih sederhana: “median” diganti “biasanya”, dan temuan seperti ritme posting kini dijelaskan dengan kalimat biasa (mis. “Video yang diunggah sehari setelah video sebelumnya dapat 2,5× views dari biasanya”).",
      "Perbandingan dengan periode sebelumnya hanya muncul kalau angkanya benar-benar sebanding.",
      "Baru di Impor data: tabel “Data per periode”. Isinya semua angka per periode (7 hari sampai 1 tahun) dan per hari, sama persis dengan yang dipakai Ringkasan. Sel kosong bisa diisi, angka yang salah bisa diubah, dan tiap angka diberi tanda asalnya.",
    ],
  },
  {
    versi: "1.8",
    tanggal: "2026-12-10",
    judul: "Angka akun dari screenshot kini tampil, dan periodenya bisa kamu pilih",
    poin: [
      "Baru di Ringkasan: kartu “Angka akun dari screenshot”. Isinya views, penonton unik, kunjungan profil, klik link bio, dan followers bersih untuk tiap rentang yang pernah kamu upload (mis. 7, 30, 60 hari), lengkap dengan tanggalnya.",
      "Di kartu itu juga ada: berapa orang membuka profil per 1.000 views, persen pengunjung profil yang klik link bio, views dari followers vs bukan followers, views per jenis konten, dan perbandingan rentang pendek dengan hari-hari sebelumnya (mis. 7 hari terakhir vs 23 hari sebelumnya).",
      "Kotak “Minggu ini” dan kartu Views, Engagement, Followers baru, dan Kunjungan profil di Ringkasan kini memakai angka dari screenshot Insight kalau rentangnya sama dengan periode yang dipilih (mis. 7 hari). Tanggal persisnya selalu ditulis.",
      "Instagram tanpa postingan baru tidak lagi tampil “0 views”. Angka yang tidak diketahui tampil “–” beserta cara mengisinya, dan grafik views per hari menjelaskan kenapa kosong.",
      "Kelengkapan data Instagram kini menghitung kunjungan profil dan followers dari screenshot. Sebelumnya tetap tertulis “belum ada” walau sudah kamu upload.",
      "Layar cek: kalau screenshot tidak memperlihatkan tanggal, pilih sendiri periodenya (Instagram 7/14/30/60/90 hari, TikTok 7/28/60/365 hari) dan tanggal akhirnya. Periode yang terbaca otomatis juga bisa diganti lewat “Salah? Pilih sendiri”.",
      "Rentang yang salah tersimpan bisa dihapus dari kartu Angka akun.",
    ],
  },
  {
    versi: "1.7",
    tanggal: "2026-12-10",
    judul: "Screenshot TikTok tidak lagi terbaca sebagai Instagram",
    poin: [
      "Platform screenshot ditentukan dari tulisan di layar (mis. tab Ikhtisar · Konten · Penonton · Pengikut · LIVE = TikTok Studio), bukan tebakan AI. Buktinya ditampilkan di layar cek.",
      "Di layar cek ada tombol TikTok / Instagram di tiap screenshot untuk membetulkan platform. Kalau platform belum pasti, kamu wajib memilih dulu sebelum menyimpan; ada tombol “Semuanya dari” untuk memilih sekaligus.",
      "Angka yang terbaca (angka akun, negara, kota, umur, gender, penonton baru) ditampilkan apa adanya. Tekan “Ada yang salah? Ubah” untuk mengubah, menghapus, atau menambah baris sebelum disimpan.",
      "Kota TikTok dihitung per negara. Kota dari negara lain (mis. lembar “Spanyol”) tidak lagi dicampur dengan kota di negara penonton terbanyakmu.",
      "Perbaikan: tombol Simpan di layar cek tidak lagi tertutup menu bawah di HP.",
      "Perbaikan: isian yang sudah kamu ketik di sebuah kartu tidak hilang saat halaman di-scroll.",
    ],
  },
  {
    versi: "1.6",
    tanggal: "2026-12-10",
    judul: "Fokus ke angka yang pasti ada",
    poin: [
      "Dihapus: jangkauan (TikTok dan Instagram, termasuk jangkauan per hari), rata-rata durasi tonton, ditonton sampai habis, followers baru per postingan, dan simpan di TikTok. Angka ini sering kosong atau tidak bisa diambil, jadi tidak lagi ditampilkan.",
      "Engagement TikTok kini dihitung dari suka, komentar, dan bagikan. Simpan hanya dihitung untuk Instagram.",
      "Baru di Ringkasan: kartu “Apa yang bikin penonton bergerak”, berisi komentar, bagikan, dan simpan (Instagram) per 1.000 views untuk tiap topik, supaya kamu tahu topik mana untuk menjangkau orang baru dan mana untuk memancing obrolan.",
      "Temuan baru: ritme posting (jeda antar postingan vs views), caption bertanya vs komentar, dan format Instagram yang paling sering disimpan. Temuan dibatasi 6 kartu, sisanya bisa dibuka.",
      "Saran minggu ini: saran “Tutup caption dengan pertanyaan” kalau datamu menunjukkan caption bertanya memancing lebih banyak komentar.",
      "Grafik durasi di halaman Postingan kini menyebut panjang video yang paling banyak ditonton.",
      "Laporan kampanye untuk brand memakai views, interaksi, engagement, dan bagikan (plus simpan untuk Instagram).",
      "Perbaikan: temuan “Durasi paling efektif” hanya muncul kalau durasi itu memang di atas biasanya.",
      "Perbaikan: halaman Ringkasan di HP tidak lagi bisa tergeser ke samping.",
    ],
  },
  {
    versi: "1.5",
    tanggal: "2026-12-10",
    judul: "Impor lebih praktis dan aman",
    poin: [
      "Satu kotak untuk file ekspor dan screenshot, boleh dicampur dan banyak sekaligus.",
      "Screenshot bisa langsung terbaca memakai kunci Gemini gratis milikmu sendiri (sekali setel). Cara salin-tempel ke ChatGPT/Gemini/Claude tetap ada, kini dengan tombol Tempel.",
      "Layar “Cek dulu sebelum disimpan”: lihat periode beserta buktinya, angka yang terbaca, dan koreksi kalau ada yang salah baca.",
      "Periode harus terbukti dari isi screenshot (tulisan tanggal, “vs.”, sumbu grafik, atau angka yang sama persis). Screenshot tanpa bukti tidak menyimpan angka total akun, jadi data 30 dan 60 hari tidak tertukar.",
      "Angka yang berbeda dengan data tersimpan di periode yang sama tidak lagi ditimpa diam-diam: kamu yang memilih.",
      "Tombol “Batalkan impor ini” mengembalikan data ke sebelum impor terakhir.",
      "Daftar “Perlu diperbarui” menunjukkan data yang basi atau belum ada, beserta langkah memperbaikinya.",
      "Halaman Apa yang baru ini.",
      "Perbaikan: kunci Gemini format baru (diawali “AQ.”) sekarang diterima.",
    ],
  },
  {
    versi: "1.4",
    tanggal: "2026-12-10",
    judul: "Angka yang tidak ambigu",
    poin: [
      "Tiap angka per platform diambil dari satu sumber; angka harian tidak lagi dicampur dengan angka seumur postingan.",
      "Perbandingan dengan periode sebelumnya hanya muncul kalau kedua periode lengkap dan sebanding. Kalau tidak, tampil “–” beserta alasannya.",
      "Jangkauan tidak lagi diisi dengan views.",
      "Grafik followers TikTok ditampilkan sebagai naik/turun bersih, dan rentang tanpa data ditandai, bukan dianggap nol.",
      "Unduh data analitik saja (tanpa data pribadi) dari halaman Akun.",
    ],
  },
  {
    versi: "1.3",
    tanggal: "2026-12-10",
    judul: "Instagram dan screenshot",
    poin: [
      "Hubungkan Instagram lewat login Meta.",
      "Kelengkapan data per platform: terlihat data apa yang belum terbaca dan cara melengkapinya.",
      "Baca screenshot insight gratis lewat AI milikmu sendiri.",
      "Persentase audiens Instagram terbaca; angka akun disimpan per rentang tanggal dan dicek silang.",
    ],
  },
  {
    versi: "1.2",
    tanggal: "2026-12-10",
    judul: "Kerja dan cuan",
    poin: [
      "Ide & Tren dengan Google Trends langsung, pencarian kata kunci, dan kalender momen.",
      "Tugas: alur endorse dari rate card sampai insight, kolom Followup brand, dan link postingan.",
      "PDF dokumen langsung terunduh dan muat dalam satu halaman.",
      "Form konten, tabel, dan peta kota dirombak; landing page baru.",
    ],
  },
  {
    versi: "1.1",
    tanggal: "2026-12-09",
    judul: "Hubungkan akun",
    poin: [
      "Hubungkan TikTok supaya data masuk otomatis.",
      "5 tema warna, akun demo, dan grafik yang lebih mudah dibaca.",
      "Postingan: tampilan kartu, kalender, dan tabel.",
      "Laporan: rapor performa, media kit, dan laporan kampanye. Invoice dan rate card dengan 6 gaya.",
      "Saran: rencana 7 hari, seri, daur ulang, dan eksperimen.",
    ],
  },
  {
    versi: "1.0",
    tanggal: "2026-12-03",
    judul: "Rilis pertama",
    poin: [
      "Website online dengan login.",
      "Impor file ekspor TikTok, Instagram, YouTube, dan Facebook (CSV/Excel).",
      "Ringkasan, saran mingguan, dan audiens.",
    ],
  },
];

export const VERSI = RILIS[0].versi;
const KEY = "cd-rilis-dilihat";
const EV = "cd-rilis";

/** true kalau versi terbaru belum pernah dibuka di perangkat ini. */
export function useRilisBaru() {
  const [baru, setBaru] = useState(false);
  useEffect(() => {
    const cek = () => {
      try {
        setBaru(localStorage.getItem(KEY) !== VERSI);
      } catch {
        setBaru(false);
      }
    };
    cek();
    window.addEventListener(EV, cek);
    return () => window.removeEventListener(EV, cek);
  }, []);
  return baru;
}

export function tandaiRilisDilihat() {
  try {
    localStorage.setItem(KEY, VERSI);
  } catch {}
  window.dispatchEvent(new Event(EV));
}
