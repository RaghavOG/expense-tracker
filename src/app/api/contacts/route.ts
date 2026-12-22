import { z } from 'zod';
import { jsonError, jsonOk } from '@/lib/api-response';
import { getApiSession, unauthorizedResponse } from '@/lib/auth/api-session';
import {
  CreateContactSchema,
  UpdateContactSchema,
} from '@/server/schemas/contact.schema';
import {
  createContact,
  deleteContact,
  listContacts,
  updateContact,
} from '@/server/services/contact.service';

export async function GET() {
  const session = await getApiSession();
  if (!session) {
    return unauthorizedResponse();
  }

  try {
    const contacts = await listContacts(session.userId);
    return jsonOk({ contacts, selfName: session.displayName });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to load contacts';
    return jsonError(message, 500);
  }
}

export async function POST(request: Request) {
  const session = await getApiSession();
  if (!session) {
    return unauthorizedResponse();
  }

  try {
    const body: unknown = await request.json();
    const { name, email } = CreateContactSchema.parse(body);
    const contact = await createContact(session.userId, name, email);
    return jsonOk({ contact }, 201);
  } catch (err) {
    if (err instanceof z.ZodError) {
      return jsonError(err.errors.map((e) => e.message).join('; '), 400);
    }
    const message = err instanceof Error ? err.message : 'Failed to add contact';
    const status = message.includes('already') ? 409 : 500;
    return jsonError(message, status);
  }
}

export async function PATCH(request: Request) {
  const session = await getApiSession();
  if (!session) {
    return unauthorizedResponse();
  }

  try {
    const body: unknown = await request.json();
    const { id, email } = UpdateContactSchema.parse(body);
    const contact = await updateContact(session.userId, id, { email });
    return jsonOk({ contact });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return jsonError(err.errors.map((e) => e.message).join('; '), 400);
    }
    const message = err instanceof Error ? err.message : 'Failed to update contact';
    const status = message.includes('not found') ? 404 : 500;
    return jsonError(message, status);
  }
}

export async function DELETE(request: Request) {
  const session = await getApiSession();
  if (!session) {
    return unauthorizedResponse();
  }

  const { searchParams } = new URL(request.url);
  const id = searchParams.get('id');
  if (!id) {
    return jsonError('Missing id', 400);
  }

  try {
    const removed = await deleteContact(session.userId, id);
    if (!removed) {
      return jsonError('Contact not found', 404);
    }
    return jsonOk({ deleted: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to delete contact';
    return jsonError(message, 500);
  }
}
