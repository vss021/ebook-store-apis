import { z } from 'zod';

export const objectId = z.string().regex(/^[a-f\d]{24}$/i, 'Not a valid id');

export const pageQuery = (defaultLimit, maxLimit) => ({
  page: z.coerce.number().int().min(1).max(10_000).default(1),
  limit: z.coerce.number().int().min(1).max(maxLimit).default(defaultLimit),
});

export const paginationOf = (page, limit, total) => ({
  page,
  limit,
  total,
  pages: Math.max(1, Math.ceil(total / limit)),
});

export const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
