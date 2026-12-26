import { Router } from 'express';
import { authenticateToken } from '../../middleware/authenticateToken.js';
import { requireBookId } from '../../middleware/validate.js';
import { savedBooks } from '../books/savedBooks.js';

const cart = savedBooks('cart', { max: 50, fullMessage: 'Your cart holds 50 books. Place this order first.' });
const router = Router();
router.use(authenticateToken);

router.get('/cart-data', async (req, res) => {
  const books = await cart.list(req.user._id);
  res.json({ message: 'OK', data: books.reverse() });
});

router.put('/add', requireBookId, async (req, res) => {
  const added = await cart.add(req.user._id, req.valid.bookId);
  res.json({ message: added ? 'Added to your cart.' : 'This book is already in your cart.', data: { added } });
});

router.put('/remove/:bookid', requireBookId, async (req, res) => {
  await cart.remove(req.user._id, req.valid.bookId);
  res.json({ message: 'Removed from your cart.', data: null });
});

export const cartRoutes = router;
