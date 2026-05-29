import mongoose, { Schema, Document, Model, Types } from 'mongoose';

export interface ISettlement extends Document {
  userId: Types.ObjectId;
  fromPerson: string;
  toPerson: string;
  amount: number;
  note?: string;
  createdAt: Date;
}

const SettlementSchema = new Schema<ISettlement>({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  fromPerson: { type: String, required: true, trim: true },
  toPerson: { type: String, required: true, trim: true },
  amount: { type: Number, required: true },
  note: { type: String },
  createdAt: { type: Date, default: () => new Date() },
});

SettlementSchema.index({ userId: 1, createdAt: -1 });

export const Settlement: Model<ISettlement> =
  mongoose.models.Settlement || mongoose.model<ISettlement>('Settlement', SettlementSchema);
