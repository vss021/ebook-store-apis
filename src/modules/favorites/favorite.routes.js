import { Router } from 'express';
import { authenticateToken } from '../../middleware/authenticateToken.js';
import { requireBookId } from '../../middleware/validate.js';
import { savedBooks } from '../books/savedBooks.js';

const favorites = savedBooks('favoriteItems', { max: 500, fullMessage: 'You can keep up to 500 favourites.' });
const router = Router();
router.use(authenticateToken);

router.get('/get', async (req, res) => {
  res.json({ message: 'OK', data: await favorites.list(req.user._id) });
});

router.put('/add', requireBookId, async (req, res) => {
  const added = await favorites.add(req.user._id, req.valid.bookId);
  res.json({ message: added ? 'Saved to favourites.' : 'Already in your favourites.', data: { added } });
});

router.put('/remove', requireBookId, async (req, res) => {
  await favorites.remove(req.user._id, req.valid.bookId);
  res.json({ message: 'Removed from favourites.', data: null });
});

export const favoriteRoutes = router;
