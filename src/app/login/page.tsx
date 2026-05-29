import { Suspense } from 'react';
import { LoginForm } from '@/app/login/login-form';

export default function LoginPage() {
  return (
    <div className="min-h-[calc(100vh-2rem)] flex flex-col justify-center -mx-4 -mt-4 px-4 bg-gradient-to-b from-background to-muted">
      <Suspense fallback={<p className="text-center text-sm text-muted-foreground">Loading…</p>}>
        <LoginForm />
      </Suspense>
    </div>
  );
}
