import { Router } from 'express';

import {
    addToCart,
    getCart,
    checkout,
    setCartQuantity,
    deleteCartItem,
    getOrders
} from "../controllers/cartController.js";
import { requireCustomer, requireAuth } from '../middleware/auth.js';

const router = Router();

router.post('/', requireAuth, requireCustomer, addToCart);
router.get('/', requireAuth, requireCustomer, getCart);
router.post('/checkout', requireAuth, requireCustomer, checkout);
router.patch('/:isbn', requireAuth, requireCustomer, setCartQuantity);
router.delete('/:isbn', requireAuth, requireCustomer, deleteCartItem);
router.get('/orders', requireAuth, requireCustomer, getOrders);

export default router;