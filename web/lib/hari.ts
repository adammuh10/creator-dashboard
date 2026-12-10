/** Tanggal hari ini (zona waktu perangkat) sebagai YYYY-MM-DD. Data contoh ikut bergeser
 *  setiap hari supaya akun demo selalu terlihat "baru", tanpa tanggal yang basi. */
export const TODAY = new Date().toLocaleDateString("sv-SE");
export const isoRel = (days: number) => {
  const d = new Date(`${TODAY}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
};
