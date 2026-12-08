import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { StorageService } from '../upload/storage.service.js';
import { logActivity } from '../common/utils/activity.js';
import { pageMeta, paginate } from '../common/dto/pagination.dto.js';
import { sanitizeBlogHtml, stripHtml } from '../common/utils/sanitize.js';
import { SLUG_PATTERN, toSlug } from '../common/utils/slug.js';
import type { Prisma } from '../generated/prisma/client.js';
import type { AdminBlogQueryDto, BlogQueryDto, CreateBlogDto, UpdateBlogDto } from './blog.dto.js';

const listInclude = {
  featuredImage: { select: { url: true, width: true, height: true } },
  category: { select: { id: true, name: true, slug: true } },
  tags: { include: { tag: { select: { name: true, slug: true } } } },
} satisfies Prisma.BlogInclude;

const fullInclude = {
  ...listInclude,
  ogImage: { select: { url: true, width: true, height: true } },
} satisfies Prisma.BlogInclude;

type BlogFull = Prisma.BlogGetPayload<{ include: typeof fullInclude }>;
type BlogList = Prisma.BlogGetPayload<{ include: typeof listInclude }>;

/** A post is live when published (or scheduled) and its publish date has arrived. */
export function liveWhere(now = new Date()): Prisma.BlogWhereInput {
  return { status: { in: ['PUBLISHED', 'SCHEDULED'] }, publishedAt: { lte: now } };
}

