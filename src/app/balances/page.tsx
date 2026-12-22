import type { Metadata } from 'next';
import { BalanceView } from '@/components/balances/balance-view';
import { PageHeader } from '@/components/layout/page-header';

export const metadata: Metadata = { title: 'Balances' };

export default function BalancesPage() {
  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <PageHeader
        title="Balances"
        description="Who owes whom — record settlements in ₹."
      />
      <BalanceView />
    </div>
  );
}
