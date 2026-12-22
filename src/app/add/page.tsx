import type { Metadata } from 'next';
import { AddTabs, type AddMode } from '@/app/add/add-tabs';
import { PageHeader } from '@/components/layout/page-header';
import { getSessionUser } from '@/lib/auth/server-session';

export const metadata: Metadata = { title: 'Add' };

type SearchParams = Record<string, string | string[] | undefined>;

function readMode(params: SearchParams): AddMode {
  if (params.bulk === '1') return 'bulk';
  const mode = params.mode;
  return mode === 'income' || mode === 'detail' || mode === 'bulk' ? mode : 'quick';
}

export default async function AddPage({ searchParams }: { searchParams: SearchParams }) {
  const session = await getSessionUser();
  if (!session) return null;
  const quick = typeof searchParams.quick === 'string' ? searchParams.quick : undefined;

  return (
    <div className="mx-auto max-w-xl space-y-5">
      <PageHeader title="Add" />
      <AddTabs
        initialMode={readMode(searchParams)}
        merchantId={quick}
        selfName={session.displayName}
      />
    </div>
  );
}
