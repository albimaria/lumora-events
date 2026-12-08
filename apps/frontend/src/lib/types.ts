export type PublishStatus = 'DRAFT' | 'PUBLISHED' | 'SCHEDULED';

export interface Paged<T> {
  data: T[];
  meta: { total: number; page: number; limit: number; totalPages: number; unread?: number };
}

export interface Category {
  id: string;
  name: string;
  slug: string;
}

export interface GalleryItem {
  id: string;
  type: 'IMAGE' | 'VIDEO';
  title: string;
  altText: string | null;
  caption: string | null;
  description: string | null;
  seoTitle: string | null;
  seoDescription: string | null;
  status: 'DRAFT' | 'PUBLISHED';
  publishedAt: string | null;
  category: Category | null;
  url: string;
  mimeType: string;
  sizeBytes: number;
  width: number | null;
  height: number | null;
  thumbnailUrl: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface MediaRef {
  url: string;
  width: number | null;
  height: number | null;
}

export interface BlogCard {
  id: string;
  title: string;
  slug: string;
  authorName: string;
  excerpt: string;
  status: PublishStatus;
  publishedAt: string | null;
  readingMinutes: number;
  featuredImage: MediaRef | null;
  featuredImageAlt: string;
  category: Category | null;
  tags: { name: string; slug: string }[];
  updatedAt: string;
}

export interface BlogFull extends BlogCard {
  content: string;
  metaTitle: string | null;
  metaDescription: string | null;
  focusKeyword: string | null;
  canonicalUrl: string | null;
  ogTitle: string | null;
  ogDescription: string | null;
  ogImage: MediaRef | null;
  featuredImageId: string | null;
  ogImageId: string | null;
  categoryId: string | null;
  createdAt: string;
}

export interface EventItem {
  id: string;
  title: string;
  slug: string;
  category: string;
  summary: string;
  description: string;
  venue: string | null;
  eventDate: string | null;
  guestCount: number | null;
  featured: boolean;
  status: 'DRAFT' | 'PUBLISHED';
  imageId: string | null;
  imageUrl: string | null;
  imageAlt: string | null;
  sortOrder: number;
}

export interface ServiceItem {
  id: string;
  title: string;
  slug: string;
  tagline: string;
  description: string;
  features: string[];
  icon: string | null;
  status: 'DRAFT' | 'PUBLISHED';
  imageId: string | null;
  imageUrl: string | null;
  imageAlt: string | null;
  sortOrder: number;
}

export interface SeoSetting {
  pageKey: string;
  metaTitle: string;
  metaDescription: string;
  ogImageUrl: string | null;
  noIndex: boolean;
  updatedAt: string;
}

export interface SiteSettings {
  siteName?: string;
  tagline?: string;
  contactEmail?: string;
  contactPhone?: string;
  address?: string;
  officeHours?: string;
  social?: { instagram?: string; facebook?: string; linkedin?: string; youtube?: string };
}

export interface MediaAsset {
  id: string;
  url: string;
  width: number | null;
  height: number | null;
  mimeType: string;
  sizeBytes: number;
}

export interface Admin {
  id: string;
  email: string;
  name: string;
  role: 'SUPER_ADMIN' | 'EDITOR';
  mustChangePassword: boolean;
}

export interface ContactMessage {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  subject: string;
  message: string;
  isRead: boolean;
  createdAt: string;
}
