import { cn } from '@/lib/utils';

type StepperProps = {
  steps: string[];
  current: number;
  className?: string;
};

export function Stepper({ steps, current, className }: StepperProps) {
  return (
    <div className={cn('flex items-center gap-2', className)}>
      {steps.map((label, i) => {
        const done = i < current;
        const active = i === current;
        return (
          <div key={label} className="flex flex-1 flex-col items-center gap-1.5">
            <div className="flex w-full items-center gap-1">
              {i > 0 && (
                <div
                  className={cn('h-0.5 flex-1 rounded-full', done ? 'bg-primary' : 'bg-border')}
                />
              )}
              <span
                className={cn(
                  'flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold transition-colors',
                  active && 'bg-primary text-primary-foreground shadow-sm',
                  done && !active && 'bg-primary/20 text-primary',
                  !done && !active && 'bg-muted text-muted-foreground',
                )}
              >
                {done && !active ? '✓' : i + 1}
              </span>
              {i < steps.length - 1 && (
                <div
                  className={cn(
                    'h-0.5 flex-1 rounded-full',
                    i < current ? 'bg-primary' : 'bg-border',
                  )}
                />
              )}
            </div>
            <span
              className={cn(
                'text-[10px] font-medium uppercase tracking-wide',
                active ? 'text-foreground' : 'text-muted-foreground',
              )}
            >
              {label}
            </span>
          </div>
        );
      })}
    </div>
  );
}
