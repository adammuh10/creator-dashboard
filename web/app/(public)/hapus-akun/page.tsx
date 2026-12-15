import { Prose } from "@/components/public/Chrome";
import { HapusAkun } from "@/components/public/HapusAkun";

export const metadata = { title: "Hapus akun" };

export default function Page() {
  return (
    <Prose title="Hapus akun" updated="3 Desember 2026" lain="/delete-account">
      <p>Halaman ini bisa dibuka tanpa masuk ke menu aplikasi. Penghapusan bersifat permanen.</p>
      <ul>
        <li>Data akun, konten, tugas, ide, data impor, kerja sama, invoice, rate card, dan data penagih dihapus seketika.</li>
        <li>Salinan di cadangan hilang paling lambat 30 hari.</li>
        <li>Langganan Pro dihentikan otomatis.</li>
        <li>Unduh arsip invoice dulu kalau masih perlu untuk pajak.</li>
      </ul>
      <HapusAkun />
    </Prose>
  );
}
