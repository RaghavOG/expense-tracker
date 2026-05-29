export type SettlementRecord = {
  id: string;
  fromPerson: string;
  toPerson: string;
  amount: number;
  note?: string;
  createdAt: Date;
};
