'use client';

import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/components/ui/toast';
import { MAX_UPI_QR_DATA_URL_LENGTH } from '@/lib/upi';

type ApiResponse<T> = { success: true; data: T } | { success: false; error: string };

type Props = {
  initialUpiId?: string;
  initialQrDataUrl?: string;
};

export function PaymentSettings({ initialUpiId = '', initialQrDataUrl = '' }: Props) {
  const { show } = useToast();
  const [upiId, setUpiId] = useState(initialUpiId);
  const [qrDataUrl, setQrDataUrl] = useState(initialQrDataUrl);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setUpiId(initialUpiId);
    setQrDataUrl(initialQrDataUrl);
  }, [initialUpiId, initialQrDataUrl]);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch('/api/auth/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          upiId: upiId.trim() || null,
          upiQrDataUrl: qrDataUrl || null,
        }),
      });
      const json = (await res.json()) as ApiResponse<{
        user: { upiId?: string; upiQrDataUrl?: string };
      }>;
      if (!json.success) throw new Error(json.error);
      setUpiId(json.data.user.upiId ?? '');
      setQrDataUrl(json.data.user.upiQrDataUrl ?? '');
      show('Payment details saved', 'success');
    } catch (err) {
      show(err instanceof Error ? err.message : 'Save failed', 'error');
    } finally {
      setSaving(false);
    }
  }

  function handleQrFile(file: File | null) {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      show('Choose an image file (PNG or JPEG)', 'error');
      return;
    }
    if (file.size > 150_000) {
      show('QR image must be under ~150KB', 'error');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      if (result.length > MAX_UPI_QR_DATA_URL_LENGTH) {
        show('QR image is too large after encoding', 'error');
        return;
      }
      setQrDataUrl(result);
    };
    reader.onerror = () => show('Could not read image', 'error');
    reader.readAsDataURL(file);
  }

  return (
    <form onSubmit={handleSave} className="space-y-4">
      <p className="text-sm text-muted-foreground">
        Used when you email someone about an expense — they get a UPI pay link and optional QR.
      </p>
      <div className="grid gap-2">
        <Label htmlFor="upiId">UPI ID</Label>
        <Input
          id="upiId"
          placeholder="you@okaxis"
          value={upiId}
          onChange={(e) => setUpiId(e.target.value)}
          autoComplete="off"
        />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="upiQr">QR code image (optional)</Label>
        <Input
          id="upiQr"
          type="file"
          accept="image/png,image/jpeg,image/webp,image/gif"
          onChange={(e) => handleQrFile(e.target.files?.[0] ?? null)}
        />
        {qrDataUrl && (
          <div className="flex items-start gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={qrDataUrl}
              alt="Your UPI QR"
              className="h-28 w-28 rounded-lg border border-border object-contain bg-white"
            />
            <Button type="button" variant="ghost" size="sm" onClick={() => setQrDataUrl('')}>
              Clear QR
            </Button>
          </div>
        )}
      </div>
      <Button type="submit" className="w-full" disabled={saving}>
        {saving ? 'Saving…' : 'Save payment details'}
      </Button>
    </form>
  );
}
