import type { MediaType } from '../services/catalog/types.js';

/** A stored account, as the rest of the server sees it. */
export interface UserRecord {
  id: string;
  email: string;
  /** Null for guest accounts, which cannot sign in with a password. */
  passwordHash: string | null;
  displayName: string;
  isGuest: boolean;
  createdAt: Date;
  /** Set for guests only. The database removes the account after this date. */
  expiresAt: Date | null;
}

/** The fields needed to create an account. */
export type NewUser = Omit<UserRecord, 'id' | 'createdAt'>;

/** Where accounts are stored. */
export interface UserRepo {
  /** Throws HttpError 409 EMAIL_TAKEN if the email is already registered. */
  create(user: NewUser): Promise<UserRecord>;
  findByEmail(email: string): Promise<UserRecord | null>;
  findById(id: string): Promise<UserRecord | null>;
}

/** A title saved to a user's My List. */
export interface ListItem {
  tmdbId: number;
  mediaType: MediaType;
  title: string;
  posterPath: string | null;
  backdropPath: string | null;
  addedAt: Date;
}

/** The fields needed to save a title. */
export type NewListItem = Omit<ListItem, 'addedAt'>;

/** Where saved titles are stored. */
export interface MyListRepo {
  list(userId: string): Promise<ListItem[]>;
  /** Idempotent. `full` means the cap was reached and nothing was added. */
  add(
    userId: string,
    item: NewListItem,
    options: { expiresAt: Date | null; maxItems: number },
  ): Promise<{ status: 'created' | 'exists' | 'full'; item: ListItem | null }>;
  remove(userId: string, mediaType: MediaType, tmdbId: number): Promise<boolean>;
}
