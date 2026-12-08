import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { StorageService } from '../upload/storage.service.js';
import { logActivity } from '../common/utils/activity.js';
import { pageMeta, paginate } from '../common/dto/pagination.dto.js';
import { toSlug } from '../common/utils/slug.js';
import type { Prisma } from '../generated/prisma/client.js';
import type {
  AdminGalleryQueryDto,
  CreateGalleryItemDto,
  GalleryQueryDto,
  UpdateGalleryItemDto,
} from './gallery.dto.js';

const include = {
  media: true,
  thumbnail: true,
  category: { select: { id: true, name: true, slug: true } },
} satisfies Prisma.GalleryItemInclude;

type ItemWithMedia = Prisma.GalleryItemGetPayload<{ include: typeof include }>;

@Injectable()
export class GalleryService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
  ) {}

  private serialize(item: ItemWithMedia) {
    return {
      id: item.id,
      type: item.type,
      title: item.title,
      altText: item.altText,
      caption: item.caption,
      description: item.description,
      seoTitle: item.seoTitle,
      seoDescription: item.seoDescription,
      status: item.status,
      publishedAt: item.publishedAt,
      category: item.category,
      url: item.media.url,
      mimeType: item.media.mimeType,
      sizeBytes: item.media.sizeBytes,
      width: item.media.width,
      height: item.media.height,
      thumbnailUrl: item.thumbnail?.url ?? null,
      createdAt: item.createdAt,
      updatedAt: item.updatedAt,
    };
  }

  private where(q: GalleryQueryDto & { status?: string }, publicOnly: boolean): Prisma.GalleryItemWhereInput {
    return {
      ...(publicOnly ? { status: 'PUBLISHED' } : q.status ? { status: q.status as 'DRAFT' | 'PUBLISHED' } : {}),
      ...(q.type ? { type: q.type } : {}),
      ...(q.category ? { category: { slug: q.category } } : {}),
      ...(q.q
        ? {
            OR: [
              { title: { contains: q.q } },
              { altText: { contains: q.q } },
              { caption: { contains: q.q } },
            ],
          }
        : {}),
    };
  }

  async list(q: GalleryQueryDto | AdminGalleryQueryDto, publicOnly: boolean) {
    const where = this.where(q, publicOnly);
    const [items, total] = await Promise.all([
      this.prisma.galleryItem.findMany({
        where,
        include,
        orderBy: publicOnly
          ? [{ sortOrder: 'asc' }, { publishedAt: 'desc' }]
          : [{ createdAt: 'desc' }],
        ...paginate(q.page, q.limit),
      }),
      this.prisma.galleryItem.count({ where }),
    ]);
    return { data: items.map((i) => this.serialize(i)), meta: pageMeta(total, q.page, q.limit) };
  }

  async findOne(id: string, publicOnly: boolean) {
    const item = await this.prisma.galleryItem.findFirst({
      where: { id, ...(publicOnly ? { status: 'PUBLISHED' } : {}) },
      include,
    });
    if (!item) throw new NotFoundException('Gallery item not found');
    return this.serialize(item);
  }

  categories() {
    return this.prisma.galleryCategory.findMany({
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
      select: { id: true, name: true, slug: true },
    });
  }

  async createCategory(name: string) {
    return this.prisma.galleryCategory.create({
      data: { name, slug: toSlug(name) },
      select: { id: true, name: true, slug: true },
    });
  }

  async create(
    dto: CreateGalleryItemDto,
    file: Express.Multer.File | undefined,
    thumbnail: Express.Multer.File | undefined,
    adminId: string,
  ) {
    if (dto.type === 'IMAGE' && !dto.altText) {
      throw new BadRequestException('Alt text is required for images (it is important for accessibility and SEO)');
    }
    if (dto.categoryId) await this.assertCategory(dto.categoryId);

    const media = await this.storage.save(file, dto.type, dto.altText || dto.title);
    let thumb: { id: string } | null = null;
    try {
      if (thumbnail && dto.type === 'VIDEO') {
        thumb = await this.storage.save(thumbnail, 'IMAGE', `${dto.title}-thumbnail`);
      }
      const status = dto.status ?? 'DRAFT';
      const item = await this.prisma.galleryItem.create({
        data: {
          type: dto.type,
          title: dto.title,
          altText: dto.altText,
          caption: dto.caption,
          description: dto.description,
          seoTitle: dto.seoTitle,
          seoDescription: dto.seoDescription,
          status,
          publishedAt: status === 'PUBLISHED' ? new Date() : null,
          categoryId: dto.categoryId,
          mediaId: media.id,
          thumbnailId: thumb?.id,
        },
        include,
      });
      await logActivity(this.prisma, adminId, 'CREATE', 'GalleryItem', item.id, `Uploaded ${dto.type.toLowerCase()} “${item.title}”`);
      return this.serialize(item);
    } catch (err) {
      // Don't leave orphaned files behind if the DB write fails.
      await this.storage.removeIfUnused(media.id);
      await this.storage.removeIfUnused(thumb?.id);
      throw err;
    }
  }

  async update(id: string, dto: UpdateGalleryItemDto, thumbnail: Express.Multer.File | undefined, adminId: string) {
    const existing = await this.prisma.galleryItem.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Gallery item not found');
    if (dto.categoryId) await this.assertCategory(dto.categoryId);
    if (existing.type === 'IMAGE' && dto.altText !== undefined && !dto.altText) {
      throw new BadRequestException('Alt text cannot be empty for images');
    }

    let thumbnailId: string | undefined;
    if (thumbnail && existing.type === 'VIDEO') {
      thumbnailId = (await this.storage.save(thumbnail, 'IMAGE', `${dto.title ?? existing.title}-thumbnail`)).id;
    }

    const { type: _ignoreType, ...rest } = dto;
    const becomingPublished = dto.status === 'PUBLISHED' && existing.status !== 'PUBLISHED';
    const item = await this.prisma.galleryItem.update({
      where: { id },
      data: {
        ...rest,
        ...(thumbnailId ? { thumbnailId } : {}),
        ...(becomingPublished ? { publishedAt: new Date() } : {}),
      },
      include,
    });
    if (thumbnailId) await this.storage.removeIfUnused(existing.thumbnailId);

    const action = dto.status && dto.status !== existing.status ? (dto.status === 'PUBLISHED' ? 'PUBLISH' : 'UNPUBLISH') : 'UPDATE';
    await logActivity(this.prisma, adminId, action, 'GalleryItem', id, `${action === 'UPDATE' ? 'Edited' : action === 'PUBLISH' ? 'Published' : 'Unpublished'} “${item.title}”`);
    return this.serialize(item);
  }

  async remove(id: string, adminId: string) {
    const item = await this.prisma.galleryItem.findUnique({ where: { id } });
    if (!item) throw new NotFoundException('Gallery item not found');
    await this.prisma.galleryItem.delete({ where: { id } });
    await this.storage.removeIfUnused(item.mediaId);
    await this.storage.removeIfUnused(item.thumbnailId);
    await logActivity(this.prisma, adminId, 'DELETE', 'GalleryItem', id, `Deleted “${item.title}”`);
    return { success: true };
  }

  private async assertCategory(id: string) {
    const exists = await this.prisma.galleryCategory.findUnique({ where: { id } });
    if (!exists) throw new BadRequestException('Selected category does not exist');
  }
}
