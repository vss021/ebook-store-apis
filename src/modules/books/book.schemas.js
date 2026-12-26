import { z } from 'zod';
import { pageQuery } from '../../lib/validation.js';

const text = (label, max) =>
  z.string({ error: `${label} is required` }).trim().min(1, `${label} is required`).max(max, `Use at most ${max} characters`);

/** A full http(s) URL, or a path on the store's own site such as /covers/walden.svg. */
const imageUrl = text('Cover image', 2048).refine((value) => {
  if (/^\/[^/\\]/.test(value)) return true;
  try {
    return ['http:', 'https:'].includes(new URL(value).protocol);
  } catch {
    return false;
  }
}, 'Enter a link that starts with http:// or https://');

// Number('') is 0, so a blank price has to be caught before it is converted.
const numeric = z.unknown().transform((value) => (typeof value === 'string' && value.trim() ? Number(value) : value));

export const bookBody = z.object({
  url: imageUrl,
  title: text('Title', 200),
  author: text('Author', 120),
  price: numeric.pipe(
    z
      .number('Enter a price')
      .min(0, 'Price cannot be negative')
      .max(100_000, 'Price is too high')
      .refine((value) => Math.abs(value * 100 - Math.round(value * 100)) < 1e-6, 'Use at most 2 decimals'),
  ),
  description: text('Description', 5000),
  language: text('Language', 40),
});

const priceFilter = z.preprocess(
  (value) => (value === '' ? undefined : value),
  numeric.pipe(z.number('Enter a price').min(0).max(1_000_000)).optional(),
);

export const bookListQuery = z
  .object({
    ...pageQuery(12, 48),
    q: z.string().trim().max(100).default(''),
    language: z.string().trim().max(40).default(''),
    minPrice: priceFilter,
    maxPrice: priceFilter,
    sort: z.enum(['newest', 'price-asc', 'price-desc', 'title']).default('newest'),
  })
  .refine((query) => !(query.minPrice > query.maxPrice), {
    path: ['maxPrice'],
    message: 'The highest price must be at least the lowest price',
  });
