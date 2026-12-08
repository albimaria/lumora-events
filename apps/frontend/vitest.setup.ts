import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach, vi } from 'vitest';
import React from 'react';

afterEach(() => cleanup());

// next/image needs the Next runtime; a plain <img> keeps tests about our markup.
vi.mock('next/image', () => ({
  default: (props: Record<string, unknown>) => {
    const { src, alt, ...rest } = props;
    for (const k of ['fill', 'priority', 'sizes', 'quality', 'placeholder', 'blurDataURL']) delete rest[k];
    return React.createElement('img', { src: typeof src === 'string' ? src : '', alt, ...rest });
  },
}));

// jsdom lacks these browser APIs used by our components.
URL.createObjectURL = vi.fn(() => 'blob:mock');
URL.revokeObjectURL = vi.fn();
window.scrollTo ??= vi.fn() as never;
class IO { observe() {} unobserve() {} disconnect() {} takeRecords() { return []; } }
(globalThis as Record<string, unknown>).IntersectionObserver ??= IO;
(globalThis as Record<string, unknown>).ResizeObserver ??= IO;
window.matchMedia ??= ((q: string) => ({ matches: false, media: q, onchange: null, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {}, dispatchEvent: () => false })) as never;
Element.prototype.scrollIntoView ??= vi.fn();
