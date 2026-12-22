import mongoose, { Schema, Document, Model } from 'mongoose';

export interface IUser extends Document {
  email: string;
  passwordHash: string;
  displayName: string;
  /** Category ids omitted from overall spend totals (charts, dashboard, "all" budget). */
  excludeFromOverallSpend: string[];
  /** Target income per calendar month (₹). */
  monthlyIncomeTarget: number;
  /** Per-merchant quick-add customizations (category override, hide). */
  quickAddOverrides: Array<{
    merchantId: string;
    category?: string;
    hidden?: boolean;
  }>;
  passwordResetTokenHash?: string;
  passwordResetExpires?: Date;
  /** UPI VPA for payment requests (e.g. name@okaxis). */
  upiId?: string;
  /** Optional uploaded QR image as a data URL. */
  upiQrDataUrl?: string;
  createdAt: Date;
  updatedAt: Date;
}

const UserSchema = new Schema<IUser>(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    displayName: { type: String, required: true, trim: true },
    excludeFromOverallSpend: { type: [String], default: [] },
    monthlyIncomeTarget: { type: Number, default: 0, min: 0 },
    quickAddOverrides: {
      type: [
        {
          merchantId: { type: String, required: true },
          category: { type: String },
          hidden: { type: Boolean },
        },
      ],
      default: [],
    },
    passwordResetTokenHash: { type: String },
    passwordResetExpires: { type: Date },
    upiId: { type: String, trim: true },
    upiQrDataUrl: { type: String },
  },
  { timestamps: true },
);

UserSchema.index({ email: 1 }, { unique: true });

// Re-register when schema changes (Next.js dev caches the old model without new fields).
if (mongoose.models.User) {
  mongoose.deleteModel('User');
}

export const User: Model<IUser> = mongoose.model<IUser>('User', UserSchema);
