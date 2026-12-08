import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';

const uploadWithProgress = vi.fn();
vi.mock('@/lib/api-client', () => ({ uploadWithProgress: (...a: unknown[]) => uploadWithProgress(...a) }));

import { GalleryUploader } from '@/components/admin/gallery/GalleryUploader';

const fakeFile = (name: string, type: string, size: number) => {
  const f = new File(['x'], name, { type });
  Object.defineProperty(f, 'size', { value: size });
  return f;
};

describe('<GalleryUploader />', () => {
  beforeEach(() => uploadWithProgress.mockReset());

  it('rejects an oversized image instantly and never uploads it', async () => {
    render(<GalleryUploader categories={[]} onUploaded={vi.fn()} onClose={vi.fn()} />);
    await userEvent.upload(screen.getByLabelText('Choose image or video files'), fakeFile('huge.jpg', 'image/jpeg', 4 * 1024 * 1024), { applyAccept: false });
    const alert = screen.getByRole('alert');
    expect(within(alert).getByText(/Images must be 3 MB or less\. This file is 4\.00 MB\./)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /upload/i })).toBeDisabled();
  });

  it('rejects a video over 16 MB', async () => {
    render(<GalleryUploader categories={[]} onUploaded={vi.fn()} onClose={vi.fn()} />);
    await userEvent.upload(screen.getByLabelText('Choose image or video files'), fakeFile('long.mp4', 'video/mp4', 17 * 1024 * 1024), { applyAccept: false });
    expect(screen.getByText(/Videos must be 16 MB or less/)).toBeInTheDocument();
  });

  it('requires alt text, then uploads a valid image with its metadata', async () => {
    const onUploaded = vi.fn();
    uploadWithProgress.mockImplementation(async () => ({ id: 'g1' }));
    render(<GalleryUploader categories={[{ id: 'c1', name: 'Weddings', slug: 'weddings' }]} onUploaded={onUploaded} onClose={vi.fn()} />);
    await userEvent.upload(screen.getByLabelText('Choose image or video files'), fakeFile('floral-arch.webp', 'image/webp', 500 * 1024));

    expect(screen.getByLabelText(/Image title/)).toHaveValue('Floral arch'); // title derived from the file name
    await userEvent.click(screen.getByRole('button', { name: /upload 1 file/i }));
    expect(screen.getByText(/Alt text is required for images/)).toBeInTheDocument();
    expect(uploadWithProgress).not.toHaveBeenCalled();

    await userEvent.type(screen.getByLabelText(/Alt text/), 'Floral arch on a beach at sunset');
    await userEvent.selectOptions(screen.getByLabelText('Publication status'), 'PUBLISHED');
    await userEvent.click(screen.getByRole('button', { name: /upload 1 file/i }));

    expect(uploadWithProgress).toHaveBeenCalledTimes(1);
    const [url, fd] = uploadWithProgress.mock.calls[0] as [string, FormData];
    expect(url).toBe('/admin/gallery');
    expect(fd.get('altText')).toBe('Floral arch on a beach at sunset');
    expect(fd.get('status')).toBe('PUBLISHED');
    expect(fd.get('type')).toBe('IMAGE');
    expect(onUploaded).toHaveBeenCalledWith({ id: 'g1' });
    expect(await screen.findByText(/Uploaded and published/)).toBeInTheDocument();
  });
});
