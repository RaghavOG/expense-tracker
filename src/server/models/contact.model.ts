import mongoose, { Schema, Document, Model, Types } from 'mongoose';

export interface IContact extends Document {
  userId: Types.ObjectId;
  name: string;
  email?: string;
  inviteSentAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const ContactSchema = new Schema<IContact>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    name: { type: String, required: true, trim: true },
    email: { type: String, trim: true, lowercase: true },
    inviteSentAt: { type: Date },
  },
  { timestamps: true },
);

ContactSchema.index({ userId: 1, name: 1 }, { unique: true });

// Re-register when schema changes (Next.js dev caches the old model).
if (mongoose.models.Contact) {
  mongoose.deleteModel('Contact');
}

export const Contact: Model<IContact> =
  mongoose.models.Contact || mongoose.model<IContact>('Contact', ContactSchema);
