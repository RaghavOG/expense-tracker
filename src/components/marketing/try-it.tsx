'use client';

import { useMemo, useRef, useState } from 'react';
import { MicButton } from '@/components/quick-add/mic-button';
import { KEYBOARD_VOICE_HINT, openKeyboard, useVoiceInput } from '@/hooks/use-voice-input';
import { getCategoryColor, getCategoryLabel } from '@/lib/categories';
import { dateFromDayKey } from '@/lib/expense-dates';
import { formatCurrency, formatGroupDateHeader } from '@/lib/format';
import { parseQuickEntries } from '@/lib/quick-parse';

const EXAMPLES = ['swiggy 280 and uber 150', 'dinner 900 split with Sam', 'kal chai 20'];

/** The real parser from the app, running in the visitor's browser. Nothing is saved. */
export function TryIt() {
  const inputRef = useRef<HTMLInputElement>(null);
  const [text, setText] = useState(EXAMPLES[0]);
  const [message, setMessage] = useState<string | null>(null);
  const voice = useVoiceInput({
    onTranscript: setText,
    onDone: setText,
    onError: setMessage,
  });
  const entries = useMemo(() => parseQuickEntries(text, { selfName: 'You' }), [text]);

  return (
    <div className="rounded-3xl border border-border bg-card p-4 shadow-lift sm:p-6">
      <label htmlFor="try-it" className="text-sm font-semibold text-muted-foreground">
        Try it here
      </label>
      <div className="mt-2 flex items-center gap-2 rounded-2xl border border-input bg-background p-2 pl-4 focus-within:border-primary">
        <input
          ref={inputRef}
          id="try-it"
          value={text}
          maxLength={300}
          autoComplete="off"
          onChange={(e) => setText(e.target.value)}
          placeholder={voice.listening ? 'Listening…' : 'swiggy 280'}
          className="h-12 w-full min-w-0 bg-transparent text-lg font-semibold outline-none placeholder:text-muted-foreground/60"
        />
        {voice.supported && (
          <MicButton
            listening={voice.listening}
            onClick={() => {
              setMessage(null);
              if (voice.viaKeyboard) {
                setText('');
                setMessage(KEYBOARD_VOICE_HINT);
                openKeyboard(inputRef.current);
              } else if (voice.listening) voice.stop();
              else {
                setText('');
                voice.start('en-IN');
              }
            }}
          />
        )}
      </div>
      {message && <p className="mt-2 text-sm font-medium">{message}</p>}

      <ul className="mt-4 min-h-36 divide-y divide-border" aria-live="polite">
        {entries.map((e, i) => (
          <li key={i} className="flex items-center gap-3 py-3">
            <span
              className="h-3 w-3 shrink-0 rounded-full"
              style={{ backgroundColor: getCategoryColor(e.category) }}
            />
            <span className="min-w-0 flex-1">
              <span className="block truncate font-semibold">{e.note || 'Expense'}</span>
              <span className="block truncate text-sm text-muted-foreground" suppressHydrationWarning>
                {[
                  getCategoryLabel(e.category),
                  formatGroupDateHeader(dateFromDayKey(e.dateKey)).split(' · ')[0],
                  e.people.length > 1 ? `split with ${e.people.slice(1).join(', ')}` : null,
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </span>
            </span>
            <span className="text-lg font-extrabold tabular-nums">
              {e.amount === null ? '₹ —' : formatCurrency(e.amount)}
            </span>
          </li>
        ))}
      </ul>

      <div className="mt-2 flex flex-wrap gap-2">
        {EXAMPLES.map((example) => (
          <button
            key={example}
            type="button"
            onClick={() => setText(example)}
            className="h-10 rounded-full bg-muted px-4 text-sm font-medium hover:bg-accent"
          >
            {example}
          </button>
        ))}
      </div>
    </div>
  );
}
