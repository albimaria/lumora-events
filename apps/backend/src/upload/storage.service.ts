import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { v2 as cloudinary } from 'cloudinary';
import { randomBytes } from 'node:crypto';
import { mkdir, unlink, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { imageSize } from 'image-size';
import { PrismaService } from '../prisma/prisma.service.js';
import { toSlug } from '../common/utils/slug.js';
import { validateUpload, type UploadKind } from './file-validation.js';

export const UPLOAD_DIR = join(process.cwd(), 'uploads');

const EXT: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'video/mp4': 'mp4',
  'video/webm': 'webm',
};

/**
 * Stores media in Cloudinary when credentials are configured, otherwise on
 * local disk (served from /uploads). Either way, only the URL and metadata
 * go into MySQL — never the binary.
 */
@Injectable()
export class StorageService {
  private readonly logger = new Logger(StorageService.name);
  private readonly useCloudinary: boolean;
  private readonly publicBase: string;

  constructor(
    config: ConfigService,
    private readonly prisma: PrismaService,
  ) {
    const name = config.get<string>('CLOUDINARY_CLOUD_NAME');
    const key = config.get<string>('CLOUDINARY_API_KEY');
    const secret = config.get<string>('CLOUDINARY_API_SECRET');
    this.useCloudinary = Boolean(name && key && secret);
    this.publicBase = config.get<string>('PUBLIC_API_URL') ?? 'http://localhost:4000';
    if (this.useCloudinary) {
      cloudinary.config({ cloud_name: name, api_key: key, api_secret: secret, secure: true });
    }
    this.logger.log(`Media storage: ${this.useCloudinary ? 'Cloudinary' : 'local disk'}`);
  }

  get provider() {
    return this.useCloudinary ? 'CLOUDINARY' : 'LOCAL';
  }

  /** Validate, store and record a file. `seoName` gives the file a descriptive name. */
  async save(file: Express.Multer.File | undefined, kind: UploadKind, seoName?: string) {
    const mime = validateUpload(file, kind);
    const f = file!;
    const base = toSlug(seoName || f.originalname.replace(/\.[^.]+$/, '')).slice(0, 60) || 'media';
    const fileName = `${base}-${randomBytes(4).toString('hex')}`;

    let width: number | undefined;
    let height: number | undefined;
    if (kind === 'IMAGE') {
      try {
        const dim = imageSize(f.buffer);
        width = dim.width;
        height = dim.height;
      } catch {
        /* dimensions are best-effort */
      }
    }

    let url: string;
    let publicId: string;
    let durationSec: number | undefined;

    if (this.useCloudinary) {
      const result = await new Promise<{
        secure_url: string;
        public_id: string;
        width?: number;
        height?: number;
        duration?: number;
      }>((resolve, reject) => {
        cloudinary.uploader
          .upload_stream(
            {
              folder: 'lumora',
              public_id: fileName,
              resource_type: kind === 'VIDEO' ? 'video' : 'image',
            },
            (err, res) => (err || !res ? reject(err) : resolve(res)),
          )
          .end(f.buffer);
      });
      url = result.secure_url;
      publicId = result.public_id;
      width = result.width ?? width;
      height = result.height ?? height;
      durationSec = result.duration;
    } else {
      await mkdir(UPLOAD_DIR, { recursive: true });
      const stored = `${fileName}.${EXT[mime]}`;
      await writeFile(join(UPLOAD_DIR, stored), f.buffer);
      publicId = stored;
      url = `${this.publicBase}/uploads/${stored}`;
    }

    return this.prisma.mediaAsset.create({
      data: {
        provider: this.provider,
        publicId,
        url,
        mimeType: mime,
        sizeBytes: f.size,
        width,
        height,
        durationSec,
        originalName: f.originalname.slice(0, 255),
      },
    });
  }

  /** Delete the stored file and its DB record, unless something else still uses it. */
  async removeIfUnused(assetId: string | null | undefined) {
    if (!assetId) return;
    const asset = await this.prisma.mediaAsset.findUnique({
      where: { id: assetId },
      include: {
        _count: {
          select: {
            galleryMedia: true,
            galleryThumbs: true,
            blogFeatured: true,
            blogOg: true,
            eventImages: true,
            serviceImages: true,
          },
        },
      },
    });
    if (!asset) return;
    const inUse = Object.values(asset._count).some((n) => n > 0);
    if (inUse) return;

    try {
      if (asset.provider === 'CLOUDINARY') {
        await cloudinary.uploader.destroy(asset.publicId, {
          resource_type: asset.mimeType.startsWith('video') ? 'video' : 'image',
        });
      } else {
        await unlink(join(UPLOAD_DIR, asset.publicId));
      }
    } catch (err) {
      this.logger.warn(`Could not delete stored file ${asset.publicId}: ${String(err)}`);
    }
    await this.prisma.mediaAsset.delete({ where: { id: asset.id } });
  }
}
