// Dibuat ulang di setiap perpindahan halaman, sehingga transisi masuk selalu berjalan.
export default function SiteTemplate({ children }: { children: React.ReactNode }) {
  return <div className="page-enter">{children}</div>;
}
