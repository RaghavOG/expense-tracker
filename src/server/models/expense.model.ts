import mongoose, { Schema, Document, Model, Types } from 'mongoose';

export interface ISplit {
  person: string;
  amount: number;
}

export interface IExpense extends Document {
  userId: Types.ObjectId;
  totalAmount: number;
  category: string;
  paidBy: string;
  splits: ISplit[];
  note?: string;
  expenseDate: Date;
  createdAt: Date;
  updatedAt: Date;
}

const SplitSchema = new Schema<ISplit>(
  {
    person: { type: String, required: true },
    amount: { type: Number, required: true },
  },
  { _id: false },
);

const ExpenseSchema = new Schema<IExpense>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    totalAmount: { type: Number, required: true },
    category: { type: String, required: true },
    paidBy: { type: String, required: true },
    splits: { type: [SplitSchema], required: true },
    note: { type: String },
    expenseDate: { type: Date, required: true },
  },
  { timestamps: true },
);

ExpenseSchema.index({ userId: 1, createdAt: -1 });
ExpenseSchema.index({ userId: 1, expenseDate: -1 });
ExpenseSchema.index({ userId: 1, paidBy: 1, totalAmount: 1, createdAt: 1 });

if (mongoose.models.Expense) {
  mongoose.deleteModel('Expense');
}

export const Expense: Model<IExpense> = mongoose.model<IExpense>('Expense', ExpenseSchema);
