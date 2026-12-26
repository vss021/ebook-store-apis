import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { productionRefusal } from '../scripts/guard.js';
import { sampleBooks } from '../scripts/sample-books.js';
import { bookBody } from '../src/modules/books/book.schemas.js';

describe('scripts', () => {
  it('refuse to run in production without the flag', () => {
    expect(productionRefusal([], true)).toMatch(/--allow-production/);
    expect(productionRefusal(['--allow-production'], true)).toBeNull();
    expect(productionRefusal([], false)).toBeNull();
  });

  const covers = new URL('../../client/public', import.meta.url);

  it('seed only valid books, whose covers exist when the client is next door', () => {
    for (const book of sampleBooks) {
      expect(bookBody.safeParse(book).success, book.title).toBe(true);
      expect(!existsSync(covers) || existsSync(`${fileURLToPath(covers)}${book.url}`), book.url).toBe(true);
    }
  });
});
