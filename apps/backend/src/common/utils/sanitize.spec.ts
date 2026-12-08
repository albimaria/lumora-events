import { sanitizeBlogHtml, stripHtml } from './sanitize.js';
import { SLUG_PATTERN, toSlug } from './slug.js';

describe('sanitizeBlogHtml', () => {
  it('removes scripts, event handlers and javascript: URLs', () => {
    const out = sanitizeBlogHtml('<p onclick="x()">Hi<script>alert(1)</script></p><img src="x" onerror="alert(1)"><a href="javascript:alert(1)">l</a>');
    expect(out).not.toMatch(/script|onclick|onerror|javascript:/i);
    expect(out).toContain('<p>Hi</p>');
  });

  it('keeps editorial formatting', () => {
    const html = '<h2>Title</h2><p><strong>b</strong> <em>i</em></p><ul><li>one</li></ul><blockquote>q</blockquote>';
    expect(sanitizeBlogHtml(html)).toBe(html);
  });

  it('only allows YouTube/Vimeo iframes', () => {
    expect(sanitizeBlogHtml('<iframe src="https://evil.example/x"></iframe>')).not.toContain('evil.example');
    expect(sanitizeBlogHtml('<iframe src="https://www.youtube.com/embed/abc"></iframe>')).toContain('youtube.com/embed/abc');
  });

  it('stripHtml returns plain text', () => {
    expect(stripHtml('<h2>Hello</h2><p>world</p>').replace(/\s+/g, ' ').trim()).toBe('Hello world');
  });
});

describe('toSlug', () => {
  it('produces SEO-friendly slugs', () => {
    expect(toSlug('  Essential Wedding Planning Tips!  ')).toBe('essential-wedding-planning-tips');
    expect(toSlug('Café & Décor — 2026')).toMatch(SLUG_PATTERN);
  });
});
