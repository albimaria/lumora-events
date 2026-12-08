import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { StorageService } from '../upload/storage.service.js';
import { logActivity } from '../common/utils/activity.js';
import { toSlug } from '../common/utils/slug.js';
import type { Prisma } from '../generated/prisma/client.js';
import type { CreateServiceDto, UpdateServiceDto } from './services.dto.js';

const include = { image: { select: { url: true, width: true, height: true } } } satisfies Prisma.ServiceInclude;
type ServiceRow = Prisma.ServiceGetPayload<{ include: typeof include }>;

@Injectable()
export class ServicesService {
  constructor(private readonly prisma: PrismaService, private readonly storage: StorageService) {}

  private serialize({ image, ...s }: ServiceRow) {
    return { ...s, features: (s.features as string[] | null) ?? [], imageUrl: image?.url ?? s.imageUrl };
  }

  async list(publicOnly: boolean) {
    const rows = await this.prisma.service.findMany({
      where: publicOnly ? { status: 'PUBLISHED' } : {},
      include,
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
    });
    return rows.map((r) => this.serialize(r));
  }

  async findOne(id: string) {
    const s = await this.prisma.service.findUnique({ where: { id }, include });
    if (!s) throw new NotFoundException('Service not found');
    return this.serialize(s);
  }

  async create(dto: CreateServiceDto, adminId: string) {
    const s = await this.prisma.service.create({ data: { ...dto, slug: dto.slug ?? toSlug(dto.title) }, include });
    await logActivity(this.prisma, adminId, 'CREATE', 'Service', s.id, `Added service “${s.title}”`);
    return this.serialize(s);
  }

  async update(id: string, dto: UpdateServiceDto, adminId: string) {
    const existing = await this.prisma.service.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Service not found');
    const s = await this.prisma.service.update({ where: { id }, data: dto, include });
    if (dto.imageId !== undefined && dto.imageId !== existing.imageId) await this.storage.removeIfUnused(existing.imageId);
    await logActivity(this.prisma, adminId, 'UPDATE', 'Service', id, `Edited service “${s.title}”`);
    return this.serialize(s);
  }

  async remove(id: string, adminId: string) {
    const s = await this.prisma.service.delete({ where: { id } });
    await this.storage.removeIfUnused(s.imageId);
    await logActivity(this.prisma, adminId, 'DELETE', 'Service', id, `Deleted service “${s.title}”`);
    return { success: true };
  }
}
