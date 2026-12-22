import type { SessionUser } from '@/types/session';

export type ApiUser = {
  id: string;
  email: string;
  displayName: string;
  upiId?: string;
  upiQrDataUrl?: string;
};

export function toSessionUser(user: ApiUser): SessionUser {
  return {
    userId: user.id,
    email: user.email,
    displayName: user.displayName,
  };
}
