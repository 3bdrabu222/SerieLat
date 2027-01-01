import mongoose from 'mongoose';

/** One followed show of one user. Removed shows stay as a marker, so their other devices drop them too. */
const showProgressSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  showId: { type: Number, required: true },
  // The browser's clock. Only ever compared for equality.
  version: { type: Number, required: true },
  removed: { type: Boolean, default: false },
  show: { type: mongoose.Schema.Types.Mixed }
});

showProgressSchema.index({ user: 1, showId: 1 }, { unique: true });

export const ShowProgress = mongoose.model('ShowProgress', showProgressSchema);
