import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UploadedFiles,
  UseInterceptors,
} from '@nestjs/common';
import { FileFieldsInterceptor } from '@nestjs/platform-express';
import { ApiBody, ApiConsumes, ApiCookieAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { memoryStorage } from 'multer';
import { Public } from '../common/decorators/public.decorator.js';
import { CurrentAdmin, type AuthAdmin } from '../common/decorators/current-admin.decorator.js';
import { MULTER_MAX_BYTES } from '../upload/upload.constants.js';
import { GalleryService } from './gallery.service.js';
import {
  AdminGalleryQueryDto,
  CreateCategoryDto,
  CreateGalleryItemDto,
  GalleryQueryDto,
  UpdateGalleryItemDto,
} from './gallery.dto.js';

type Files = { file?: Express.Multer.File[]; thumbnail?: Express.Multer.File[] };

const uploadInterceptor = FileFieldsInterceptor(
  [
    { name: 'file', maxCount: 1 },
    { name: 'thumbnail', maxCount: 1 },
  ],
  // Multer stops reading once a file passes the 16 MB ceiling; the per-type
  // 3 MB / 16 MB rules are then enforced in validateUpload().
  { storage: memoryStorage(), limits: { fileSize: MULTER_MAX_BYTES + 1, files: 2, fields: 20 } },
);

@ApiTags('Gallery')
@Controller('gallery')
export class GalleryController {
  constructor(private readonly gallery: GalleryService) {}

  @Public()
  @Get()
  @ApiOperation({ summary: 'Published gallery items (paginated, filterable)' })
  list(@Query() q: GalleryQueryDto) {
    return this.gallery.list(q, true);
  }

  @Public()
  @Get('categories')
  categories() {
    return this.gallery.categories();
  }

  @Public()
  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.gallery.findOne(id, true);
  }
}

@ApiTags('Admin · Gallery')
@ApiCookieAuth()
@Controller('admin/gallery')
export class AdminGalleryController {
  constructor(private readonly gallery: GalleryService) {}

  @Get()
  @ApiOperation({ summary: 'All gallery items, including drafts' })
  list(@Query() q: AdminGalleryQueryDto) {
    return this.gallery.list(q, false);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.gallery.findOne(id, false);
  }

  @Post()
  @ApiOperation({ summary: 'Upload an image (≤3 MB) or video (≤16 MB) with its metadata' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      required: ['file', 'type', 'title'],
      properties: {
        file: { type: 'string', format: 'binary' },
        thumbnail: { type: 'string', format: 'binary', description: 'Optional poster image for videos' },
        type: { type: 'string', enum: ['IMAGE', 'VIDEO'] },
        title: { type: 'string' },
        altText: { type: 'string' },
        caption: { type: 'string' },
        description: { type: 'string' },
        categoryId: { type: 'string' },
        seoTitle: { type: 'string' },
        seoDescription: { type: 'string' },
        status: { type: 'string', enum: ['DRAFT', 'PUBLISHED'] },
      },
    },
  })
  @UseInterceptors(uploadInterceptor)
  create(@Body() dto: CreateGalleryItemDto, @UploadedFiles() files: Files, @CurrentAdmin() admin: AuthAdmin) {
    return this.gallery.create(dto, files?.file?.[0], files?.thumbnail?.[0], admin.id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Edit metadata, publish/unpublish, or replace a video thumbnail' })
  @ApiConsumes('multipart/form-data', 'application/json')
  @UseInterceptors(uploadInterceptor)
  update(
    @Param('id') id: string,
    @Body() dto: UpdateGalleryItemDto,
    @UploadedFiles() files: Files,
    @CurrentAdmin() admin: AuthAdmin,
  ) {
    return this.gallery.update(id, dto, files?.thumbnail?.[0], admin.id);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete the item and its stored file' })
  remove(@Param('id') id: string, @CurrentAdmin() admin: AuthAdmin) {
    return this.gallery.remove(id, admin.id);
  }

  @Post('categories')
  createCategory(@Body() dto: CreateCategoryDto) {
    return this.gallery.createCategory(dto.name);
  }
}
