import mongoose from 'mongoose';

/** One browser on one day. Holds no name, address or account. */
const visitSchema = new mongoose.Schema({
  day: { type: String, required: true },
  visitor: { type: String, required: true },
  views: { type: Number, default: 0 },
  last: { type: Date, required: true },
  source: { type: String, default: 'direct' },
  // The first day this browser was ever seen
  firstDay: { type: Boolean, default: false }
});

visitSchema.index({ day: 1, visitor: 1 }, { unique: true });
visitSchema.index({ visitor: 1 });
visitSchema.index({ last: 1 });

/** How often one page was opened on one day. */
const pageViewSchema = new mongoose.Schema({
  day: { type: String, required: true },
  path: { type: String, required: true },
  views: { type: Number, default: 0 }
});

pageViewSchema.index({ day: 1, path: 1 }, { unique: true });

export const Visit = mongoose.model('Visit', visitSchema);
export const PageView = mongoose.model('PageView', pageViewSchema);
