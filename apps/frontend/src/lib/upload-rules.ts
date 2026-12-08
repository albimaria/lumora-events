/**
 * Mirrors the backend limits (apps/backend/src/upload/upload.constants.ts).
 * The frontend check is only for instant feedback — the server enforces the same rules.
 */
export const MB = 1024 * 1024;
export const IMAGE_MAX_BYTES = 3 * MB;
export const VIDEO_MAX_BYTES = 16 * MB;
export const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
export const VIDEO_TYPES = ['video/mp4', 'video/webm'];
export const IMAGE_ACCEPT = '.jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp';
export const VIDEO_ACCEPT = '.mp4,.webm,video/mp4,video/webm';

export const formatBytes = (b: number) => (b >= MB ? `${(b / MB).toFixed(2)} MB` : `${Math.max(1, Math.round(b / 1024))} KB`);

export function checkFile(file: File, kind: 'IMAGE' | 'VIDEO'): string | null {
  const isImage = kind === 'IMAGE';
  const types = isImage ? IMAGE_TYPES : VIDEO_TYPES;
  const max = isImage ? IMAGE_MAX_BYTES : VIDEO_MAX_BYTES;
  if (!types.includes(file.type)) {
    return isImage ? 'Images must be JPG, JPEG, PNG or WebP.' : 'Videos must be MP4 or WebM.';
  }
  if (file.size > max) {
    return `${isImage ? 'Images' : 'Videos'} must be ${isImage ? '3' : '16'} MB or less. This file is ${formatBytes(file.size)}.`;
  }
  return null;
}
