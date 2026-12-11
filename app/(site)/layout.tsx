import { SiteFooter, SiteHeader } from "@/components/SiteChrome";
import { getEntries, getProfile } from "@/lib/data";
import { Motion } from "@/components/Motion";
import { THEME_VALUES } from "@/lib/types";

export const revalidate = 300;

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const [p, all] = await Promise.all([getProfile(), getEntries()]);
  const theme = THEME_VALUES.includes(p.theme) ? p.theme : "modern";
  return (
    <div className={`skin skin-${theme}`}>
      <SiteHeader
        name={p.short_name}
        media={all.some((e) => e.kind === "media")}
        galeri={all.some((e) => e.media?.length)} darkToggle={theme === "modern" || theme === "akademik"} />
      <main id="isi">{children}</main>
      <SiteFooter name={p.full_name} email={p.email_public} links={p.links ?? []} />
      <Motion />
    </div>
  );
}
