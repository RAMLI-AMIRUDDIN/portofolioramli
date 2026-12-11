import { SiteFooter, SiteHeader } from "@/components/SiteChrome";
import { getProfile } from "@/lib/data";
import { Motion } from "@/components/Motion";

export const revalidate = 300;

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const p = await getProfile();
  const theme = ["modern", "elegan", "akademik"].includes(p.theme) ? p.theme : "modern";
  return (
    <div className={`skin skin-${theme}`}>
      <SiteHeader name={p.short_name} />
      <main id="isi">{children}</main>
      <SiteFooter name={p.full_name} email={p.email_public} />
      <Motion />
    </div>
  );
}
