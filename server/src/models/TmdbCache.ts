import { Schema, model } from 'mongoose';

const tmdbCacheSchema = new Schema({
  key: { type: String, required: true, unique: true },
  payload: { type: Schema.Types.Mixed, required: true },
  // TTL index: MongoDB removes the document once this date passes.
  expiresAt: { type: Date, required: true, index: { expires: 0 } },
});

/** The MongoDB model for cached TMDB responses, removed by a TTL index when they expire. */
export const TmdbCache = model('TmdbCache', tmdbCacheSchema);
