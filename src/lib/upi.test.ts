import { describe, expect, it } from 'vitest';
import { buildUpiPayUrl, isValidUpiId, isValidUpiQrDataUrl } from '@/lib/upi';

describe('upi', () => {
  it('validates UPI IDs', () => {
    expect(isValidUpiId('you@okaxis')).toBe(true);
    expect(isValidUpiId('bad')).toBe(false);
    expect(isValidUpiId('')).toBe(false);
  });

  it('builds pay URLs', () => {
    const url = buildUpiPayUrl({ pa: 'you@okaxis', am: 120.5, tn: 'Dinner' });
    expect(url).toContain('upi://pay?');
    expect(url).toContain('pa=you%40okaxis');
    expect(url).toContain('am=120.5');
    expect(url).toContain('cu=INR');
  });

  it('validates QR data URLs', () => {
    expect(isValidUpiQrDataUrl('data:image/png;base64,abc')).toBe(true);
    expect(isValidUpiQrDataUrl('https://example.com/qr.png')).toBe(false);
  });
});
