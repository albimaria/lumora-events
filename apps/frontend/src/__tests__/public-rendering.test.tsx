import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { BlogCardView } from '@/components/site/BlogCardView';
import { GalleryExplorer } from '@/components/site/GalleryExplorer';
import type { BlogCard, GalleryItem } from '@/lib/types';

const post: BlogCard = {
  id: 'b1', title: 'Essential Wedding Planning Tips', slug: 'essential-wedding-planning-tips', authorName: 'Asha Menon',
  excerpt: 'Twelve practical tips for a calm, beautiful wedding day.', status: 'PUBLISHED', publishedAt: '2026-11-20T10:00:00.000Z',
  readingMinutes: 6, featuredImage: { url: '/uploads/tips.webp', width: 1600, height: 1000 }, featuredImageAlt: 'Bride and groom under a floral arch',
  category: { id: 'c1', name: 'Weddings', slug: 'weddings' }, tags: [], updatedAt: '2026-11-20T10:00:00.000Z',
};

const item = (id: string, title: string, type: 'IMAGE' | 'VIDEO' = 'IMAGE'): GalleryItem => ({
  id, type, title, altText: type === 'IMAGE' ? `${title} alt` : null, caption: `${title} caption`, description: null, seoTitle: null, seoDescription: null,
  status: 'PUBLISHED', publishedAt: null, category: null, url: `/uploads/${id}.${type === 'IMAGE' ? 'webp' : 'mp4'}`, mimeType: type === 'IMAGE' ? 'image/webp' : 'video/mp4',
  sizeBytes: 1000, width: 1200, height: 800, thumbnailUrl: null, createdAt: '', updatedAt: '',
});

describe('blog card', () => {
  it('shows image, title, author, date, short description and Read More link', () => {
    render(<BlogCardView post={post} />);
    // The image link is a decorative duplicate of the title link (aria-hidden), so query by alt text.
    expect(screen.getByAltText(post.featuredImageAlt)).toHaveAttribute('src', '/uploads/tips.webp');
    expect(screen.getByRole('heading', { name: post.title })).toBeInTheDocument();
    expect(screen.getByText(/By Asha Menon/)).toBeInTheDocument();
    expect(screen.getByText('20 November 2026')).toBeInTheDocument();
    expect(screen.getByText(post.excerpt)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /read more/i })).toHaveAttribute('href', '/blog/essential-wedding-planning-tips');
  });
});

describe('public gallery', () => {
  const page = { data: [item('g1', 'Floral arch'), item('g2', 'Sangeet night'), item('v1', 'Highlight reel', 'VIDEO')], meta: { total: 3, page: 1, limit: 12, totalPages: 1 } };

  it('renders published items with their alt text', () => {
    render(<GalleryExplorer initial={page} categories={[]} />);
    expect(screen.getByRole('img', { name: 'Floral arch alt' })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Sangeet night alt' })).toBeInTheDocument();
    expect(screen.getByText('Highlight reel')).toBeInTheDocument();
  });

  it('opens a lightbox and closes it with Escape', async () => {
    render(<GalleryExplorer initial={page} categories={[]} />);
    await userEvent.click(screen.getAllByRole('button', { name: /floral arch/i })[0]);
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('shows an empty state when nothing is published', () => {
    render(<GalleryExplorer initial={{ data: [], meta: { total: 0, page: 1, limit: 12, totalPages: 0 } }} categories={[]} />);
    expect(screen.getByText(/no .*(items|photos|media)|coming soon|nothing/i)).toBeInTheDocument();
  });
});
