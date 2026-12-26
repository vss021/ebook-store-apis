/** Adds the sample books that are not in the store yet: npm run seed:books */
import { connectDatabase, disconnectDatabase } from '../src/config/db.js';
import { Book } from '../src/modules/books/book.model.js';
import { stopInProduction } from './guard.js';
import { sampleBooks } from './sample-books.js';

stopInProduction(process.argv);

try {
  await connectDatabase();
  let added = 0;
  for (const book of sampleBooks) {
    if (await Book.exists({ title: book.title, author: book.author })) continue;
    await Book.create(book);
    added += 1;
  }
  console.log(`${added} sample books added, ${sampleBooks.length - added} were already there.`);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  await disconnectDatabase();
}
