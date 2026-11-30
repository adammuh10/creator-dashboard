import { motion } from "motion/react";
import { useEffect } from "react";
import { createRoot } from "react-dom/client";
import "./preview.css";
import { AppShell } from "@/components/shell/AppShell";
import { AudiensView } from "@/components/views/AudiensView";
import { PostinganView } from "@/components/views/PostinganView";
import { RingkasanView } from "@/components/views/RingkasanView";
import { SaranView } from "@/components/views/SaranView";
import { Segera } from "@/components/views/Segera";
import { usePathname } from "next/navigation";

const SEGERA: Record<string, [string, string[]]> = {
  "/tugas": ["Tugas", ["Hari ini, papan per tahap, kalender bulanan", "Tugas otomatis mundur dari tanggal terbit", "Seret ide ke tanggal di jam terbaik"]],
  "/ide": ["Ide & Tren", ["Bank ide", "Hashtag yang dipantau, dihitung dari postinganmu", "Saran topik AI dan tombol ke Google Trends / TikTok Creative Center"]],
  "/cuan": ["Cuan", ["Kerja sama (deal yang sudah disepakati)", "Invoice: data penagih, tanda tangan, pajak & gross-up, unduh PDF, arsip", "Rate card: isi manual atau hitung otomatis, unduh PDF/PNG"]],
  "/laporan": ["Laporan", ["Laporan mingguan dan bulanan", "Unduh PDF"]],
  "/impor": ["Impor data", ["Upload file ekspor TikTok Studio, Meta Business Suite, YouTube Studio", "Upload screenshot insight (dibaca otomatis)", "Pratinjau dan cek angka sebelum disimpan"]],
  "/akun": ["Akun", ["Profil dan keamanan", "Langganan", "Privasi & data: unduh data, izin AI, hapus akun"]],
};

function View({ path }: { path: string }) {
  if (path.startsWith("/saran")) return <SaranView />;
  if (path.startsWith("/postingan")) return <PostinganView />;
  if (path.startsWith("/audiens")) return <AudiensView />;
  const s = SEGERA[path];
  if (s) return <Segera title={s[0]} items={s[1]} />;
  return <RingkasanView />;
}

function App() {
  const path = usePathname();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [path]);
  return (
    <AppShell>
      <motion.div key={path} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}>
        <View path={path} />
      </motion.div>
    </AppShell>
  );
}

createRoot(document.getElementById("root")!).render(<App />);
