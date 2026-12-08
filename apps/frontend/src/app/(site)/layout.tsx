import { Header } from '@/components/site/Header';
import { Footer } from '@/components/site/Footer';
import { LiveRefresh } from '@/components/site/LiveRefresh';
import { JsonLd } from '@/components/ui/JsonLd';
import { getSettings } from '@/lib/api-server';
import { SITE_NAME, SITE_URL, absoluteUrl } from '@/lib/site';

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const settings = await getSettings();
  const sameAs = Object.values(settings.social ?? {}).filter((v) => v && v.split('/').filter(Boolean).length > 2);
  return (
    <>
      <Header />
      <main id="main">{children}</main>
      <Footer settings={settings} />
      <LiveRefresh />
      {/* Organization schema only — no LocalBusiness, because the address and phone are demo values. */}
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'Organization',
          name: settings.siteName ?? SITE_NAME,
          url: SITE_URL,
          logo: absoluteUrl('/icon.svg'),
          ...(sameAs.length ? { sameAs } : {}),
        }}
      />
    </>
  );
}
