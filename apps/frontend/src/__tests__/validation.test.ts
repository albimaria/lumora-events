import { checkFile, IMAGE_MAX_BYTES, VIDEO_MAX_BYTES } from '@/lib/upload-rules';
import { validateLogin } from '@/app/admin/login/LoginForm';
import { validateContact } from '@/components/site/ContactForm';
import { fromBlog, validateBlog } from '@/components/admin/blog/BlogEditor';
import { validateMeta, emptyMeta } from '@/components/admin/gallery/GalleryMetaFields';
import { passwordProblems } from '@/lib/validation';

/** A File whose reported size is set without allocating the bytes. */
const fakeFile = (name: string, type: string, size: number) => {
  const f = new File(['x'], name, { type });
  Object.defineProperty(f, 'size', { value: size });
  return f;
};

describe('upload rules (mirror of the server limits)', () => {
  it('accepts images up to exactly 3 MB and videos up to exactly 16 MB', () => {
    expect(checkFile(fakeFile('a.jpg', 'image/jpeg', IMAGE_MAX_BYTES), 'IMAGE')).toBeNull();
    expect(checkFile(fakeFile('a.webm', 'video/webm', VIDEO_MAX_BYTES), 'VIDEO')).toBeNull();
  });
  it('rejects an image over 3 MB, naming the actual size', () => {
    expect(checkFile(fakeFile('a.png', 'image/png', 3.5 * 1024 * 1024), 'IMAGE')).toBe('Images must be 3 MB or less. This file is 3.50 MB.');
  });
  it('rejects a video over 16 MB', () => {
    expect(checkFile(fakeFile('a.mp4', 'video/mp4', 20 * 1024 * 1024), 'VIDEO')).toMatch(/Videos must be 16 MB or less/);
  });
  it('rejects unsupported formats', () => {
    expect(checkFile(fakeFile('a.gif', 'image/gif', 100), 'IMAGE')).toMatch(/JPG, JPEG, PNG or WebP/);
    expect(checkFile(fakeFile('a.mov', 'video/quicktime', 100), 'VIDEO')).toMatch(/MP4 or WebM/);
  });
});

describe('login validation', () => {
  it('requires a valid email and password', () => {
    expect(validateLogin('', '')).toEqual({ email: 'Email is required.', password: 'Password is required.' });
    expect(validateLogin('not-an-email', 'short').email).toBe('Enter a valid email address.');
    expect(validateLogin('admin@lumora.local', 'Lumora@Admin2026')).toEqual({});
  });
});

describe('contact validation', () => {
  it('flags every missing field', () => {
    const e = validateContact({ name: '', email: 'x', phone: '', subject: '', message: '' } as never);
    expect(Object.keys(e)).toEqual(expect.arrayContaining(['name', 'email', 'subject', 'message']));
  });
});

describe('blog validation', () => {
  const good = { ...fromBlog(null), title: 'Essential wedding tips', slug: 'essential-wedding-tips', authorName: 'Asha', excerpt: 'Twenty-plus characters of excerpt.', content: '<p>Enough words to count as real content here.</p>' };

  it('allows saving a complete draft without a featured image', () => {
    expect(validateBlog(good, 'DRAFT')).toEqual({});
  });
  it('requires a featured image and alt text to publish', () => {
    expect(validateBlog(good, 'PUBLISHED').featuredImageId).toBeDefined();
    expect(validateBlog({ ...good, featuredImageId: 'm1', featuredImageAlt: '' }, 'PUBLISHED').featuredImageAlt).toBeDefined();
  });
  it('rejects bad slugs and past schedule dates', () => {
    expect(validateBlog({ ...good, slug: 'Bad Slug!' }, 'DRAFT').slug).toBeDefined();
    expect(validateBlog({ ...good, featuredImageId: 'm1', featuredImageAlt: 'A photo', publishedAt: '2020-01-01T10:00' }, 'SCHEDULED').publishedAt).toBe('Pick a future date and time.');
  });
});

describe('gallery metadata & password rules', () => {
  it('requires alt text for images but not videos', () => {
    expect(validateMeta(emptyMeta('Title'), 'IMAGE').altText).toBeDefined();
    expect(validateMeta(emptyMeta('Title'), 'VIDEO')).toEqual({});
  });
  it('lists what a weak password is missing', () => {
    expect(passwordProblems('abc')).toEqual(['at least 10 characters', 'an uppercase letter', 'a number', 'a symbol']);
    expect(passwordProblems('Str0ng!Passw0rd')).toEqual([]);
  });
});
