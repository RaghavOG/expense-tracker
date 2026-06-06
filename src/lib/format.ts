/** Always display amounts in Indian Rupees (₹), never USD. */
export function formatCurrency(amount: number): string {
  const formatted = new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(Math.abs(amount));
  const sign = amount < 0 ? '-' : '';
  return `${sign}₹${formatted}`;
}

export function formatDate(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

/** e.g. "Monday, 31 May 2026" */
export function formatDayAndDate(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  return d.toLocaleDateString('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

/** e.g. "Monday, 31 May" (no year — for recent items) */
export function formatDayAndDateShort(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  return d.toLocaleDateString('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'short',
  });
}

/** Section header: "Today · Monday, 31 May" or "Friday, 28 May" */
export function formatGroupDateHeader(date: Date | string, reference: Date = new Date()): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  const dayLabel = formatDayAndDateShort(d);

  const today = new Date(reference.getFullYear(), reference.getMonth(), reference.getDate());
  const target = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const diffDays = Math.round((today.getTime() - target.getTime()) / 86400000);

  if (diffDays === 0) return `Today · ${dayLabel}`;
  if (diffDays === 1) return `Yesterday · ${dayLabel}`;
  if (diffDays > 1 && diffDays < 7) return `${diffDays} days ago · ${dayLabel}`;
  return dayLabel;
}

/** Inline meta: expense row subtitle */
export function formatExpenseWhen(date: Date | string): string {
  return formatDayAndDateShort(date);
}

/** Added timestamp with day */
export function formatAddedWhen(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  const now = new Date();
  const sameDay =
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate();

  const time = d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
  if (sameDay) return `Added today (${time}) · ${formatDayAndDateShort(d)}`;
  return `Added ${formatDayAndDateShort(d)} · ${time}`;
}
