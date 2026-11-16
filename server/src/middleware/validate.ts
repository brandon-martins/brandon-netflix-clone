import type { z } from 'zod';
import { HttpError } from './errorHandler.js';

/** Parse input with a Zod schema, turning failures into a consistent 400 response. */
export function parseInput<S extends z.ZodType>(schema: S, input: unknown): z.output<S> {
  const result = schema.safeParse(input);
  if (!result.success) {
    const first = result.error.issues[0];
    const where = first?.path.join('.') || 'input';
    throw new HttpError(
      400,
      'VALIDATION_ERROR',
      `Invalid ${where}: ${first?.message ?? 'bad value'}`,
    );
  }
  return result.data;
}
