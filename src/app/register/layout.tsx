import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Create a free account',
  description: 'Create a free account and log your first expense in seconds by typing or speaking.',
  alternates: { canonical: '/register' },
  openGraph: { title: 'Create a free account', description: 'Create a free account and log your first expense in seconds by typing or speaking.', url: '/register' },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