@Injectable()
export class BlogService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
  ) {}

  private card(b: BlogList) {
    return {
      id: b.id,
      title: b.title,
      slug: b.slug,
      authorName: b.authorName,
      excerpt: b.excerpt,
      status: b.status,
      publishedAt: b.publishedAt,
      readingMinutes: b.readingMinutes,
      featuredImage: b.featuredImage,
      featuredImageAlt: b.featuredImageAlt ?? b.title,
      category: b.category,
      tags: b.tags.map((t) => t.tag),
      updatedAt: b.updatedAt,
    };
  }

  private full(b: BlogFull) {
    return {
      ...this.card(b),
      content: b.content,
      metaTitle: b.metaTitle,
      metaDescription: b.metaDescription,
      focusKeyword: b.focusKeyword,
      canonicalUrl: b.canonicalUrl,
      ogTitle: b.ogTitle,
      ogDescription: b.ogDescription,
      ogImage: b.ogImage,
      featuredImageId: b.featuredImageId,
      ogImageId: b.ogImageId,
      categoryId: b.categoryId,
      createdAt: b.createdAt,
    };
  }

  private filters(q: BlogQueryDto): Prisma.BlogWhereInput {
    return {
      ...(q.category ? { category: { slug: q.category } } : {}),
      ...(q.tag ? { tags: { some: { tag: { slug: q.tag } } } } : {}),
      ...(q.q
        ? { OR: [{ title: { contains: q.q } }, { excerpt: { contains: q.q } }, { authorName: { contains: q.q } }] }
        : {}),
    };
  }

  async listPublic(q: BlogQueryDto) {
    const where = { AND: [liveWhere(), this.filters(q)] };
    const [rows, total] = await Promise.all([
      this.prisma.blog.findMany({ where, include: listInclude, orderBy: { publishedAt: 'desc' }, ...paginate(q.page, q.limit) }),
      this.prisma.blog.count({ where }),
    ]);
    return { data: rows.map((r) => this.card(r)), meta: pageMeta(total, q.page, q.limit) };
  }

  async listAdmin(q: AdminBlogQueryDto) {
    const where = { ...this.filters(q), ...(q.status ? { status: q.status } : {}) };
    const [rows, total] = await Promise.all([
      this.prisma.blog.findMany({ where, include: listInclude, orderBy: { updatedAt: 'desc' }, ...paginate(q.page, q.limit) }),
      this.prisma.blog.count({ where }),
    ]);
    return { data: rows.map((r) => this.card(r)), meta: pageMeta(total, q.page, q.limit) };
  }

  /** Public detail. If the slug was renamed, tells the caller where it moved (301). */
  async findBySlug(slug: string) {
    const blog = await this.prisma.blog.findFirst({ where: { slug, ...liveWhere() }, include: fullInclude });
    if (blog) {
      const related = await this.prisma.blog.findMany({
        where: {
          ...liveWhere(),
          id: { not: blog.id },
          ...(blog.categoryId ? { categoryId: blog.categoryId } : {}),
        },
        include: listInclude,
        orderBy: { publishedAt: 'desc' },
        take: 3,
      });
      return { blog: this.full(blog), related: related.map((r) => this.card(r)) };
    }
    const redirect = await this.prisma.slugRedirect.findUnique({
      where: { fromSlug: slug },
      include: { blog: { select: { slug: true, status: true, publishedAt: true } } },
    });
    if (redirect && redirect.blog.status !== 'DRAFT' && redirect.blog.publishedAt && redirect.blog.publishedAt <= new Date()) {
      return { redirectTo: redirect.blog.slug };
    }
    throw new NotFoundException('Blog post not found');
  }

  async findById(id: string) {
    const blog = await this.prisma.blog.findUnique({ where: { id }, include: fullInclude });
    if (!blog) throw new NotFoundException('Blog post not found');
    return this.full(blog);
  }

  categories() {
    return this.prisma.blogCategory.findMany({ orderBy: { name: 'asc' }, select: { id: true, name: true, slug: true } });
  }

  createCategory(name: string) {
    return this.prisma.blogCategory.create({ data: { name, slug: toSlug(name) }, select: { id: true, name: true, slug: true } });
  }

  async slugAvailable(slug: string, excludeId?: string) {
    if (!SLUG_PATTERN.test(slug)) return { available: false, reason: 'Invalid format' };
    const [blog, redirect] = await Promise.all([
      this.prisma.blog.findUnique({ where: { slug }, select: { id: true } }),
      this.prisma.slugRedirect.findUnique({ where: { fromSlug: slug }, select: { blogId: true } }),
    ]);
    const taken = (blog && blog.id !== excludeId) || (redirect && redirect.blogId !== excludeId);
    return { available: !taken, reason: taken ? 'This slug is already in use' : null };
  }

  private async assertSlugFree(slug: string, excludeId?: string) {
    const res = await this.slugAvailable(slug, excludeId);
    if (!res.available) throw new ConflictException(`The URL slug “${slug}” is already used by another post`);
  }

  private resolvePublish(status: string | undefined, publishedAt: Date | undefined, previous?: Date | null) {
    if (status === 'SCHEDULED') {
      if (!publishedAt || publishedAt <= new Date()) {
        throw new BadRequestException('Scheduled posts need a publication date in the future');
      }
      return publishedAt;
    }
    if (status === 'PUBLISHED') return publishedAt ?? previous ?? new Date();
    return publishedAt ?? previous ?? null;
  }

  /** Decide the publication date when a post is edited. */
  private nextPublishedAt(
    dto: UpdateBlogDto,
    existing: { status: string; publishedAt: Date | null },
  ): Date | null {
    const status = dto.status ?? existing.status;
    if (status === 'SCHEDULED') {
      const when = dto.publishedAt ?? existing.publishedAt;
      if (!when || when <= new Date()) {
        throw new BadRequestException('Scheduled posts need a publication date in the future');
      }
      return when;
    }
    if (status === 'PUBLISHED') {
      if (dto.publishedAt) return dto.publishedAt;
      // "Publish now" from a draft or schedule uses the current time.
      if (existing.status !== 'PUBLISHED') return new Date();
      return existing.publishedAt ?? new Date();
    }
    return dto.publishedAt ?? existing.publishedAt;
  }

  private readingMinutes(html: string) {
    return Math.max(1, Math.round(stripHtml(html).split(' ').length / 220));
  }

  private tagConnect(tags: string[] | undefined) {
    const unique = [...new Set((tags ?? []).map((t) => t.trim()).filter(Boolean))];
    return unique.map((name) => ({
      tag: { connectOrCreate: { where: { slug: toSlug(name) }, create: { name, slug: toSlug(name) } } },
    }));
  }

  async create(dto: CreateBlogDto, adminId: string) {
    const slug = dto.slug ?? toSlug(dto.title);
    await this.assertSlugFree(slug);
    const content = sanitizeBlogHtml(dto.content);
    const status = dto.status ?? 'DRAFT';
    const { tags, ...rest } = dto;
    const blog = await this.prisma.blog.create({
      data: {
        ...rest,
        slug,
        content,
        status,
        publishedAt: this.resolvePublish(status, dto.publishedAt),
        readingMinutes: this.readingMinutes(content),
        createdById: adminId,
        tags: { create: this.tagConnect(tags) },
      },
      include: fullInclude,
    });
    await logActivity(this.prisma, adminId, status === 'PUBLISHED' ? 'PUBLISH' : 'CREATE', 'Blog', blog.id,
      `${status === 'PUBLISHED' ? 'Published' : status === 'SCHEDULED' ? 'Scheduled' : 'Drafted'} blog “${blog.title}”`);
    return this.full(blog);
  }

  async update(id: string, dto: UpdateBlogDto, adminId: string) {
    const existing = await this.prisma.blog.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Blog post not found');

    const nextSlug = dto.slug ?? existing.slug;
    const slugChanged = nextSlug !== existing.slug;
    if (slugChanged) await this.assertSlugFree(nextSlug, id);

    const status = dto.status ?? existing.status;
    const content = dto.content !== undefined ? sanitizeBlogHtml(dto.content) : undefined;
    const { tags, ...rest } = dto;
    const wasLive = existing.status !== 'DRAFT' && existing.publishedAt && existing.publishedAt <= new Date();

    const blog = await this.prisma.$transaction(async (tx) => {
      if (slugChanged) {
        // The new slug may have been one of this post's own old slugs.
        await tx.slugRedirect.deleteMany({ where: { fromSlug: nextSlug, blogId: id } });
        if (wasLive) {
          // Keep old links working: /blog/old-slug → 301 → /blog/new-slug
          await tx.slugRedirect.create({ data: { fromSlug: existing.slug, blogId: id } });
        }
      }
      if (tags) await tx.blogTag.deleteMany({ where: { blogId: id } });
      return tx.blog.update({
        where: { id },
        data: {
          ...rest,
          slug: nextSlug,
          ...(content !== undefined ? { content, readingMinutes: this.readingMinutes(content) } : {}),
          status,
          publishedAt: this.nextPublishedAt(dto, existing),
          ...(tags ? { tags: { create: this.tagConnect(tags) } } : {}),
        },
        include: fullInclude,
      });
    });

    if (dto.featuredImageId !== undefined && dto.featuredImageId !== existing.featuredImageId) {
      await this.storage.removeIfUnused(existing.featuredImageId);
    }
    if (dto.ogImageId !== undefined && dto.ogImageId !== existing.ogImageId) {
      await this.storage.removeIfUnused(existing.ogImageId);
    }

    const action = dto.status && dto.status !== existing.status
      ? dto.status === 'DRAFT' ? 'UNPUBLISH' : 'PUBLISH'
      : 'UPDATE';
    await logActivity(this.prisma, adminId, action, 'Blog', id,
      `${{ UPDATE: 'Edited', PUBLISH: 'Published', UNPUBLISH: 'Unpublished' }[action]} blog “${blog.title}”`);
    return this.full(blog);
  }

  async remove(id: string, adminId: string) {
    const blog = await this.prisma.blog.findUnique({ where: { id } });
    if (!blog) throw new NotFoundException('Blog post not found');
    await this.prisma.blog.delete({ where: { id } });
    await this.storage.removeIfUnused(blog.featuredImageId);
    await this.storage.removeIfUnused(blog.ogImageId);
    await logActivity(this.prisma, adminId, 'DELETE', 'Blog', id, `Deleted blog “${blog.title}”`);
    return { success: true };
  }
}
