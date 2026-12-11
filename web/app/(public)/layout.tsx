import { PublicFooter, PublicHeader } from "@/components/public/Chrome";
import { TautanUndangan } from "@/components/public/AuthForms";
import { ModeTerang } from "@/components/public/ModeTerang";

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh bg-page text-on-page">
      <ModeTerang />
      <TautanUndangan />
      <PublicHeader />
      {children}
      <PublicFooter />
    </div>
  );
}
