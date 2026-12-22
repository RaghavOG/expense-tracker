import type { MetadataRoute } from 'next';
import { SITE_DESCRIPTION, SITE_NAME } from '@/lib/site';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: SITE_NAME,
    short_name: 'Expenses',
    description: SITE_DESCRIPTION,
    id: '/',
    start_url: '/',
    display: 'standalone',
    background_color: '#0C0D13',
    theme_color: '#4F46E5',
    categories: ['finance', 'productivity'],
    icons: [
      { src: '/icon.svg', type: 'image/svg+xml', sizes: 'any' },
      { src: '/icon-192.png', type: 'image/png', sizes: '192x192' },
      { src: '/icon-512.png', type: 'image/png', sizes: '512x512' },
      { src: '/icon-512.png', type: 'image/png', sizes: '512x512', purpose: 'maskable' },
    ],
    // Long-press the installed icon to jump straight in.
    shortcuts: [
      { name: 'Add expense', url: '/add' },
      { name: 'Balances', url: '/balances' },
    ],
  };
}
