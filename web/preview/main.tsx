import { motion } from "motion/react";
import { useEffect } from "react";
import { createRoot } from "react-dom/client";
import "./preview.css";
import { AppShell } from "@/components/shell/AppShell";
import { AudiensView } from "@/components/views/AudiensView";
import { PostinganView } from "@/components/views/PostinganView";
import { RingkasanView } from "@/components/views/RingkasanView";
import { SaranView } from "@/components/views/SaranView";
import { AkunView } from "@/components/views/AkunView";
import { CuanView } from "@/components/views/CuanView";
import { IdeView } from "@/components/views/IdeView";
import { ImporView } from "@/components/views/ImporView";
import { LaporanView } from "@/components/views/LaporanView";
import { TugasView } from "@/components/views/TugasView";
import { usePathname } from "next/navigation";

function View({ path }: { path: string }) {
  if (path.startsWith("/saran")) return <SaranView />;
  if (path.startsWith("/postingan")) return <PostinganView />;
  if (path.startsWith("/audiens")) return <AudiensView />;
  if (path.startsWith("/tugas")) return <TugasView />;
  if (path.startsWith("/ide")) return <IdeView />;
  if (path.startsWith("/cuan")) return <CuanView />;
  if (path.startsWith("/laporan")) return <LaporanView />;
  if (path.startsWith("/impor")) return <ImporView />;
  if (path.startsWith("/akun")) return <AkunView />;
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
