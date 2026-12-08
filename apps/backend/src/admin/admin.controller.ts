import { Controller, Get } from '@nestjs/common';
import { ApiCookieAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { PrismaService } from '../prisma/prisma.service.js';

@ApiTags('Admin · Overview')
@ApiCookieAuth()
@Controller('admin')
export class AdminController {
  constructor(private readonly prisma: PrismaService) {}

  @Get('overview')
  @ApiOperation({ summary: 'Dashboard statistics and recent activity' })
  async overview() {
    const p = this.prisma;
    const [images, videos, publishedGallery, publishedBlogs, draftBlogs, scheduledBlogs, events, services, messages, unread, activity] =
      await Promise.all([
        p.galleryItem.count({ where: { type: 'IMAGE' } }),
        p.galleryItem.count({ where: { type: 'VIDEO' } }),
        p.galleryItem.count({ where: { status: 'PUBLISHED' } }),
        p.blog.count({ where: { status: 'PUBLISHED' } }),
        p.blog.count({ where: { status: 'DRAFT' } }),
        p.blog.count({ where: { status: 'SCHEDULED' } }),
        p.event.count(),
        p.service.count(),
        p.contactMessage.count(),
        p.contactMessage.count({ where: { isRead: false } }),
        p.activityLog.findMany({
          orderBy: { createdAt: 'desc' },
          take: 12,
          include: { admin: { select: { name: true } } },
        }),
      ]);
    return {
      stats: { images, videos, publishedGallery, publishedBlogs, draftBlogs, scheduledBlogs, events, services, messages, unread },
      activity: activity.map((a) => ({
        id: a.id,
        action: a.action,
        entityType: a.entityType,
        summary: a.summary,
        by: a.admin?.name ?? 'Website visitor',
        createdAt: a.createdAt,
      })),
    };
  }
}
