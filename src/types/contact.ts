export type ContactRecord = {
  id: string;
  name: string;
  email?: string;
  inviteSentAt?: string;
};

export type PersonOption = {
  name: string;
  isSelf?: boolean;
};
