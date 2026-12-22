import { expect, it } from 'vitest';
import { needsKeyboardDictation } from '@/hooks/use-voice-input';

const nav = (standalone: boolean | undefined, maxTouchPoints: number) =>
  ({ standalone, maxTouchPoints }) as unknown as Navigator;

it('uses keyboard dictation only in an iPhone or iPad Home Screen app', () => {
  expect(needsKeyboardDictation(nav(true, 5))).toBe(true);
  expect(needsKeyboardDictation(nav(false, 5))).toBe(false); // Safari tab
  expect(needsKeyboardDictation(nav(undefined, 5))).toBe(false); // Android
  expect(needsKeyboardDictation(nav(undefined, 0))).toBe(false); // desktop
});
