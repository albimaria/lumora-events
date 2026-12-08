import slugifyLib from 'slugify';

const slugify = slugifyLib as unknown as (s: string, o: object) => string;

export function toSlug(input: string): string {
  return slugify(input, { lower: true, strict: true, trim: true }).slice(0, 180);
}

export const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
