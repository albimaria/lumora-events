import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { logActivity } from '../common/utils/activity.js';
import type { UpdateSettingsDto } from './settings.dto.js';

export const SETTING_KEYS = ['siteName', 'tagline', 'contactEmail', 'contactPhone', 'address', 'officeHours', 'social'] as const;

@Injectable()
export class SettingsService {
  constructor(private readonly prisma: PrismaService) {}

  async get() {
    const rows = await this.prisma.siteSetting.findMany({ where: { key: { in: [...SETTING_KEYS] } } });
    return Object.fromEntries(rows.map((r) => [r.key, r.value]));
  }

  async update(dto: UpdateSettingsDto, adminId: string) {
    const entries = Object.entries(dto).filter(([k, v]) => v !== undefined && (SETTING_KEYS as readonly string[]).includes(k));
    await this.prisma.$transaction(
      entries.map(([key, value]) =>
        this.prisma.siteSetting.upsert({ where: { key }, update: { value: value as object }, create: { key, value: value as object } }),
      ),
    );
    await logActivity(this.prisma, adminId, 'UPDATE', 'SiteSetting', null, 'Updated site settings');
    return this.get();
  }
}
