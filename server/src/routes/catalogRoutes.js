import { Router } from 'express';
import {
  createBook,
  createPublisher,
  getBook,
  listAuthors,
  listBooks,
  listPublishers,
  updateBook,
  updateBookStock,
} from '../controllers/catalogController.js';
import { requireAdmin, requireAuth } from '../middleware/auth.js';

const router = Router();

router.get('/publishers', requireAuth, listPublishers);
router.post('/publishers', requireAuth, requireAdmin, createPublisher);

router.get('/authors', requireAuth, listAuthors);

router.get('/books', requireAuth, listBooks);
router.get('/books/:isbn', requireAuth, getBook);
router.post('/books', requireAuth, requireAdmin, createBook);
router.put('/books/:isbn', requireAuth, requireAdmin, updateBook);
router.patch('/books/:isbn/stock', requireAuth, requireAdmin, updateBookStock);

export default router;
