import { Prose } from "@/components/public/Chrome";
import { SITE } from "@/lib/site";

export const metadata = { title: "Privacy Policy" };

/** Terjemahan Inggris dari /privasi. Isinya harus selalu sama dengan versi Indonesia. */
export default function Page() {
  return (
    <Prose title="Privacy Policy" updated="17 December 2026" en lain="/privasi">
      <p>{SITE.name} (kreatorku.my.id) is operated by {SITE.brand}. This page explains what data we collect, why, and your rights under Indonesia&apos;s Personal Data Protection Law (Law No. 27 of 2022).</p>
      <h2>Data we collect</h2>
      <ul>
        <li>Account: name, email, and password (stored as a hash).</li>
        <li>Insight data you upload from TikTok, Instagram, YouTube, and Facebook (numbers per post, audience demographics).</li>
        <li>Numbers from analytics screenshots. Screenshots are not uploaded to our servers: you read them with the AI app of your choice (ChatGPT, Gemini, Claude) and paste the table of numbers, and only those numbers are stored.</li>
        <li>If you connect a TikTok or Instagram account: username, profile picture, follower count, your posts with their numbers (views, likes, comments, shares, saves), and for Instagram also follower demographics (age, gender, city, country) and online hours. We only read; we never post, send messages, or change anything on your account.</li>
        <li>Content you create: content plans, tasks, ideas, brand deals, invoices, rate cards.</li>
        <li>Billing details for invoices: account holder name, national ID number (NIK), tax ID (NPWP), phone number, bank account, and signature.</li>
        <li>Purchase data: name, email, WhatsApp number, and lynk.id order number, plus the time and device when the sign-up link was used. Used to verify purchases and help with account issues, and kept as long as your account exists.</li>
        <li>Technical data: sign-in and device logs, for security and the per-account device limit (kept for 90 days).</li>
        <li>Error reports: if a page hits an error, we record the error message, page, browser type, and app version, without your name, email, or data. These reports are used to fix problems and are deleted automatically within a few days.</li>
      </ul>
      <h2>What we use it for</h2>
      <ul>
        <li>Showing you your dashboard, weekly tips, and reports.</li>
        <li>Creating invoices, receipts, and rate cards that you download yourself.</li>
        <li>Sending important emails (verification, password reset, billing). Promotional emails only if you agree.</li>
      </ul>
      <p>We do not sell your data and do not share it with brands or advertisers. Brands have no access to this website.</p>
      <h2>Third parties that help us</h2>
      <ul>
        <li>Cloudflare, to run the website and secure its traffic (global network, including servers close to Indonesia).</li>
        <li>Supabase, for accounts, the database, and image storage (servers in Singapore).</li>
        <li>TikTok and Meta (Instagram), only if you connect an account, as the source of your insight data.</li>
        <li>Google Gemini, only if you add your own Gemini key for AI features (e.g. drafting a storyline). Requests go directly from your browser to Google using your key; the key is stored only in your browser.</li>
        <li>A transactional email provider, and lynk.id where access is purchased.</li>
      </ul>
      <p>Because some servers are outside Indonesia, your data may be transferred abroad with equivalent protection, in line with Article 56 of the Personal Data Protection Law.</p>
      <h2>Security</h2>
      <p>Connections use HTTPS. Every row of data in the database can only be read by the account that owns it. Billing details are used only for invoices. Access tokens for TikTok and Instagram accounts are stored encrypted (AES-256) and are used only by our server to fetch your insight data.</p>
      <h2>Your rights</h2>
      <ul>
        <li>Access and download all your data (Settings → Account → Data &amp; delete account → Download all data).</li>
        <li>Correct your data at any time.</li>
        <li>Withdraw consent (AI features, promotional emails) at any time.</li>
        <li>Disconnect your TikTok or Instagram account at any time on the Import data page (Disconnect button). The token is deleted immediately. You can also remove access from your TikTok settings (Security → App permissions) or Instagram settings (Apps and websites).</li>
        <li>Delete your account and all your data, from the app or on the <a href="/delete-account" className="text-link underline">/delete-account</a> page.</li>
      </ul>
      <h2>How long we keep data</h2>
      <p>Data is kept while your account is active. After the account is deleted, data is removed from our systems immediately and from backups within 30 days. Purchase records are kept separately as required for tax purposes.</p>
      <h2>Age</h2>
      <p>This service is for users aged 18 and over.</p>
      <h2>Data breaches</h2>
      <p>If a data breach occurs, we notify affected users and the authorities within 3 × 24 hours.</p>
      <h2>Contact</h2>
      <p>Questions about personal data: {SITE.privacyEmail}.</p>
    </Prose>
  );
}
