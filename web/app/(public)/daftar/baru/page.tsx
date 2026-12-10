import { DaftarForm } from "@/components/public/AuthForms";
// Link daftar khusus yang dibagikan langsung oleh pemilik; tidak ditautkan dari situs dan tidak diindeks.
export const metadata = { title: "Daftar", robots: { index: false, follow: false } };
export default function Page() {
  return <DaftarForm />;
}
