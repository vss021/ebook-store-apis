import { randomUUID } from 'node:crypto';
import mongoose from 'mongoose';
import { afterAll, beforeAll, beforeEach, inject } from 'vitest';

Object.assign(process.env, {
  NODE_ENV: 'test',
  MONGO_URL: inject('mongoUri'),
  JWT_SECRET: 'test-only-secret-that-is-long-enough-to-pass',
  CLIENT_ORIGINS: 'http://shop.test',
  COOKIE_SAMESITE: 'lax',
  AUTH_RATE_LIMIT: '1000',
  TRUST_PROXY: '0',
});

const { connectDatabase, disconnectDatabase } = await import('../src/config/db.js');

beforeAll(async () => {
  await connectDatabase(`test-${randomUUID()}`);
});

beforeEach(() => Promise.all(Object.values(mongoose.models).map((model) => model.deleteMany({}))));

afterAll(async () => {
  await mongoose.connection.dropDatabase();
  await disconnectDatabase();
});
