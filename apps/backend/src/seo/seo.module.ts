import { Module } from '@nestjs/common';
import { AdminSeoController, SeoController } from './seo.controller.js';
import { SeoService } from './seo.service.js';

@Module({ controllers: [SeoController, AdminSeoController], providers: [SeoService] })
export class SeoModule {}
