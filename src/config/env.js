import 'dotenv/config';
import { z } from 'zod';

const list = z
  .string()
  .transform((value) => value.split(',').map((item) => item.trim().replace(/\/$/, '')).filter(Boolean));

const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(0).max(65535).default(5000),
  MONGO_URL: z.string().regex(/^mongodb(\+srv)?:\/\//, 'must be a mongodb:// or mongodb+srv:// URI'),
  MONGO_DB_NAME: z.string().min(1).default('BOOK_STORE'),
  JWT_SECRET: z.string().min(32, 'must be at least 32 characters'),
  SESSION_DAYS: z.coerce.number().int().min(1).max(30).default(7),
  CLIENT_ORIGINS: list.default(['http://localhost:5173', 'http://localhost:4173']),
  COOKIE_SAMESITE: z.enum(['lax', 'strict', 'none']).default('lax'),
  TRUST_PROXY: z.coerce.number().int().min(0).max(10).default(0),
  AUTH_RATE_LIMIT: z.coerce.number().int().min(1).default(20),
});

const parsed = schema.safeParse(process.env);

if (!parsed.success) {
  // Names and reasons only: never echo a value that may be a secret.
  const problems = parsed.error.issues.map((issue) => `  ${issue.path.join('.')}: ${issue.message}`);
  console.error(`Invalid environment. Fix these variables (see .env.example):\n${problems.join('\n')}`);
  process.exit(1);
}

export const env = Object.freeze({
  ...parsed.data,
  isProduction: parsed.data.NODE_ENV === 'production',
});
