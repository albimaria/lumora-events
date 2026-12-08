import { PageHero } from '@/components/site/PageHero';
import { GalleryExplorer } from '@/components/site/GalleryExplorer';
import { CtaBand } from '@/components/site/CtaBand';
import { JsonLd } from '@/components/ui/JsonLd';
import { apiSafe, emptyPage } from '@/lib/api-server';
import { pageMetadata } from '@/lib/metadata';
import { absoluteUrl } from '@/lib/site';
import type { Category, GalleryItem, Paged } from '@/lib/types';

// Always render fresh: newly published media should appear immediately.
export const dynamic = 'force-dynamic';

export function generateMetadata() {
  return pageMetadata('gallery', '/gallery', {
    title: 'Event Gallery | Photos & Videos | Lumora Events',
    description: 'Browse photos and videos of wedding décor, ceremonies, corporate stages and celebrations.',
  });
}

export default async function GalleryPage() {
  const [initial, categories] = await Promise.all([
    apiSafe<Paged<GalleryItem>>('/gallery?limit=12', emptyPage()),
    apiSafe<Category[]>('/gallery/categories', []),
  ]);

  return (
    <>
      <PageHero
        eyebrow="Gallery"
        title={<>Light, colour &amp; <span className="script-accent">atmosphere</span></>}
        intro="Photographs and films from ceremonies, receptions, stages and celebrations. Filter by category or switch to videos."
        image="/images/events/chrysanthemum-hall.webp"
        imageAlt="Chrysanthemum garlands lit in warm light"
        crumbs={[{ name: 'Gallery', href: '/gallery' }]}
      />
      <section className="container-lux">
        <GalleryExplorer initial={initial} categories={categories} />
      </section>
      {/* ImageGallery structured data for the first page of published images. */}
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'ImageGallery',
          name: 'Lumora Events gallery',
          url: absoluteUrl('/gallery'),
          image: initial.data
            .filter((g) => g.type === 'IMAGE')
            .map((g) => ({ '@type': 'ImageObject', contentUrl: g.url, name: g.title, caption: g.caption ?? undefined, description: g.altText ?? undefined, width: g.width ?? undefined, height: g.height ?? undefined })),
        }}
      />
      <CtaBand />
    </>
  );
}
