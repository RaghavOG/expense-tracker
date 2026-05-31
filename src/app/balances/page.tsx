import { BalanceView } from '@/components/balances/balance-view';
import { PageHeader } from '@/components/layout/page-header';

export default function BalancesPage() {
  return (
    <div className="space-y-5">
      <PageHeader
        title="Balances"
        description="Who owes whom — record settlements in ₹."
      />
      <BalanceView />
    </div>
  );
}
