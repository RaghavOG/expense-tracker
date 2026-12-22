import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Sign in',
  description: 'Sign in to your expense tracker to log spending, split bills and check balances.',
  alternates: { canonical: '/login' },
  openGraph: { title: 'Sign in', description: 'Sign in to your expense tracker to log spending, split bills and check balances.', url: '/login' },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
