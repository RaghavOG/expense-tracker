import { describe, expect, it } from 'vitest';
import { parseBulkLines, normalizeBulkAiPayload } from '@/lib/bulk-parse-normalize';

const SAMPLE = `119 rs - Brush , Ice cream and chocolate - ZEPTO on 21june

june 17 - subway - 300 rs 
june 12 subway - 300 rs 

june 13 - Long term spend - apple earbuds - 1700 
june 13 - swiggy - chocolate chips ice cream - 120 rs 

june 20 - 200 zomato - pizza
june 13 - 480 zomato - pizza 
june 20 - toing - rolls - 130 rs
june 10 - toing pizza - 250 rs`;

describe('parseBulkLines', () => {
  it('parses multi-line expense list with dates and amounts', () => {
    const result = parseBulkLines(SAMPLE, 'Raghav');
    expect(result).toHaveLength(9);

    expect(result[0].totalAmount).toBe(119);
    expect(result[0].category).toBe('online_food');
    expect(result[0].expenseDate?.getDate()).toBe(21);
    expect(result[0].expenseDate?.getMonth()).toBe(5);

    const earbuds = result.find((e) => e.totalAmount === 1700);
    expect(earbuds?.category).toBe('long_term_spend');

    const swiggy = result.find((e) => e.note?.toLowerCase().includes('swiggy'));
    expect(swiggy?.totalAmount).toBe(120);
    expect(swiggy?.category).toBe('online_food');
  });
});

describe('normalizeBulkAiPayload', () => {
  it('coerces string splits to objects', () => {
    const normalized = normalizeBulkAiPayload(
      {
        expenses: [
          {
            totalAmount: '300',
            category: 'online_food',
            paidBy: 'Raghav',
            splits: ['Raghav'],
            note: 'Subway',
            expenseDate: '2026-06-17',
          },
        ],
      },
      'Raghav',
    );

    expect(normalized).not.toBeNull();
    expect(normalized?.expenses[0]).toMatchObject({
      totalAmount: 300,
      splits: [{ person: 'Raghav', amount: null }],
    });
  });
});
