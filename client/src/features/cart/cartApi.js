import { apiFetch } from '../../api/client.js';

const itemPath = (isbn) => `/cart/${encodeURIComponent(isbn)}`;
const send = (path, method, body) => apiFetch(path, { method, body: JSON.stringify(body) });

export const getCart = () => apiFetch('/cart');
export const addToCart = (isbn, quantity = 1) => send('/cart', 'POST', { isbn, quantity });
export const setCartQuantity = (isbn, quantity) => send(itemPath(isbn), 'PATCH', { quantity });
export const removeCartItem = (isbn) => send(itemPath(isbn), 'DELETE');
export const checkout = (card) => send('/cart/checkout', 'POST', card);
export const getOrders = () => apiFetch('/cart/orders');