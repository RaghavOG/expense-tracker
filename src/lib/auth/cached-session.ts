import { cache } from 'react';
import { getSessionUser } from '@/lib/auth/server-session';

/** Deduped session read per request (home + API share one lookup). */
export const getCachedSession = cache(getSessionUser);
