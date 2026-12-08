import { Injectable, NotFoundException } from '@nestjs/common';
import { createHash } from 'node:crypto';
import { PrismaService } from '../prisma/prisma.service.js';
import { logActivity } from '../common/utils/activity.js';
import { pageMeta, paginate } from '../common/dto/pagination.dto.js';
import type { ContactQueryDto, CreateContactDto } from './contact.dto.js';

@Injectable()
export class ContactService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateContactDto, ip: string | undefined) {
    const { website, ...data } = dto;
    // Bots that fill the honeypot get a normal-looking response but nothing is stored.
    if (website) return { success: true };
    const msg = await this.prisma.contactMessage.create({
      data: { ...data, ipHash: ip ? createHash('sha256').update(ip).digest('hex') : null },
    });
    await logActivity(this.prisma, undefined, 'CREATE', 'ContactMessage', msg.id, `New enquiry from ${msg.name}: ${msg.subject}`);
    return { success: true };
  }

  async list(q: ContactQueryDto) {
    const where = {
      ...(q.isRead !== undefined ? { isRead: q.isRead } : {}),
      ...(q.q ? { OR: [{ name: { contains: q.q } }, { email: { contains: q.q } }, { subject: { contains: q.q } }] } : {}),
    };
    const [rows, total, unread] = await Promise.all([
      this.prisma.contactMessage.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        omit: { ipHash: true },
        ...paginate(q.page, q.limit),
      }),
      this.prisma.contactMessage.count({ where }),
      this.prisma.contactMessage.count({ where: { isRead: false } }),
    ]);
    return { data: rows, meta: { ...pageMeta(total, q.page, q.limit), unread } };
  }

  async setRead(id: string, isRead: boolean) {
    return this.prisma.contactMessage.update({ where: { id }, data: { isRead }, omit: { ipHash: true } });
  }

  async remove(id: string, adminId: string) {
    const m = await this.prisma.contactMessage.findUnique({ where: { id } });
    if (!m) throw new NotFoundException('Message not found');
    await this.prisma.contactMessage.delete({ where: { id } });
    await logActivity(this.prisma, adminId, 'DELETE', 'ContactMessage', id, `Deleted message from ${m.name}`);
    return { success: true };
  }
}
