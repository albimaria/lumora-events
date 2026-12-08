import type { PrismaService } from '../../prisma/prisma.service.js';

export async function logActivity(
  prisma: PrismaService,
  adminId: string | undefined,
  action: string,
  entityType: string,
  entityId: string | null,
  summary: string,
) {
  await prisma.activityLog.create({
    data: { adminId, action, entityType, entityId, summary: summary.slice(0, 255) },
  });
}
