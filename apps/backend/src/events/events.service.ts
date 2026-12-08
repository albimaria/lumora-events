import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { StorageService } from '../upload/storage.service.js';
import { logActivity } from '../common/utils/activity.js';
import { pageMeta, paginate } from '../common/dto/pagination.dto.js';
import { toSlug } from '../common/utils/slug.js';
import type { Prisma } from '../generated/prisma/client.js';
import type { CreateEventDto, EventQueryDto, UpdateEventDto } from './events.dto.js';

const include = { image: { select: { url: true, width: true, height: true } } } satisfies Prisma.EventInclude;
type EventRow = Prisma.EventGetPayload<{ include: typeof include }>;

@Injectable()
export class EventsService {
  constructor(private readonly prisma: PrismaService, private readonly storage: StorageService) {}

  private serialize({ image, ...e }: EventRow) {
    return { ...e, imageUrl: image?.url ?? e.imageUrl };
  }

  async list(q: EventQueryDto, publicOnly: boolean) {
    const where: Prisma.EventWhereInput = {
      ...(publicOnly ? { status: 'PUBLISHED' } : {}),
      ...(q.category ? { category: q.category } : {}),
      ...(q.featured !== undefined ? { featured: q.featured } : {}),
      ...(q.q ? { OR: [{ title: { contains: q.q } }, { venue: { contains: q.q } }] } : {}),
    };
    const [rows, total] = await Promise.all([
      this.prisma.event.findMany({ where, include, orderBy: [{ featured: 'desc' }, { sortOrder: 'asc' }, { eventDate: 'desc' }], ...paginate(q.page, q.limit) }),
      this.prisma.event.count({ where }),
    ]);
    return { data: rows.map((r) => this.serialize(r)), meta: pageMeta(total, q.page, q.limit) };
  }

  async categories() {
    const rows = await this.prisma.event.findMany({ where: { status: 'PUBLISHED' }, distinct: ['category'], select: { category: true } });
    return rows.map((r) => r.category);
  }

  async findOne(idOrSlug: string, publicOnly: boolean) {
    const e = await this.prisma.event.findFirst({
      where: { OR: [{ id: idOrSlug }, { slug: idOrSlug }], ...(publicOnly ? { status: 'PUBLISHED' } : {}) },
      include,
    });
    if (!e) throw new NotFoundException('Event not found');
    return this.serialize(e);
  }

  async create(dto: CreateEventDto, adminId: string) {
    const e = await this.prisma.event.create({ data: { ...dto, slug: dto.slug ?? toSlug(dto.title) }, include });
    await logActivity(this.prisma, adminId, 'CREATE', 'Event', e.id, `Added event “${e.title}”`);
    return this.serialize(e);
  }

  async update(id: string, dto: UpdateEventDto, adminId: string) {
    const existing = await this.prisma.event.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Event not found');
    const e = await this.prisma.event.update({ where: { id }, data: dto, include });
    if (dto.imageId !== undefined && dto.imageId !== existing.imageId) await this.storage.removeIfUnused(existing.imageId);
    await logActivity(this.prisma, adminId, 'UPDATE', 'Event', id, `Edited event “${e.title}”`);
    return this.serialize(e);
  }

  async remove(id: string, adminId: string) {
    const e = await this.prisma.event.delete({ where: { id } });
    await this.storage.removeIfUnused(e.imageId);
    await logActivity(this.prisma, adminId, 'DELETE', 'Event', id, `Deleted event “${e.title}”`);
    return { success: true };
  }
}
