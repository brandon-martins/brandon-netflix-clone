import mongoose from 'mongoose';

let connection: Promise<typeof mongoose> | undefined;

/** Connect once and reuse the connection (important for serverless hosts). */
export function connectDb(uri: string) {
  connection ??= mongoose.connect(uri, { serverSelectionTimeoutMS: 8000 });
  return connection;
}
