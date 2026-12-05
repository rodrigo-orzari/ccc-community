import { MetadataRoute } from 'next';

export const dynamic = 'force-static';

const baseUrl = 'https://comparecloudcosts.com';

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date();

  return [
    { url: `${baseUrl}/`, lastModified, changeFrequency: 'daily', priority: 1 },
    { url: `${baseUrl}/categories`, lastModified, changeFrequency: 'daily', priority: 0.8 },
    { url: `${baseUrl}/providers`, lastModified, changeFrequency: 'daily', priority: 0.8 },
  ];
}
