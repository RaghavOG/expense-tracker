'use client';

import { Mic, Square } from 'lucide-react';
import { cn } from '@/lib/utils';

export function MicButton({ listening, onClick }: { listening: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={listening}
      aria-label={listening ? 'Stop listening' : 'Speak an expense'}
      className={cn(
        'relative flex h-12 w-12 shrink-0 items-center justify-center rounded-full transition-transform active:scale-95',
        listening ? 'bg-expense text-white' : 'bg-primary text-primary-foreground',
      )}
    >
      {listening && (
        <span className="absolute inset-0 animate-ping rounded-full bg-expense/50 motion-reduce:hidden" />
      )}
      {listening ? (
        <Square className="relative h-4 w-4 fill-current" />
      ) : (
        <Mic className="relative h-5 w-5" />
      )}
    </button>
  );
}
