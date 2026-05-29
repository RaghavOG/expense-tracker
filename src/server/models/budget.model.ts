import mongoose, { Schema, Document, Model, Types } from 'mongoose';

export interface IBudget extends Document {
  userId: Types.ObjectId;
  category: string;
  limitAmount: number;
  period: 'monthly';
}

const BudgetSchema = new Schema<IBudget>({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  category: { type: String, required: true },
  limitAmount: { type: Number, required: true },
  period: { type: String, enum: ['monthly'], default: 'monthly' },
});

BudgetSchema.index({ userId: 1, category: 1, period: 1 }, { unique: true });

export const Budget: Model<IBudget> =
  mongoose.models.Budget || mongoose.model<IBudget>('Budget', BudgetSchema);
