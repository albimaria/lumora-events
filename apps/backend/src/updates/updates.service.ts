import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

/**
 * Tracks a "content version" for the public website. It changes when an admin saves
 * anything that affects public pages, and when a scheduled blog post goes live.
 * Public pages poll it and re-render in place when it changes (no manual refresh).
 *
 * Kept in memory: fine for a single API instance. With several instances, store the
 * timestamp in Redis or the database instead.
 */
@Injectable()
export class UpdatesService {
  private lastChange = Date.now();
  private liveCache: { at: number; count: number } | null = null;

  constructor(private readonly prisma: PrismaService) {}

  bump(): void {
    this.lastChange = Date.now();
    this.liveCache = null;
  }

  async version(): Promise<string> {
    return `${this.lastChange}.${await this.liveBlogCount()}`;
  }

  /** Number of live posts; it rises on its own when a scheduled post's time arrives. Cached for 5 s. */
  private async liveBlogCount(): Promise<number> {
    const now = Date.now();
    if (this.liveCache && now - this.liveCache.at < 5_000) return this.liveCache.count;
    const count = await this.prisma.blog.count({
      where: { status: { in: ['PUBLISHED', 'SCHEDULED'] }, publishedAt: { lte: new Date(now) } },
    });
    this.liveCache = { at: now, count };
    return count;
  }
}
