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
router.patch('/:isbn', setCartQuantity);
router.delete('/:isbn', deleteCartItem);
router.get('/orders', getOrders);

export default router;