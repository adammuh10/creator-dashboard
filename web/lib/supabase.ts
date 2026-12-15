import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
// Supabase sekarang menyebutnya "publishable key"; nama lama "anon key" tetap didukung.
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

/** true kalau kunci Supabase sudah diisi; kalau belum, website jalan di mode demo. */
export const supabaseReady = Boolean(url && key);

/** Permintaan login/perpanjang sesi diberi batas waktu 10 detik. Tanpa ini, jaringan HP yang menggantung
 *  bisa membuat aplikasi tertahan di layar pemuat selamanya. */
const fetchAuth: typeof fetch = (input, init) => {
  const u = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
  if (!init?.signal && u.includes("/auth/v1/") && typeof AbortSignal.timeout === "function") return fetch(input, { ...init, signal: AbortSignal.timeout(10000) });
  return fetch(input, init);
};

let client: SupabaseClient | null = null;
export function supabase(): SupabaseClient | null {
  if (!supabaseReady || typeof window === "undefined") return null;
  if (!client) client = createClient(url!, key!, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }, global: { fetch: fetchAuth } });
  return client;
}
