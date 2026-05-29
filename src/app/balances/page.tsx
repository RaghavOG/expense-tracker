import { BalanceView } from '@/components/balances/balance-view';

export default function BalancesPage() {
  return (
    <main className="space-y-4">
      <header>
        <h1 className="text-2xl font-bold tracking-tight">Balances</h1>
        <p className="text-sm text-muted-foreground">Who owes whom & record settlements (₹)</p>
      </header>
      <BalanceView />
    </main>
  );
}
