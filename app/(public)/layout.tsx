import { identity, entries } from "@/lib/data";
import { safeLink } from "@/lib/cms";
import { SiteNav } from "@/components/site-nav";
import { Footer } from "@/components/public-ui";

export const revalidate = 30;

export default async function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [site, contact] = await Promise.all([identity(), entries("kontak")]);
  const name = site?.title || "Disdukcapil Kota Serang";

  return (
    <>
      <a className="skip-link" href="#main-content">
        Lewati ke konten utama
      </a>
      <SiteNav name={name} logo={safeLink(site?.image)} />
      <main id="main-content">{children}</main>
      <Footer name={name} contact={contact} />
    </>
  );
}
