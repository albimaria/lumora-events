import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { logActivity } from '../common/utils/activity.js';
import { liveWhere } from '../blog/blog.service.js';
import type { PageKey, UpdateSeoDto } from './seo.dto.js';

@Injectable()
export class SeoService {
  constructor(private readonly prisma: PrismaService) {}

  all() {
    return this.prisma.seoSetting.findMany({ orderBy: { pageKey: 'asc' } });
  }

  async one(pageKey: PageKey) {
    const s = await this.prisma.seoSetting.findUnique({ where: { pageKey } });
    if (!s) throw new NotFoundException('No SEO settings for this page');
    return s;
  }

  async update(pageKey: PageKey, dto: UpdateSeoDto, adminId: string) {
    const s = await this.prisma.seoSetting.upsert({
      where: { pageKey },
      update: { ...dto, ogImageUrl: dto.ogImageUrl ?? null },
      create: { pageKey, ...dto },
    });
    await logActivity(this.prisma, adminId, 'UPDATE', 'SeoSetting', pageKey, `Updated SEO for the ${pageKey} page`);
    return s;
  }

  /** Everything the frontend needs to build sitemap.xml — published content only. */
  async sitemap() {
    const [blogs, events, galleryLatest] = await Promise.all([
      this.prisma.blog.findMany({ where: liveWhere(), select: { slug: true, updatedAt: true }, orderBy: { publishedAt: 'desc' } }),
      this.prisma.event.findMany({ where: { status: 'PUBLISHED' }, select: { slug: true, updatedAt: true } }),
      this.prisma.galleryItem.findFirst({ where: { status: 'PUBLISHED' }, orderBy: { updatedAt: 'desc' }, select: { updatedAt: true } }),
    ]);
    return { blogs, events, galleryUpdatedAt: galleryLatest?.updatedAt ?? null };
  }
}
