import { SITE_NAME } from '@/lib/site';

/** Same mark as app/icon.svg: a rupee sign inside a speech bubble. */
export function LogoMark({ className = 'h-8 w-8' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <path
        fill="#4F46E5"
        d="M18 4h28a14 14 0 0 1 14 14v22a14 14 0 0 1-14 14H30L16 62.5a1.6 1.6 0 0 1-2.5-1.3V53.3A14 14 0 0 1 4 40V18A14 14 0 0 1 18 4Z"
      />
      <path
        fill="none"
        stroke="#fff"
        strokeWidth="5"
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M22 16h20M22 25h20M22 16h6a9 9 0 0 1 0 18h-6l15 12"
      />
    </svg>
  );
}

export function Logo() {
  return (
    <span className="flex items-center gap-2.5 font-extrabold tracking-tight text-foreground">
      <LogoMark />
      {SITE_NAME}
    </span>
  );
}
