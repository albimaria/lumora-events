import { BadRequestException, PayloadTooLargeException } from '@nestjs/common';
import { sniffMime, validateUpload } from './file-validation.js';
import { IMAGE_MAX_BYTES, VIDEO_MAX_BYTES } from './upload.constants.js';

const JPEG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0x10, 0x4a, 0x46, 0x49, 0x46, 0, 1]);
const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0x0d]);
const WEBP = Buffer.concat([Buffer.from('RIFF'), Buffer.alloc(4), Buffer.from('WEBP')]);
const MP4 = Buffer.concat([Buffer.from([0, 0, 0, 0x20]), Buffer.from('ftypisom')]);
const WEBM = Buffer.from([0x1a, 0x45, 0xdf, 0xa3, 0, 0, 0, 0, 0, 0, 0, 0]);

/** Fake multer file: a real signature, padded to the requested size without allocating it all. */
function file(name: string, mimetype: string, head: Buffer, size = head.length): Express.Multer.File {
  return { originalname: name, mimetype, buffer: head, size } as Express.Multer.File;
}

describe('sniffMime', () => {
  it.each([
    [JPEG, 'image/jpeg'],
    [PNG, 'image/png'],
    [WEBP, 'image/webp'],
    [MP4, 'video/mp4'],
    [WEBM, 'video/webm'],
  ])('detects %#', (buf, mime) => expect(sniffMime(buf)).toBe(mime));

  it('returns null for unknown or tiny content', () => {
    expect(sniffMime(Buffer.from('<?php echo 1; ?>'))).toBeNull();
    expect(sniffMime(Buffer.from([0xff, 0xd8]))).toBeNull();
  });
});

describe('validateUpload – images', () => {
  it('accepts a JPG/PNG/WebP up to exactly 3 MB', () => {
    expect(validateUpload(file('a.jpg', 'image/jpeg', JPEG, IMAGE_MAX_BYTES), 'IMAGE')).toBe('image/jpeg');
    expect(validateUpload(file('a.png', 'image/png', PNG), 'IMAGE')).toBe('image/png');
    expect(validateUpload(file('a.webp', 'image/webp', WEBP), 'IMAGE')).toBe('image/webp');
  });

  it('rejects an image over 3 MB with 413 and a clear message', () => {
    const big = file('big.jpg', 'image/jpeg', JPEG, IMAGE_MAX_BYTES + 1);
    expect(() => validateUpload(big, 'IMAGE')).toThrow(PayloadTooLargeException);
    expect(() => validateUpload(big, 'IMAGE')).toThrow(/Images must be 3 MB or less/);
  });

  it('rejects unsupported extensions (e.g. GIF, SVG)', () => {
    expect(() => validateUpload(file('a.gif', 'image/gif', JPEG), 'IMAGE')).toThrow(BadRequestException);
    expect(() => validateUpload(file('a.svg', 'image/svg+xml', JPEG), 'IMAGE')).toThrow(/Unsupported file type/);
  });

  it('rejects a renamed file whose bytes are not an image', () => {
    const fake = file('shell.png', 'image/png', Buffer.from('<?php system($_GET[1]); ?>'));
    expect(() => validateUpload(fake, 'IMAGE')).toThrow(/does not match/);
  });

  it('rejects a video sent to the image endpoint', () => {
    expect(() => validateUpload(file('a.mp4', 'video/mp4', MP4), 'IMAGE')).toThrow(BadRequestException);
  });

  it('judges a generic octet-stream upload by its bytes', () => {
    expect(validateUpload(file('a.webp', 'application/octet-stream', WEBP), 'IMAGE')).toBe('image/webp');
  });

  it('requires a non-empty file', () => {
    expect(() => validateUpload(undefined, 'IMAGE')).toThrow(/A file is required/);
    expect(() => validateUpload(file('a.jpg', 'image/jpeg', Buffer.alloc(0), 0), 'IMAGE')).toThrow(/empty/);
  });
});

describe('validateUpload – videos', () => {
  it('accepts MP4 and WebM up to exactly 16 MB', () => {
    expect(validateUpload(file('v.mp4', 'video/mp4', MP4, VIDEO_MAX_BYTES), 'VIDEO')).toBe('video/mp4');
    expect(validateUpload(file('v.webm', 'video/webm', WEBM), 'VIDEO')).toBe('video/webm');
  });

  it('rejects a video over 16 MB with 413', () => {
    const big = file('v.mp4', 'video/mp4', MP4, VIDEO_MAX_BYTES + 1);
    expect(() => validateUpload(big, 'VIDEO')).toThrow(PayloadTooLargeException);
    expect(() => validateUpload(big, 'VIDEO')).toThrow(/Videos must be 16 MB or less/);
  });

  it('rejects other video formats such as MOV', () => {
    expect(() => validateUpload(file('v.mov', 'video/quicktime', MP4), 'VIDEO')).toThrow(/Unsupported file type/);
  });
});
