/** Max length for stored QR data URLs (~200KB payload). */
export const MAX_UPI_QR_DATA_URL_LENGTH = 280_000;

export function isValidUpiId(upiId: string): boolean {
  const trimmed = upiId.trim();
  if (!trimmed || trimmed.length > 120) return false;
  // Basic VPA: local@handle (e.g. name@okaxis)
  return /^[a-zA-Z0-9._-]{2,}@[a-zA-Z0-9]{2,}$/.test(trimmed);
}

export function isValidUpiQrDataUrl(value: string): boolean {
  if (!value.startsWith('data:image/')) return false;
  if (value.length > MAX_UPI_QR_DATA_URL_LENGTH) return false;
  return /^data:image\/(png|jpeg|jpg|webp|gif);base64,[a-z0-9+/]+={0,2}$/i.test(value);
}

export function buildUpiPayUrl(input: {
  pa: string;
  am: number;
  tn?: string;
}): string {
  const params = new URLSearchParams({
    pa: input.pa.trim(),
    am: String(Math.round(input.am * 100) / 100),
    cu: 'INR',
  });
  if (input.tn?.trim()) {
    params.set('tn', input.tn.trim().slice(0, 80));
  }
  return `upi://pay?${params.toString()}`;
}
