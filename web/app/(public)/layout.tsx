import { PublicFooter, PublicHeader } from "@/components/public/Chrome";

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh bg-page text-on-page">
      <PublicHeader />
      {children}
      <PublicFooter />
    </div>
  );
}
