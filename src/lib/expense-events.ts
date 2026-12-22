/** Lets client-fetched lists refresh when an expense is added or undone from the quick-add box. */
const EVENT = 'expenses:changed';

export function emitExpensesChanged(): void {
  window.dispatchEvent(new Event(EVENT));
}

export function onExpensesChanged(handler: () => void): () => void {
  window.addEventListener(EVENT, handler);
  return () => window.removeEventListener(EVENT, handler);
}
