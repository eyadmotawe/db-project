import { pool } from '../config/db.js';

async function fetchCart(u_id, create=false){
    const [carts] = await pool.execute(
      `SELECT cart_id FROM carts
      WHERE carts.user_id = ?`,
      [u_id]
    );
    let cart_id = -1;
    if (carts.length === 0 && create) {
        const [ins_cart] = await pool.execute(
            `INSERT INTO carts (user_id)
            VALUES (?)`,
            [u_id]
        );
        cart_id = ins_cart.insertId;
    }
    else if(carts.length){
        cart_id = carts[0].cart_id; 
    }
    return cart_id;
}

// MM/YY; a card stays valid through the last day of its expiry month.
function isValidExpiry(expiry) {
    const match = /^(0[1-9]|1[0-2])\/(\d{2})$/.exec(expiry);
    if (!match) return false;
    return new Date(2000 + Number(match[2]), Number(match[1]), 1) > new Date();
}

export async function addToCart(req, res){
    try {
        const { isbn, quantity = 1 } = req.body ?? {};
        const u_id = req.user.user_id;
        //validate input
        if (typeof isbn !== 'string' || isbn.trim() === '') {
          return res.status(400).json({ error: 'isbn is required' });
        }
        if (!Number.isInteger(quantity) || quantity <= 0) {
          return res.status(400).json({
            error: 'quantity must be a positive integer',
            fields: { quantity: 'must be a positive integer' },
          });
        }

        //get cart data from database
        let cart_id = await fetchCart(u_id, true);

        //make sure there are enough copies, get the number of books in stock, and books in the cart
        const [books] = await pool.execute(
          `SELECT books.isbn, books.stock_qty, quantity
          FROM books LEFT JOIN cart_items
          ON books.isbn = cart_items.isbn AND cart_items.cart_id = ?
          WHERE books.isbn = ?`,
          [cart_id, isbn]
        );
        if(books.length == 0){
            return res.status(400).json({ error: 'this book does not exist' });
        }
        if(books[0].stock_qty < (quantity + books[0].quantity)){
            return res.status(400).json({ error: 'Not enough copies are available' });
        }
        //add the item to cart
        await pool.execute(
          `INSERT INTO cart_items (cart_id, isbn, quantity)
          VALUES (?,?,?) 
          ON DUPLICATE KEY UPDATE quantity = quantity + VALUES(quantity)`,
          [cart_id, isbn, quantity]
        );
        return res.status(201).json({ cart_id: cart_id, isbn, quantity_added: quantity });
    } catch (err) {
        console.error('addToCart failed:', err);
        return res.status(500).json({ error: 'Could not add to cart' });
    }
}

export async function getCart(req, res){
    try {
        const u_id = req.user.user_id;
        let cart_id = await fetchCart(u_id, false);
        if (cart_id === -1) {
            return res.status(200).json({ "items": [], "total": 0 });
        }
        const [items] = await pool.execute(
            `SELECT cart_items.isbn, books.title, cart_items.quantity, books.price AS unit_price,
            cart_items.quantity * books.price AS subtotal, books.stock_qty 
            FROM books JOIN cart_items ON books.isbn = cart_items.isbn AND cart_items.cart_id = ?`,
            [cart_id]
        );
        let total = 0;
        for (let item of items) {
            item.unit_price = Number(item.unit_price)
            item.subtotal = Number(item.subtotal)
            total += item.subtotal;
        }
        total = Number(total.toFixed(2));
        return res.status(200).json({"items": items, "total": total});
    } catch (err) {
        console.error('getCart failed:', err);
        return res.status(500).json({ error: 'Could not load cart' });
    }
}

