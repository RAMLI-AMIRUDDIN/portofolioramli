import type { Metadata, Viewport } from "next";
import "@fontsource/public-sans/400.css";
import "@fontsource/public-sans/600.css";
import "@fontsource/bricolage-grotesque/600.css";
import "@fontsource/bricolage-grotesque/700.css";
import "@fontsource/newsreader/600.css";
import "@fontsource/inter/400.css";
import "@fontsource/inter/600.css";
import "@fontsource/inter/700.css";
import "@fontsource/newsreader/400-italic.css";
import "./globals.css";
import { Analytics } from "@vercel/analytics/next";
import { getProfile } from "@/lib/data";
import { siteUrl } from "@/lib/format";

export async function generateMetadata(): Promise<Metadata> {
  const p = await getProfile().catch(() => null);
  if (!p) return { metadataBase: new URL(siteUrl()), title: "Portofolio" };
  const title = `${p.full_name}`;
  return {
    metadataBase: new URL(siteUrl()),
    title: { default: title, template: `%s | ${p.short_name}` },
    description: `${p.headline}. ${p.summary}`.slice(0, 300),
    openGraph: { type: "profile", locale: "id_ID", title, description: p.headline, siteName: `Portofolio ${p.short_name}` },
    twitter: { card: "summary_large_image" },
  };
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f8f9fa" },
    { media: "(prefers-color-scheme: dark)", color: "#18191b" },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" suppressHydrationWarning>
      <head>
        <script
          // Terapkan pilihan mode warna pengunjung sebelum halaman tampil (tanpa kedip)
          dangerouslySetInnerHTML={{
            __html: `try{var m=localStorage.getItem('mode-warna');if(m==='terang')document.documentElement.dataset.theme='light';else if(m==='gelap')document.documentElement.dataset.theme='dark'}catch(e){}`,
          }}
        />
        <script
          // Aktifkan animasi hanya bila pengguna tidak memilih "kurangi gerakan"
          dangerouslySetInnerHTML={{
            __html: `try{if(!matchMedia('(prefers-reduced-motion: reduce)').matches)document.documentElement.classList.add('motion-ready')}catch(e){}`,
          }}
        />
      </head>
      <body>
        {children}
        <Analytics />
      </body>
    </html>
  );
}
