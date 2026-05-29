import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { jsonError, jsonOk } from '@/lib/api-response';
import { getApiSession, unauthorizedResponse } from '@/lib/auth/api-session';
import { UpdateCategorySpendSchema } from '@/server/schemas/category-spend.schema';
import {
  getCategorySpendSettings,
  updateCategorySpendSettings,
} from '@/server/services/user.service';

export async function GET() {
  const session = await getApiSession();
  if (!session) {
    return unauthorizedResponse();
  }

  try {
    const settings = await getCategorySpendSettings(session.userId);
    return jsonOk({ settings });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to load settings';
    return jsonError(message, 500);
  }
}

export async function PATCH(request: Request) {
  const session = await getApiSession();
  if (!session) {
    return unauthorizedResponse();
  }

  try {
    const body: unknown = await request.json();
    const { settings } = UpdateCategorySpendSchema.parse(body);
    const updated = await updateCategorySpendSettings(session.userId, settings);
    revalidatePath('/');
    revalidatePath('/charts');
    revalidatePath('/settings');
    return jsonOk({ settings: updated });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return jsonError(err.errors.map((e) => e.message).join('; '), 400);
    }
    const message = err instanceof Error ? err.message : 'Update failed';
    return jsonError(message, 500);
  }
}
