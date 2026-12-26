import { Router } from 'express';
import { z } from 'zod';
import { objectId } from '../../lib/validation.js';
import { authenticateToken, requireAdmin } from '../../middleware/authenticateToken.js';
import { requireBookId, validate } from '../../middleware/validate.js';
import { bookBody, bookListQuery } from './book.schemas.js';
import { addBook, deleteBook, getBook, listBooks, listLanguages, recentBooks, updateBook } from './book.service.js';

const router = Router();
const admin = [authenticateToken, requireAdmin];

router.get('/get-allbooks', validate({ query: bookListQuery }), async (req, res) => {
  const { books, pagination } = await listBooks(req.valid.query);
  res.json({ message: 'OK', data: books, pagination });
});

router.get('/get-newbooks', async (_req, res) => {
  res.json({ message: 'OK', data: await recentBooks() });
});

router.get('/get-languages', async (_req, res) => {
  res.json({ message: 'OK', data: await listLanguages() });
});

router.get('/get-book/:bookid', validate({ params: z.object({ bookid: objectId }) }), async (req, res) => {
  res.json({ message: 'OK', data: await getBook(req.valid.params.bookid) });
});

router.post('/add-book', admin, validate({ body: bookBody }), async (req, res) => {
  const book = await addBook(req.valid.body);
  res.status(201).json({ message: `“${book.title}” is on the shelf.`, data: book });
});

router.put('/update', admin, requireBookId, validate({ body: bookBody }), async (req, res) => {
  const book = await updateBook(req.valid.bookId, req.valid.body);
  res.json({ message: `“${book.title}” is updated.`, data: book });
});

router.delete(['/delete/:bookid', '/delete'], admin, requireBookId, async (req, res) => {
  await deleteBook(req.valid.bookId);
  res.json({ message: 'Book deleted.', data: null });
});

export const bookRoutes = router;
