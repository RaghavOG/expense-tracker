import mongoose, { Schema, Document, Model, Types } from 'mongoose';

export interface IIncome extends Document {
  userId: Types.ObjectId;
  amount: number;
  source: string;
  note?: string;
  receivedAt: Date;
  createdAt: Date;
}

const IncomeSchema = new Schema<IIncome>({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  amount: { type: Number, required: true },
  source: { type: String, required: true },
  note: { type: String },
  receivedAt: { type: Date, required: true, default: () => new Date() },
  createdAt: { type: Date, default: () => new Date() },
});

IncomeSchema.index({ userId: 1, receivedAt: -1 });

export const Income: Model<IIncome> =
  mongoose.models.Income || mongoose.model<IIncome>('Income', IncomeSchema);
