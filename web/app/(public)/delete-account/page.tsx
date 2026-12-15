import { Prose } from "@/components/public/Chrome";
import { HapusAkun } from "@/components/public/HapusAkun";

export const metadata = { title: "Delete account" };

/** Terjemahan Inggris dari /hapus-akun. Isinya harus selalu sama dengan versi Indonesia. */
export default function Page() {
  return (
    <Prose title="Delete account" updated="3 December 2026" en lain="/hapus-akun">
      <p>This page can be opened without going through the app menu. Deletion is permanent.</p>
      <ul>
        <li>Account data, content, tasks, ideas, imported data, brand deals, invoices, rate cards, and billing details are deleted immediately.</li>
        <li>Copies in backups are removed within 30 days.</li>
        <li>Any Pro subscription is stopped automatically.</li>
        <li>Download your invoice archive first if you still need it for tax purposes.</li>
      </ul>
      <HapusAkun en />
    </Prose>
  );
}
