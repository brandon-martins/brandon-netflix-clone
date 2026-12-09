import { Schema, model } from 'mongoose';

const myListItemSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  tmdbId: { type: Number, required: true },
  mediaType: { type: String, enum: ['movie', 'tv'], required: true },
  // Denormalised so the My List page needs only one query.
  title: { type: String, required: true },
  posterPath: { type: String, default: null },
  backdropPath: { type: String, default: null },
  addedAt: { type: Date, default: Date.now },
  // Copied from a guest's account so their list disappears with them.
  expiresAt: { type: Date, default: null, index: { expires: 0 } },
});

myListItemSchema.index({ userId: 1, mediaType: 1, tmdbId: 1 }, { unique: true });

/** The Mongoose model for saved titles. */
export const MyListItem = model('MyListItem', myListItemSchema);
