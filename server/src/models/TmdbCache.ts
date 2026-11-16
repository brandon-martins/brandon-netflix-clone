import { Schema, model } from 'mongoose';

const tmdbCacheSchema = new Schema({
  key: { type: String, required: true, unique: true },
  payload: { type: Schema.Types.Mixed, required: true },
  // TTL index: MongoDB removes the document once this date passes.
  expiresAt: { type: Date, required: true, index: { expires: 0 } },
});

export const TmdbCache = model('TmdbCache', tmdbCacheSchema);
