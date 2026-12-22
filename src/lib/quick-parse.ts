import { type ExpenseCategory } from '@/lib/categories';
import { addDays, calendarDayKey } from '@/lib/expense-dates';
import { mergeQuickMerchants } from '@/lib/quick-merchants';
import type { QuickAddOverride } from '@/types/quick-add';

/**
 * Turns "swiggy 280 yesterday, split with Sam" into expenses, in the browser, with no API key.
 * Deterministic on purpose: it runs on every keystroke and on speech-to-text output, so it has
 * to be instant, free and predictable. The AI parser stays available for harder sentences.
 */

export type QuickEntry = {
  /** null until an amount is recognised. */
  amount: number | null;
  note: string;
  category: ExpenseCategory;
  /** YYYY-MM-DD in India time. */
  dateKey: string;
  paidBy: string;
  /** Everyone sharing the cost, including the user. */
  people: string[];
};

export type QuickParseContext = {
  selfName: string;
  contacts?: string[];
  overrides?: QuickAddOverride[];
  /** Lower-cased note → category the user last filed it under. */
  history?: Record<string, ExpenseCategory>;
  now?: Date;
};

/* ---------- word helpers (Unicode-aware: \b does not work for Hindi) ---------- */

const NOT_BEFORE = '(?<![\\p{L}\\p{M}\\p{N}])';
const NOT_AFTER = '(?![\\p{L}\\p{M}\\p{N}])';

function escapeRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function word(source: string, flags = 'iu'): RegExp {
  return new RegExp(`${NOT_BEFORE}(?:${source})${NOT_AFTER}`, flags);
}

/* ---------- number words, because some speech engines spell amounts out ---------- */

const ONES: Record<string, number> = {
  one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9,
  ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16,
  seventeen: 17, eighteen: 18, nineteen: 19,
};
const TENS: Record<string, number> = {
  twenty: 20, thirty: 30, forty: 40, fourty: 40, fifty: 50, sixty: 60, seventy: 70,
  eighty: 80, ninety: 90,
};
const SCALES: Record<string, number> = { hundred: 100, thousand: 1000, lakh: 100_000, lac: 100_000 };

const NUMBER_WORD = [...Object.keys(ONES), ...Object.keys(TENS), ...Object.keys(SCALES)].join('|');
const NUMBER_RUN = word(`(?:${NUMBER_WORD})(?:(?:\\s+and)?[\\s-]+(?:${NUMBER_WORD}))*`, 'giu');

function numberWordsToValue(run: string): number {
  let total = 0;
  let current = 0;
  for (const w of run.toLowerCase().split(/[\s-]+/)) {
    if (w === 'and') continue;
    if (w in SCALES) {
      const scale = SCALES[w];
      if (scale === 100) current = (current || 1) * 100;
      else {
        total += (current || 1) * scale;
        current = 0;
      }
      continue;
    }
    const value = ONES[w] ?? TENS[w];
    // Spoken shorthand: "two fifty" is 250, not 52.
    if (current >= 1 && current <= 9 && value >= 10) current = current * 100 + value;
    else current += value;
  }
  return total + current;
}

function normalize(text: string): string {
  return text
    .replace(/[०-९]/g, (d) => String(d.charCodeAt(0) - 0x0966))
    .replace(NUMBER_RUN, (run, at: number, whole: string) => {
      // "1.2 lakh" is handled by the amount matcher; don't turn it into "1.2 100000".
      if (/\d\s*$/.test(whole.slice(0, at))) return run;
      const value = numberWordsToValue(run);
      // Leave small counts ("two coffees") as words so they are never read as the price.
      return value >= 10 ? String(value) : run;
    });
}

/* ---------- dates ---------- */

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const MONTH_NAME =
  'jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?';
const WEEKDAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];

const DAY_MONTH = word(`(?:on\\s+)?(\\d{1,2})(?:st|nd|rd|th)?\\s*(?:of\\s+)?(${MONTH_NAME})`);
const MONTH_DAY = word(`(?:on\\s+)?(${MONTH_NAME})\\s*(\\d{1,2})(?:st|nd|rd|th)?`);
const SLASH_DATE = /(?<![\d/])(?:on\s+)?(\d{1,2})\/(\d{1,2})(?![\d/])/iu;

const RELATIVE_DAYS: Array<[RegExp, number]> = [
  [word('day before yesterday|parso|परसों'), -2],
  [word('yesterday|kal|कल'), -1],
  [word('today|aaj|आज'), 0],
];

