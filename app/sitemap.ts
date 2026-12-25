import type { MetadataRoute } from 'next';
import { projects } from '@/lib/data';

const baseUrl = (process.env.NEXT_PUBLIC_SITE_URL ?? 'https://jmistry.com').replace(/\/$/, '');

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date();
  return [
    { url: baseUrl, lastModified, changeFrequency: 'monthly', priority: 1 },
    ...projects.map(({ slug }) => ({
      url: `${baseUrl}/work/${slug}`,
      lastModified,
      changeFrequency: 'monthly' as const,
      priority: 0.8,
    })),
    { url: `${baseUrl}/privacy`, lastModified, changeFrequency: 'yearly', priority: 0.3 },
  ];
}
