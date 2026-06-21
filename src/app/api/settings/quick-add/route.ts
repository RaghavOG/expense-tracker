import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { getApiSession, unauthorizedResponse } from '@/lib/auth/api-session';
import { jsonError, jsonOk } from '@/lib/api-response';
import { EXPENSE_CATEGORIES } from '@/lib/categories';
import {
  getQuickAddDefaults,
  getQuickAddSettings,
  updateQuickAddSettings,
} from '@/server/services/quick-add.service';

const OverrideSchema = z.object({
  merchantId: z.string().min(1),
  category: z.enum(EXPENSE_CATEGORIES).optional(),
  hidden: z.boolean().optional(),
});

const UpdateSchema = z.object({
  overrides: z.array(OverrideSchema),
});

export async function GET() {
  try {
    const session = await getApiSession();
    if (!session) return unauthorizedResponse();

    const settings = await getQuickAddSettings(session.userId);
    return jsonOk({ ...settings, defaults: getQuickAddDefaults() });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to load quick-add settings';
    return jsonError(message, 500);
  }
}

export async function PATCH(request: Request) {
  try {
    const session = await getApiSession();
    if (!session) return unauthorizedResponse();

    const body: unknown = await request.json();
    const { overrides } = UpdateSchema.parse(body);
    const settings = await updateQuickAddSettings(session.userId, overrides);

    revalidatePath('/add');
    revalidatePath('/settings');
    return jsonOk({ ...settings, defaults: getQuickAddDefaults() });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return jsonError(err.errors.map((e) => e.message).join('; '), 400);
    }
    const message = err instanceof Error ? err.message : 'Failed to update quick-add settings';
    return jsonError(message, 500);
  }
}
