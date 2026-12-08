export const MB = 1024 * 1024;

export const IMAGE_MAX_BYTES = 3 * MB;
export const VIDEO_MAX_BYTES = 16 * MB;

export const IMAGE_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;
export const VIDEO_MIME_TYPES = ['video/mp4', 'video/webm'] as const;

export const IMAGE_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.webp'];
export const VIDEO_EXTENSIONS = ['.mp4', '.webm'];

/** Hard ceiling for multer so oversized bodies are cut off while streaming. */
export const MULTER_MAX_BYTES = VIDEO_MAX_BYTES;
