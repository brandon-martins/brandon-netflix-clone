import { z } from 'zod';

/** `KEY=` in a .env file arrives as an empty string; treat that as "not set". */
const optionalString = (schema: z.ZodString) =>
  z.preprocess((v) => (v === '' ? undefined : v), schema.optional());

const envSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    PORT: z.coerce.number().int().positive().default(4000),
    CLIENT_ORIGIN: z.string().min(1),
    /** When true, the API serves built-in sample data and needs no TMDB key or database. */
    USE_MOCK_DATA: z
      .enum(['true', 'false'])
      .default('false')
      .transform((v) => v === 'true'),
    MONGODB_URI: optionalString(z.string().min(1)),
    TMDB_READ_ACCESS_TOKEN: optionalString(z.string().min(1)),
    JWT_SECRET: optionalString(z.string().min(16, 'JWT_SECRET must be at least 16 characters')),
  })
  .superRefine((env, ctx) => {
    if (env.USE_MOCK_DATA) return;
    for (const key of ['MONGODB_URI', 'TMDB_READ_ACCESS_TOKEN', 'JWT_SECRET'] as const) {
      if (!env[key]) {
        ctx.addIssue({
          code: 'custom',
          path: [key],
          message: `${key} is required unless USE_MOCK_DATA=true`,
        });
      }
    }
  });

/** The validated environment settings. */
export type Env = z.infer<typeof envSchema>;

/** Parse and validate environment variables. Throws a readable error if anything is missing. */
export function loadEnv(source: NodeJS.ProcessEnv = process.env): Env {
  const result = envSchema.safeParse(source);
  if (!result.success) {
    const details = result.error.issues
      .map((i) => `  - ${i.path.join('.')}: ${i.message}`)
      .join('\n');
    throw new Error(`Invalid environment configuration:\n${details}`);
  }
  return result.data;
}
