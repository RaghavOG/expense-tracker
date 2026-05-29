import { z } from 'zod';
import { jsonError, jsonOk } from '@/lib/api-response';
import { getApiSession, unauthorizedResponse } from '@/lib/auth/api-session';
import { CreateSettlementSchema } from '@/server/schemas/settlement.schema';
import {
  createSettlement,
  deleteSettlement,
  listSettlements,
} from '@/server/services/settlement.service';

export async function GET() {
  const session = await getApiSession();
  if (!session) return unauthorizedResponse();

  try {
    const settlements = await listSettlements(session.userId);
    return jsonOk({ settlements });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to load settlements';
    return jsonError(message, 500);
  }
}

export async function POST(request: Request) {
  const session = await getApiSession();
  if (!session) return unauthorizedResponse();

  try {
    const body: unknown = await request.json();
    const input = CreateSettlementSchema.parse(body);
    const settlement = await createSettlement(session.userId, input);
    return jsonOk({ settlement }, 201);
  } catch (err) {
    if (err instanceof z.ZodError) {
      return jsonError(err.errors.map((e) => e.message).join('; '), 400);
    }
    const message = err instanceof Error ? err.message : 'Failed to record settlement';
    return jsonError(message, 500);
  }
}

export async function DELETE(request: Request) {
  const session = await getApiSession();
  if (!session) return unauthorizedResponse();

  const { searchParams } = new URL(request.url);
  const id = searchParams.get('id');
  if (!id) {
    return jsonError('Missing id', 400);
  }

  try {
    const removed = await deleteSettlement(session.userId, id);
    if (!removed) {
      return jsonError('Settlement not found', 404);
    }
    return jsonOk({ deleted: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Delete failed';
    return jsonError(message, 500);
  }
}
