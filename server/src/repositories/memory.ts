import { randomUUID } from 'node:crypto';
import { HttpError } from '../middleware/errorHandler.js';
import type { ListItem, MyListRepo, UserRecord, UserRepo } from './types.js';

/** An in-memory user store for mock mode and tests. */
export function createMemoryUserRepo(): UserRepo {
  const users = new Map<string, UserRecord>();
  return {
    async create(data) {
      for (const u of users.values()) {
        if (u.email === data.email) {
          throw new HttpError(409, 'EMAIL_TAKEN', 'An account with this email already exists');
        }
      }
      const user: UserRecord = { ...data, id: randomUUID(), createdAt: new Date() };
      users.set(user.id, user);
      return user;
    },
    async findByEmail(email) {
      return [...users.values()].find((u) => u.email === email) ?? null;
    },
    async findById(id) {
      return users.get(id) ?? null;
    },
  };
}

/** An in-memory My List store for mock mode and tests. */
export function createMemoryMyListRepo(): MyListRepo {
  const lists = new Map<string, ListItem[]>();
  return {
    async list(userId) {
      return [...(lists.get(userId) ?? [])].sort(
        (a, b) => b.addedAt.getTime() - a.addedAt.getTime(),
      );
    },
    async add(userId, item, { maxItems }) {
      const items = lists.get(userId) ?? [];
      const existing = items.find(
        (i) => i.mediaType === item.mediaType && i.tmdbId === item.tmdbId,
      );
      if (existing) return { status: 'exists', item: existing };
      if (items.length >= maxItems) return { status: 'full', item: null };
      const created: ListItem = { ...item, addedAt: new Date() };
      lists.set(userId, [...items, created]);
      return { status: 'created', item: created };
    },
    async remove(userId, mediaType, tmdbId) {
      const items = lists.get(userId) ?? [];
      const next = items.filter((i) => !(i.mediaType === mediaType && i.tmdbId === tmdbId));
      lists.set(userId, next);
      return next.length !== items.length;
    },
  };
}
