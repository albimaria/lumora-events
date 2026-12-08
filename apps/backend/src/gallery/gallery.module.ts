import { Module } from '@nestjs/common';
import { AdminGalleryController, GalleryController } from './gallery.controller.js';
import { GalleryService } from './gallery.service.js';

@Module({ controllers: [GalleryController, AdminGalleryController], providers: [GalleryService] })
export class GalleryModule {}
