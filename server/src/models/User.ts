import { Schema, model } from 'mongoose';

const userSchema = new Schema({
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, default: null },
  displayName: { type: String, required: true },
  isGuest: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now },
  // TTL index: guest accounts are deleted automatically once this date passes.
  expiresAt: { type: Date, default: null, index: { expires: 0 } },
});

/** The Mongoose model for registered and guest accounts. */
export const User = model('User', userSchema);
