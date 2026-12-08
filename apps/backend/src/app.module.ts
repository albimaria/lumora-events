import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_FILTER, APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { PrismaModule } from './prisma/prisma.module.js';
import { AuthModule } from './auth/auth.module.js';
import { UploadModule } from './upload/upload.module.js';
import { GalleryModule } from './gallery/gallery.module.js';
import { BlogModule } from './blog/blog.module.js';
import { EventsModule } from './events/events.module.js';
import { ServicesModule } from './services/services.module.js';
import { ContactModule } from './contact/contact.module.js';
import { SeoModule } from './seo/seo.module.js';
import { SettingsModule } from './settings/settings.module.js';
import { AdminModule } from './admin/admin.module.js';
import { UpdatesModule } from './updates/updates.module.js';
import { JwtAuthGuard } from './common/guards/jwt-auth.guard.js';
import { RolesGuard } from './common/guards/roles.guard.js';
import { CsrfGuard } from './common/guards/csrf.guard.js';
import { AllExceptionsFilter } from './common/filters/http-exception.filter.js';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    // Global default: 120 requests/minute per IP. Login and contact have stricter limits.
    ThrottlerModule.forRoot([{ name: 'default', ttl: 60_000, limit: 120 }]),
    PrismaModule,
    AuthModule,
    UploadModule,
    GalleryModule,
    BlogModule,
    EventsModule,
    ServicesModule,
    ContactModule,
    SeoModule,
    SettingsModule,
    AdminModule,
    UpdatesModule,
  ],
  providers: [
    // Order matters: rate limit → CSRF header → authentication → role check.
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    { provide: APP_GUARD, useClass: CsrfGuard },
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
    { provide: APP_FILTER, useClass: AllExceptionsFilter },
  ],
})
export class AppModule {}
