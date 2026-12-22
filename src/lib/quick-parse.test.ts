import { describe, expect, it } from 'vitest';
import { parseQuickEntries, type QuickParseContext } from '@/lib/quick-parse';

// Tuesday 22 Dec 2026, 02:00 in India — still 21 Dec in UTC.
const now = new Date('2026-12-21T20:30:00Z');
const ctx: QuickParseContext = { selfName: 'Alex', contacts: ['Sam', 'Riya'], now };
const one = (text: string, extra: Partial<QuickParseContext> = {}) => {
  const entries = parseQuickEntries(text, { ...ctx, ...extra });
  expect(entries).toHaveLength(1);
  return entries[0];
};

describe('parseQuickEntries — amounts', () => {
  it.each([
    ['swiggy 280', 280, 'Swiggy'],
    ['₹1,200 shoes', 1200, 'Shoes'],
    ['Rs. 50 chai', 50, 'Chai'],
    ['spent 95.50 on uber', 95.5, 'Uber'],
    ['rent 1.5k', 1500, 'Rent'],
    ['laptop 1.2 lakh', 120000, 'Laptop'],
    ['2 coffees 240', 240, '2 coffees'],
    ['2 kg apples 180', 180, '2 kg apples'],
    ['paneer 500 g 90', 90, 'Paneer 500 g'],
    ['7up 40', 40, '7up'],
    ['chai 20/-', 20, 'Chai'],
    ['doctors 300', 300, 'Doctors'],
  ])('%s', (text, amount, note) => {
    expect(one(text)).toMatchObject({ amount, note });
  });

  it.each([
    ['swiggy two hundred and eighty rupees', 280],
    ['uber two fifty', 250],
    ['uber one twenty five', 125],
    ['rent fifteen thousand five hundred', 15500],
  ])('spelled out: %s', (text, amount) => {
    expect(one(text).amount).toBe(amount);
  });

  it('has no amount until one is given', () => {
    expect(one('swiggy').amount).toBeNull();
    expect(parseQuickEntries('  ', ctx)).toEqual([]);
  });
});

describe('parseQuickEntries — Hindi and Hinglish', () => {
  it('reads Devanagari digits, dates and keywords', () => {
    expect(one('कल चाय २० रुपये')).toMatchObject({
      amount: 20,
      category: 'offline_food',
      dateKey: '2026-12-21',
      note: 'चाय',
    });
    expect(one('kal auto 60')).toMatchObject({ amount: 60, category: 'daily_travel' });
  });
});

describe('parseQuickEntries — dates use the India calendar', () => {
  it.each([
    ['chai 20', '2026-12-22'],
    ['chai 20 today', '2026-12-22'],
    ['chai 20 yesterday', '2026-12-21'],
    ['chai 20 day before yesterday', '2026-12-20'],
    ['chai 20 3 days ago', '2026-12-19'],
    ['17 jun swiggy 280', '2026-06-17'],
    ['june 17 swiggy 280', '2026-06-17'],
    ['swiggy 280 on 28 dec', '2025-12-28'],
    ['swiggy 280 5/11', '2026-11-05'],
    ['swiggy 280 last tuesday', '2026-12-15'],
    ['swiggy 280 on monday', '2026-12-21'],
  ])('%s', (text, dateKey) => {
    expect(one(text).dateKey).toBe(dateKey);
  });
});

describe('parseQuickEntries — people', () => {
  it('splits with saved people and with new names after "split with"', () => {
    expect(one('dinner 900 with sam and riya')).toMatchObject({
      amount: 900,
      note: 'Dinner',
      paidBy: 'Alex',
      people: ['Alex', 'Sam', 'Riya'],
    });
    expect(one('split with sam and riya 500 pizza').people).toEqual(['Alex', 'Sam', 'Riya']);
    expect(one('cab 300 split with jordan').people).toEqual(['Alex', 'Jordan']);
  });

  it('does not mistake food for people', () => {
    expect(one('burger with fries 200')).toMatchObject({ note: 'Burger with fries', people: ['Alex'] });
  });

  it('knows when someone else paid', () => {
    expect(one('Sam paid 500 for dinner')).toMatchObject({
      amount: 500,
      note: 'Dinner',
      paidBy: 'Sam',
      people: ['Alex', 'Sam'],
    });
    expect(one('dinner 500 paid by riya').paidBy).toBe('Riya');
  });
});

describe('parseQuickEntries — several at once', () => {
  it('splits a sentence into expenses and shares the date', () => {
    const r = parseQuickEntries('yesterday swiggy 280 and uber 150, chai 20', ctx);
    expect(r.map((e) => [e.note, e.amount, e.dateKey])).toEqual([
      ['Swiggy', 280, '2026-12-21'],
      ['Uber', 150, '2026-12-21'],
      ['Chai', 20, '2026-12-21'],
    ]);
  });

  it('keeps one item together', () => {
    expect(one('chips and coke 60')).toMatchObject({ note: 'Chips and coke', amount: 60 });
    expect(one('milk 2 packets and bread 90').amount).toBe(90);
  });

  it('keeps people with their own expense', () => {
    const r = parseQuickEntries('dinner 500 with Sam and Riya and uber 150', ctx);
    expect(r.map((e) => [e.note, e.amount, e.people.length])).toEqual([
      ['Dinner', 500, 3],
      ['Uber', 150, 1],
    ]);
  });
});

describe('parseQuickEntries — categories', () => {
  it('uses keywords, then merchant overrides, then what the user did before', () => {
    expect(one('flight 5000').category).toBe('special_travel');
    expect(one('something 50').category).toBe('misc');
    expect(
      one('swiggy 280', { overrides: [{ merchantId: 'swiggy', category: 'family' }] }).category,
    ).toBe('family');
    expect(one('gym 1000', { history: { gym: 'meds' } }).category).toBe('meds');
    // "bus" must not match inside "business".
    expect(one('business cards 300').category).toBe('misc');
  });
});
