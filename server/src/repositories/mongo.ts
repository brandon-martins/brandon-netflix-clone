import { Types } from 'mongoose';
import { HttpError } from '../middleware/errorHandler.js';
import { MyListItem } from '../models/MyListItem.js';
import { User } from '../models/User.js';
import type { ListItem, MyListRepo, UserRecord, UserRepo } from './types.js';

function toUser(doc: {
  _id: Types.ObjectId;
  email: string;
  passwordHash?: string | null;
  displayName: string;
  isGuest?: boolean | null;
  createdAt?: Date | null;
  expiresAt?: Date | null;
}): UserRecord {
  return {
    id: String(doc._id),
    email: doc.email,
    passwordHash: doc.passwordHash ?? null,
    displayName: doc.displayName,
    isGuest: Boolean(doc.isGuest),
    createdAt: doc.createdAt ?? new Date(0),
    expiresAt: doc.expiresAt ?? null,
  };
}

/** A MongoDB-backed user store. */
export function createMongoUserRepo(): UserRepo {
  return {
    async create(data) {
      try {
        return toUser(await User.create(data));
      } catch (err) {
        if ((err as { code?: number }).code === 11000) {
          throw new HttpError(409, 'EMAIL_TAKEN', 'An account with this email already exists');
        }
        throw err;
      }
    },
    async findByEmail(email) {
      const doc = await User.findOne({ email }).lean();
      return doc ? toUser(doc) : null;
    },
    async findById(id) {
      if (!Types.ObjectId.isValid(id)) return null;
      const doc = await User.findById(id).lean();
      return doc ? toUser(doc) : null;
    },
  };
}

type ItemDoc = {
  tmdbId: number;
  mediaType: 'movie' | 'tv';
  title: string;
  posterPath?: string | null;
  backdropPath?: string | null;
  addedAt?: Date | null;
};

const toItem = (d: ItemDoc): ListItem => ({
  tmdbId: d.tmdbId,
  mediaType: d.mediaType,
  title: d.title,
  posterPath: d.posterPath ?? null,
  backdropPath: d.backdropPath ?? null,
  addedAt: d.addedAt ?? new Date(0),
});

/** A MongoDB-backed My List store. */
export function createMongoMyListRepo(): MyListRepo {
  return {
    async list(userId) {
      const docs = await MyListItem.find({ userId }).sort({ addedAt: -1 }).lean();
      return docs.map(toItem);
    },
    async add(userId, item, { expiresAt, maxItems }) {
      const key = { userId, mediaType: item.mediaType, tmdbId: item.tmdbId };
      const existing = await MyListItem.findOne(key).lean();
      if (existing) return { status: 'exists', item: toItem(existing) };
      if ((await MyListItem.countDocuments({ userId })) >= maxItems) {
        return { status: 'full', item: null };
      }
      // Upsert so two simultaneous requests cannot create a duplicate.
      const result = await MyListItem.updateOne(
        key,
        { $setOnInsert: { ...item, expiresAt, addedAt: new Date() } },
        { upsert: true },
      );
      const doc = await MyListItem.findOne(key).lean();
      return {
        status: result.upsertedCount === 1 ? 'created' : 'exists',
        item: doc ? toItem(doc) : null,
      };
    },
    async remove(userId, mediaType, tmdbId) {
      const result = await MyListItem.deleteOne({ userId, mediaType, tmdbId });
      return result.deletedCount === 1;
    },
  };
}
