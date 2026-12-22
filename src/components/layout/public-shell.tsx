import Link from 'next/link';
import { Logo } from '@/components/layout/logo';
import { ThemeToggle } from '@/components/theme/theme-toggle';
import { Button } from '@/components/ui/button';
import { OWNER, RELATED_PROJECTS, SITE_NAME } from '@/lib/site';

/** Header and footer for signed-out pages. */
export function PublicShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-6xl flex-col px-4 sm:px-6">
      <header className="flex items-center justify-between gap-3 py-4">
        <Link href="/">
          <Logo />
        </Link>
        <div className="flex items-center gap-1">
          <ThemeToggle />
          <Button asChild variant="ghost">
            <Link href="/login">Sign in</Link>
          </Button>
        </div>
      </header>

      <main className="flex-1">{children}</main>

      <footer className="mt-16 space-y-6 border-t border-border py-10 text-sm text-muted-foreground">
        <nav aria-label="More projects">
          <h2 className="font-semibold text-foreground">More projects by {OWNER.name}</h2>
          <ul className="mt-3 flex flex-wrap gap-x-8 gap-y-3">
            {RELATED_PROJECTS.map((p) => (
              <li key={p.url}>
                <a
                  href={p.url}
                  className="font-medium text-foreground underline-offset-4 hover:underline"
                >
                  {p.name}
                </a>
                , {p.about}
              </li>
            ))}
          </ul>
        </nav>
        <p>
          {SITE_NAME} is built by{' '}
          <a
            href={OWNER.url}
            className="font-medium text-foreground underline-offset-4 hover:underline"
          >
            {OWNER.name}
          </a>
          .
        </p>
      </footer>
    </div>
  );
}
