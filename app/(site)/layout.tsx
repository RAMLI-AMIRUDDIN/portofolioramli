import { SiteFooter, SiteHeader } from "@/components/SiteChrome";
import { getProfile } from "@/lib/data";

export const revalidate = 300;

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const p = await getProfile();
  return (
    <>
      <SiteHeader name={p.short_name} />
      <main id="isi">{children}</main>
      <SiteFooter name={p.full_name} email={p.email_public} />
    </>
  );
}
