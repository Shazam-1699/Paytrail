import mongoose from 'mongoose';

const clientSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, trim: true, lowercase: true },
    company: { type: String, trim: true, default: '' },
  },
  { timestamps: true },
);

// Every list query is scoped to the owner and sorted newest-first.
clientSchema.index({ userId: 1, createdAt: -1 });

export const Client = mongoose.model('Client', clientSchema);
