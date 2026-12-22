import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/site';

/** Only pages a signed-out visitor can open and that are worth finding. */
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: SITE_URL, priority: 1 },
    { url: `${SITE_URL}/register`, priority: 0.6 },
    { url: `${SITE_URL}/login`, priority: 0.4 },
  ];
}