export async function checkout(req, res){
    let conn;
    try {
        const u_id = req.user.user_id;
        const {card_number, expiry_date} = req.body ?? {};
        //validate credit card
        if (typeof card_number !== 'string' || !/^\d{13,19}$/.test(card_number.replace(/\s/g, ''))) {
          return res.status(400).json({
            error: 'Invalid card number',
            fields: { card_number: 'must be 13–19 digits' },
          });
        }
        if (typeof expiry_date !== 'string' || !isValidExpiry(expiry_date)) {
          return res.status(400).json({
            error: 'Invalid expiry date',
            fields: { expiry_date: 'must be a valid future date' },
          });
        }


        let cart_id = await fetchCart(u_id, false);
        if (cart_id === -1) {
            return res.status(400).json({ "error": "no cart to checkout"});
        }
        conn = await pool.getConnection();
        await conn.beginTransaction();
        const [items] = await conn.execute(
            `SELECT cart_items.isbn, cart_items.quantity, books.stock_qty, books.title, books.price
            FROM cart_items JOIN books ON cart_items.isbn = books.isbn WHERE cart_id = ?`,
            [cart_id]
        );
        if (items.length === 0) {
            await conn.rollback();
            return res.status(400).json({ error: 'Your cart is empty' });
        }
       let total = 0
       for (let item of items) {
            item.quantity = Number(item.quantity)
            item.price = Number(item.price)
            total += (item.quantity * item.price);
        }
        total = Number(total.toFixed(2));
       const [customer_order] = await conn.execute(
        `INSERT INTO customer_orders (user_id, total_price)
        VALUES (?,?)`, [u_id, total] //1 is initial value
       );
       const order_id = customer_order.insertId;
        for (let item of items){
            if(item.stock_qty < item.quantity){
                await conn.rollback();
                return res.status(400).json({ error: 'not enough copies of ' + item.title + ' in stock'});
            }
            await conn.execute(
                `INSERT INTO customer_order_items (order_id, isbn, quantity, unit_price)
                VALUES (?,?,?,?)`, 
                [order_id, item.isbn, item.quantity, item.price]
            );

            await conn.execute(
                `UPDATE books
                SET stock_qty = stock_qty - ?
                WHERE isbn = ?`,
                [item.quantity, item.isbn]
            );
        }

        await conn.execute('DELETE FROM cart_items WHERE cart_id = ?', [cart_id]);
        await conn.commit();
        return res.status(201).json({ "order_id" : order_id});
    } catch (err) {
        if (conn) await conn.rollback().catch(() => {});
        console.error('checkout failed:', err);
        return res.status(500).json({ error: 'Checkout failed' });
    } finally {
        if (conn) conn.release();
    }
}

export async function setCartQuantity(req, res){
    try {
        const { isbn } = req.params;
        const { quantity } = req.body ?? {};
        const u_id = req.user.user_id;
        const quantity_num = Number(quantity);
        if (!Number.isInteger(quantity_num) || quantity_num <= 0) {
          return res.status(400).json({
            error: 'quantity must be a positive integer',
            fields: { quantity: 'must be a positive integer' },
          });
        }
        let cart_id = await fetchCart(u_id);
        if (cart_id === -1) {
            return res.status(400).json({ "error": "no cart to update"});
        }
        const [books] = await pool.execute(
            `SELECT books.stock_qty
            FROM books JOIN cart_items ON books.isbn = ? AND books.isbn = cart_items.isbn
            AND cart_items.cart_id = ?`,
            [isbn, cart_id]
        );
        if(!books.length){
            return res.status(404).json({ error: 'you did not add this book to cart before.'});
        }
        if(books[0].stock_qty < quantity_num){
            return res.status(400).json({ error: 'not enough copies in stock'});
        }
        await pool.execute(
            `UPDATE cart_items
            SET quantity = ?
            WHERE cart_id = ? AND isbn = ?`,
            [quantity_num, cart_id, isbn]
        );
        return res.status(200).json({ "message": "Cart updated" });
    } catch (err) {
        console.error('setCartQuantity failed:', err);
        return res.status(500).json({ error: 'Could not update cart' });
    }
}

export async function deleteCartItem(req, res){
    try {
        const { isbn } = req.params;
        const u_id = req.user.user_id;

        let cart_id = await fetchCart(u_id);
        if (cart_id === -1) {
            return res.status(404).json({ "error": "no cart to update"});
        }
        const [result] = await pool.execute(
            `DELETE FROM cart_items WHERE cart_id = ? AND isbn = ? `,
            [cart_id, isbn]
        );
        if (result.affectedRows === 0) {
          return res.status(404).json({ error: 'Item not in cart' });
        }
        return res.status(200).json({ "message": "Item removed" });
    } catch (err) {
        console.error('deleteCartItem failed:', err);
        return res.status(500).json({ error: 'Could not remove item' });
    }
}

export async function getOrders(req, res){
    try{
       const u_id = req.user.user_id;
        
       const [rows] = await pool.execute(
           // `SELECT order_id, order_date, total_price FROM `
           `SELECT customer_orders.order_id, customer_orders.order_date,
           customer_orders.total_price, customer_order_items.isbn, books.title,
           customer_order_items.quantity, customer_order_items.unit_price
           FROM customer_orders JOIN customer_order_items
           ON  customer_orders.order_id = customer_order_items.order_id
           JOIN books ON customer_order_items.isbn = books.isbn
           WHERE customer_orders.user_id = ?
           ORDER BY customer_orders.order_date DESC, customer_orders.order_id DESC`,
           [u_id]
       );
    const orders = [];
    const byId = new Map();          // order_id → order object

    for (const row of rows) {
      let order = byId.get(row.order_id);
      if (!order) {
        order = {
          order_id: row.order_id,
          order_date: row.order_date,
          total_price: Number(row.total_price),
          items: [],
        };
        byId.set(row.order_id, order);
        orders.push(order);          // keeps ORDER BY order
      }
      order.items.push({
        isbn: row.isbn,
        title: row.title,
        quantity: row.quantity,
        unit_price: Number(row.unit_price),
      });
    }

    return res.status(200).json(orders);
  } catch (err) {
    console.error('getOrders failed:', err.code, err.message);
    return res.status(500).json({ error: 'Could not load orders' });
  }
    
}