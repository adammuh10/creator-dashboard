import { Prose } from "@/components/public/Chrome";
import { SITE } from "@/lib/site";

export const metadata = { title: "Terms of Service" };

/** Terjemahan Inggris dari /syarat. Isinya harus selalu sama dengan versi Indonesia. */
export default function Page() {
  return (
    <Prose title="Terms of Service" updated="17 December 2026" en lain="/syarat">
      <p>By creating an account on {SITE.name} (kreatorku.my.id), you agree to the following terms and to the <a href="/privacy" className="text-link underline">Privacy Policy</a>.</p>
      <h2>Account</h2>
      <ul>
        <li>You are 18 or older and provide a valid email address.</li>
        <li>You are responsible for keeping your account password safe.</li>
        <li>One account per person. Accounts may not be shared. An account can be signed in on several devices at once up to the current limit (currently 2 devices); beyond that, the oldest device is signed out automatically.</li>
      </ul>
      <h2>Use</h2>
      <ul>
        <li>This website is for creators to manage their own content. Any data you upload must be yours or data you have the right to use.</li>
        <li>You may not use the service for unlawful activity or to disrupt the system.</li>
        <li>When you connect TikTok or Instagram, you are also bound by that platform&apos;s terms. We only read insight data from your own account.</li>
      </ul>
      <h2>Numbers and tips</h2>
      <p>Weekly tips, AI readings, and automatic rate cards are calculated from your data as guidance, not a guarantee of results. Check numbers read by AI before saving them. Tax calculations on invoices are estimates based on standard rates; tax obligations remain the user&apos;s responsibility.</p>
      <h2>Access and payment</h2>
      <ul>
        <li>Access is purchased through lynk.id. The price and access period are shown on the purchase page before you pay.</li>
        <li>After payment, a personal sign-up link is sent to the WhatsApp number or email used for the purchase, within 24 hours. The link works only once, to create one account, and may not be shared.</li>
        <li>Payments already made are not refunded, unless there is a billing error or the sign-up link cannot be used and we do not fix it. If a payment is refunded, its sign-up link is revoked or the account created from that purchase is deactivated.</li>
      </ul>
      <h2>Termination</h2>
      <p>You can delete your account at any time. We may deactivate accounts that violate these terms, including shared accounts or accounts created without a purchase, after giving notice.</p>
      <h2>Changes</h2>
      <p>If these terms change, we will let you know by email or in the app before the changes take effect.</p>
      <h2>Contact</h2>
      <p>{SITE.email}</p>
    </Prose>
  );
}
