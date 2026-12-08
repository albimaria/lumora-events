'use client';

import { use, useEffect, useState } from 'react';
import { BlogEditor } from '@/components/admin/blog/BlogEditor';
import { Spinner } from '@/components/admin/ui';
import { apiGet } from '@/lib/api-client';
import type { BlogFull } from '@/lib/types';

export default function EditPostPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [blog, setBlog] = useState<BlogFull | null>(null);
  const [error, setError] = useState('');
  useEffect(() => { apiGet<BlogFull>(`/admin/blogs/${id}`).then(setBlog).catch((e) => setError(e.message)); }, [id]);
  if (error) return <p role="alert" className="rounded-xl border border-danger/30 bg-danger/10 p-4 text-sm text-danger">{error}</p>;
  if (!blog) return <Spinner label="Loading post…" />;
  return <BlogEditor key={blog.id} initial={blog} />;
}
