import { Module } from '@nestjs/common';
import { APP_INTERCEPTOR } from '@nestjs/core';
import { PrismaModule } from '../prisma/prisma.module.js';
import { UpdatesController } from './updates.controller.js';
import { UpdatesService } from './updates.service.js';
import { ContentChangeInterceptor } from './content-change.interceptor.js';

@Module({
  imports: [PrismaModule],
  controllers: [UpdatesController],
  providers: [UpdatesService, { provide: APP_INTERCEPTOR, useClass: ContentChangeInterceptor }],
})
export class UpdatesModule {}
