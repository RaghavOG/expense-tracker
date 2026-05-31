import { Suspense } from 'react';
import { LoginForm } from '@/app/login/login-form';

export default function LoginPage() {
  return (
    <div className="flex min-h-[70dvh] flex-col justify-center -mx-4 px-4">
      <Suspense
        fallback={<p className="text-center text-sm text-muted-foreground">Loading…</p>}
      >
        <LoginForm />
      </Suspense>
    </div>
  );
}
