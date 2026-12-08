import { Controller, Post, UploadedFile, UseInterceptors, Body } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBody, ApiConsumes, ApiCookieAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { IsOptional, IsString, MaxLength } from 'class-validator';
import { memoryStorage } from 'multer';
import { StorageService } from './storage.service.js';
import { IMAGE_MAX_BYTES, VIDEO_MAX_BYTES } from './upload.constants.js';

class UploadMetaDto {
  @IsOptional()
  @IsString()
  @MaxLength(120)
  name?: string;
}

const fileBody = {
  schema: {
    type: 'object',
    properties: { file: { type: 'string', format: 'binary' }, name: { type: 'string' } },
  },
};

/** Stand-alone uploads used by the blog editor (featured image, inline media). */
@ApiTags('Admin · Uploads')
@ApiCookieAuth()
@Controller('admin/uploads')
export class UploadController {
  constructor(private readonly storage: StorageService) {}

  @Post('image')
  @ApiOperation({ summary: 'Upload an image (JPG/PNG/WebP, max 3 MB)' })
  @ApiConsumes('multipart/form-data')
  @ApiBody(fileBody)
  @UseInterceptors(
    FileInterceptor('file', { storage: memoryStorage(), limits: { fileSize: IMAGE_MAX_BYTES + 1, files: 1 } }),
  )
  image(@UploadedFile() file: Express.Multer.File, @Body() body: UploadMetaDto) {
    return this.storage.save(file, 'IMAGE', body.name);
  }

  @Post('video')
  @ApiOperation({ summary: 'Upload a video (MP4/WebM, max 16 MB)' })
  @ApiConsumes('multipart/form-data')
  @ApiBody(fileBody)
  @UseInterceptors(
    FileInterceptor('file', { storage: memoryStorage(), limits: { fileSize: VIDEO_MAX_BYTES + 1, files: 1 } }),
  )
  video(@UploadedFile() file: Express.Multer.File, @Body() body: UploadMetaDto) {
    return this.storage.save(file, 'VIDEO', body.name);
  }
}
