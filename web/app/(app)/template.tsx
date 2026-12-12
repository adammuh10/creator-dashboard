export default function Template({ children }: { children: React.ReactNode }) {
  // Animasi masuk halaman lewat CSS supaya jalan di GPU dan tidak tersendat saat halaman berat dimuat di HP.
  return <div className="hal-masuk">{children}</div>;
}