function monthDayKey(month: number, day: number, now: Date): string | null {
  const year = Number(calendarDayKey(now).slice(0, 4));
  const build = (y: number) =>
    `${y}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  const probe = new Date(`${build(year)}T00:00:00Z`);
  // Rejects 31 Feb and the like, which JS would roll into the next month.
  if (Number.isNaN(probe.getTime()) || probe.getUTCDate() !== day) return null;
  const key = build(year);
  // People log the past: "28 Dec" typed in January means last year.
  return key > calendarDayKey(now) ? build(year - 1) : key;
}

function extractDate(text: string, now: Date): { rest: string; dateKey: string | null } {
  for (const [re, offset] of RELATIVE_DAYS) {
    if (re.test(text)) {
      return { rest: text.replace(re, ' '), dateKey: calendarDayKey(addDays(now, offset)) };
    }
  }

  const ago = text.match(word('(\\d{1,2})\\s+days?\\s+ago'));
  if (ago) {
    return {
      rest: text.replace(ago[0], ' '),
      dateKey: calendarDayKey(addDays(now, -Number(ago[1]))),
    };
  }

  const candidates: Array<[RegExp, (m: RegExpMatchArray) => [number, number]]> = [
    [DAY_MONTH, (m) => [MONTHS.indexOf(m[2].slice(0, 3).toLowerCase()), Number(m[1])]],
    [MONTH_DAY, (m) => [MONTHS.indexOf(m[1].slice(0, 3).toLowerCase()), Number(m[2])]],
    [SLASH_DATE, (m) => [Number(m[2]) - 1, Number(m[1])]],
  ];
  for (const [re, read] of candidates) {
    const m = text.match(re);
    if (!m) continue;
    const [month, day] = read(m);
    const dateKey = month >= 0 && month < 12 ? monthDayKey(month, day, now) : null;
    if (dateKey) return { rest: text.replace(m[0], ' '), dateKey };
  }

  const weekday = text.match(word(`(?:on\\s+|last\\s+)(${WEEKDAYS.join('|')})`));
  if (weekday) {
    const today = new Date(`${calendarDayKey(now)}T00:00:00Z`).getUTCDay();
    const back = (today - WEEKDAYS.indexOf(weekday[1].toLowerCase()) + 7) % 7 || 7;
    return { rest: text.replace(weekday[0], ' '), dateKey: calendarDayKey(addDays(now, -back)) };
  }

  return { rest: text, dateKey: null };
}

/* ---------- amount ---------- */

const CURRENCY = '₹|rs\\.?|inr|rupees?|rupaye|रुपये|रुपए|रुपया|bucks';
const AMOUNT = new RegExp(
  `(?<![\\p{L}\\p{N}.])(?<pre>(?:${CURRENCY})\\s*)?(?<num>\\d[\\d,]*(?:\\.\\d{1,2})?)` +
    `(?:\\s*(?<scale>k|thousand|hundred|lakh|lac|हज़ार|हजार|सौ|लाख)${NOT_AFTER})?` +
    `(?<post>\\s*(?:(?:${CURRENCY})${NOT_AFTER}|/-))?(?![\\p{N}])(?<glued>\\p{L})?`,
  'giu',
);
const SCALE_VALUE: Record<string, number> = {
  k: 1000, thousand: 1000, 'हज़ार': 1000, 'हजार': 1000, hundred: 100, 'सौ': 100,
  lakh: 100_000, lac: 100_000, 'लाख': 100_000,
};
/** "2 kg apples 180": a number followed by one of these is a quantity, not the price. */
const UNIT_AFTER =
  /^\s*(?:kgs?|g|gms?|grams?|ml|l|ltrs?|litres?|liters?|kms?|pcs|pieces?|packets?|packs?|plates?|cups?|dozen|people|persons?|x|%|am|pm)(?![\p{L}\p{N}])/iu;

type AmountMatch = { value: number; start: number; end: number; marked: boolean };

function findAmount(text: string): AmountMatch | null {
  const found: AmountMatch[] = [];
  for (const m of text.matchAll(AMOUNT)) {
    const g = m.groups ?? {};
    const marked = Boolean(g.pre || g.post);
    const start = m.index ?? 0;
    // "7up", "2BHK": digits glued to letters belong to a name.
    if (g.glued && !marked) continue;
    const end = start + m[0].length - (g.glued ? g.glued.length : 0);
    if (!marked && UNIT_AFTER.test(text.slice(end))) continue;
    const base = Number(g.num.replace(/,/g, ''));
    const value = Math.round(base * (g.scale ? SCALE_VALUE[g.scale.toLowerCase()] : 1) * 100) / 100;
    if (value > 0 && value <= 1_000_000_000) found.push({ value, start, end, marked });
  }
  if (found.length === 0) return null;
  // An explicit ₹/rs wins; otherwise the largest number is the price ("2 coffees 240").
  const marked = found.filter((f) => f.marked);
  return (marked.length > 0 ? marked : found).reduce((a, b) => (b.value > a.value ? b : a));
}

/* ---------- people ---------- */

const NOT_A_NAME = new Set(['me', 'myself', 'i', 'us', 'everyone', 'equally', 'half', 'the', 'my']);

function titleCase(s: string): string {
  return s.replace(/(^|\s)(\p{L})/gu, (_, gap: string, c: string) => gap + c.toUpperCase());
}

function extractPeople(
  text: string,
  selfName: string,
  contacts: string[],
): { rest: string; paidBy: string; people: string[] } {
  let rest = text;
  let paidBy = selfName;
  const others: string[] = [];
  const add = (name: string) => {
    const known = contacts.find((c) => c.toLowerCase() === name.toLowerCase());
    const label = known ?? titleCase(name);
    if (label.toLowerCase() === selfName.toLowerCase()) return;
    if (!others.some((o) => o.toLowerCase() === label.toLowerCase())) others.push(label);
  };

  for (const contact of contacts) {
    const name = escapeRegex(contact);
    const paid = rest.match(word(`paid\\s+by\\s+${name}|${name}\\s+(?:paid|ne\\s+diye)`));
    if (paid) {
      paidBy = contact;
      add(contact);
      rest = rest.replace(paid[0], ' ');
      break;
    }
  }

  // "split with X and Y" may introduce new names; a bare "with X" only counts for saved people,
  // otherwise "burger with fries" would split the bill with Fries.
  const contactNames = [...contacts].sort((a, b) => b.length - a.length).map(escapeRegex);
  const joiner = '(?:\\s*,\\s*(?:and\\s+)?|\\s+and\\s+|\\s*&\\s*)';
  const list = (name: string) => `(${name}(?:${joiner}${name})*)`;
  const anyName = contactNames.length ? `(?:${contactNames.join('|')}|\\p{L}+)` : '\\p{L}+';
  const patterns = [word(`split(?:\\s+(?:it|equally))*\\s+(?:with|between)\\s+${list(anyName)}`)];
  if (contactNames.length) {
    patterns.push(word(`(?:with|between)\\s+${list(`(?:${contactNames.join('|')})`)}`));
  }
  for (const re of patterns) {
    const m = rest.match(re);
    if (!m) continue;
    for (const name of m[1].split(/\s*,\s*(?:and\s+)?|\s+and\s+|\s*&\s*/iu)) {
      if (name && !NOT_A_NAME.has(name.toLowerCase())) add(name);
    }
    rest = rest.replace(m[0], ' ');
    break;
  }

  return { rest, paidBy, people: [selfName, ...others] };
}

/* ---------- category ---------- */

const KEYWORDS: Array<[ExpenseCategory, string]> = [
  ['electricity', 'electricity|power bill|light bill|bijli|बिजली'],
  ['rent_home', 'rent|kiraya|किराया|maintenance'],
  ['meds', 'medicines?|meds?|pharmacy|doctor|chemist|apollo|pharmeasy|1mg|hospital|clinic|dawai|दवाई|दवा'],
  ['fruit', 'fruits?|bananas?|apples?|mango(?:es)?|oranges?|grapes?|papaya|watermelon|phal|फल'],
  ['special_travel', 'flights?|trips?|hotel|airbnb|train|irctc|makemytrip|indigo|vacation|oyo'],
  ['daily_travel', 'uber|ola|rapido|metro|auto|bus|cab|taxi|petrol|diesel|fuel|parking|toll|fastag|namma yatri|ऑटो|पेट्रोल|बस|मेट्रो'],
  ['canteen', 'canteen|mess|cafeteria|कैंटीन'],
  ['online_food', 'swiggy|zomato|blinkit|zepto|instamart|bigbasket|eatsure|toing|pizza|dominos'],
  ['offline_food', 'lunch|dinner|breakfast|restaurant|cafe|coffee|chai|tea|dhaba|burger|biryani|food|khana|subway|kfc|mcdonalds?|starbucks|चाय|खाना|कॉफी'],
  ['gifts', 'gifts?|presents?|bouquet|तोहफा'],
  ['family', 'family|mom|mum|dad|mummy|papa|parents|मम्मी|पापा'],
  ['long_term_spend', 'laptop|phone|mobile|earbuds|headphones|furniture|fridge|tv|sip|mutual funds?|investment|insurance|appliances?'],
  ['short_term_daily', 'snacks?|milk|bread|eggs|grocer(?:y|ies)|vegetables?|sabzi|soap|shampoo|toothpaste|laundry|haircut|recharge|wifi|broadband|दूध|सब्ज़ी|सब्जी|किराना'],
];
const KEYWORD_RULES = KEYWORDS.map(([category, source]) => [category, word(source)] as const);

function pickCategory(note: string, ctx: QuickParseContext): ExpenseCategory {
  const key = note.trim().toLowerCase();
  if (!key) return 'misc';
  // hasOwnProperty: a note such as "constructor" must not hit Object.prototype.
  if (ctx.history && Object.prototype.hasOwnProperty.call(ctx.history, key)) return ctx.history[key];
  const merchant = mergeQuickMerchants(ctx.overrides).find((m) =>
    word(escapeRegex(m.name)).test(note),
  );
  if (merchant) return merchant.category;
  return KEYWORD_RULES.find(([, re]) => re.test(note))?.[0] ?? 'misc';
}

/* ---------- note ---------- */

const LEADING_FILLER = word(
  'i|we|have|just|please|add|added|log|spent|spend|paid|pay|bought|gave|got|for|on|at|to|of|in|from|a|an|the|and|expense|maine|मैंने|और',
);
const TRAILING_FILLER = word('for|on|at|to|of|in|from|a|the|and|by|with|was|is|cost|costs|spent|paid|split|ka|ke|ki|का|के|की|और');

function cleanNote(text: string): string {
  let s = text.replace(new RegExp(`(?:${CURRENCY})(?![\\p{L}\\p{M}])`, 'giu'), (m, at: number) =>
    // Only drop a currency word standing on its own, never the end of another word.
    at > 0 && /[\p{L}\p{M}]/u.test(text[at - 1]) ? m : ' ',
  );
  s = s.replace(/\s+/g, ' ');
  const edge = /^[\s,.;:–—-]+|[\s,.;:–—-]+$/g;
  for (let previous = ''; previous !== s; ) {
    previous = s;
    s = s.replace(edge, '');
    const lead = s.match(LEADING_FILLER);
    if (lead?.index === 0) s = s.slice(lead[0].length);
    s = s.replace(edge, '').replace(new RegExp(`${TRAILING_FILLER.source}$`, 'iu'), '');
  }
  return s ? s[0].toUpperCase() + s.slice(1) : '';
}

/* ---------- several expenses in one sentence ---------- */

const ITEM_BREAK = /\s*(?:\n|;|,(?!\d)|&)\s*|\s+(?:and|then|plus|aur|और)\s+/iu;

function splitItems(text: string, contacts: string[], now: Date): string[] {
  const separators = text.match(new RegExp(ITEM_BREAK.source, 'giu')) ?? [];
  const pieces = text.split(ITEM_BREAK);
  const isContact = (s: string) => contacts.some((c) => c.toLowerCase() === s.trim().toLowerCase());
  const priced = (s: string) => {
    const amount = findAmount(extractDate(s, now).rest);
    // Unmarked single digits are nearly always counts ("bread 2 and milk 60").
    return amount !== null && (amount.marked || amount.value >= 5);
  };

  const items: string[] = [];
  let pending = '';
  pieces.forEach((piece, i) => {
    const glue = i > 0 ? separators[i - 1] : '';
    if (!pending && items.length > 0 && isContact(piece)) {
      items[items.length - 1] += glue + piece;
      return;
    }
    pending = pending ? pending + glue + piece : piece;
    if (priced(pending)) {
      items.push(pending);
      pending = '';
    }
  });
  if (pending.trim()) {
    if (items.length > 0) items[items.length - 1] += ` ${pending}`;
    else items.push(pending);
  }
  return items;
}

function parseItem(text: string, ctx: QuickParseContext, now: Date) {
  const dated = extractDate(text, now);
  const { rest, paidBy, people } = extractPeople(dated.rest, ctx.selfName, ctx.contacts ?? []);
  const amount = findAmount(rest);
  const note = cleanNote(
    amount ? `${rest.slice(0, amount.start)} ${rest.slice(amount.end)}` : rest,
  ).slice(0, 200);
  return {
    dateKey: dated.dateKey,
    entry: { amount: amount?.value ?? null, note, category: pickCategory(note, ctx), paidBy, people },
  };
}

export function parseQuickEntries(input: string, ctx: QuickParseContext): QuickEntry[] {
  const text = normalize(input).trim();
  if (!text) return [];
  const now = ctx.now ?? new Date();
  const items = splitItems(text, ctx.contacts ?? [], now).map((t) => parseItem(t, ctx, now));

  // "yesterday swiggy 280 and uber 150": a date said once covers the whole sentence.
  const dates = new Set(items.map((i) => i.dateKey).filter((d): d is string => d !== null));
  const fallback = dates.size === 1 ? [...dates][0] : calendarDayKey(now);
  return items.map(({ entry, dateKey }) => ({ ...entry, dateKey: dateKey ?? fallback }));
}
