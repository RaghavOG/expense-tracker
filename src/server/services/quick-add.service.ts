import {
  DEFAULT_QUICK_MERCHANT_DEFINITIONS,
  mergeQuickMerchants,
  sanitizeQuickAddOverrides,
} from '@/lib/quick-merchants';
import { connectDB } from '@/server/db';
import { User } from '@/server/models/user.model';
import type { QuickAddOverride, QuickAddSettings } from '@/types/quick-add';

export async function getQuickAddSettings(userId: string): Promise<QuickAddSettings> {
  await connectDB();
  const doc = await User.findById(userId).select('quickAddOverrides').lean().exec();
  const overrides = sanitizeQuickAddOverrides(
    (doc?.quickAddOverrides ?? []) as QuickAddOverride[],
  );
  return { overrides };
}

export async function updateQuickAddSettings(
  userId: string,
  overrides: QuickAddOverride[],
): Promise<QuickAddSettings> {
  await connectDB();
  const sanitized = sanitizeQuickAddOverrides(overrides);

  const doc = await User.findByIdAndUpdate(
    userId,
    { $set: { quickAddOverrides: sanitized } },
    { new: true, runValidators: true },
  ).exec();

  if (!doc) {
    throw new Error('User not found');
  }

  return { overrides: sanitized };
}

export function getQuickAddMerchantsForUser(overrides: QuickAddOverride[]) {
  return mergeQuickMerchants(overrides);
}

export function getQuickAddDefaults() {
  return DEFAULT_QUICK_MERCHANT_DEFINITIONS.map((def) => ({
    id: def.id,
    name: def.name,
    defaultCategory: def.category,
    tag: def.tag,
  }));
}
