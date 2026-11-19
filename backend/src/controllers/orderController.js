// Checkout (transactional) and order history.
const { query, withTransaction } = require('../config/db');
const ApiError = require('../utils/ApiError');
const { sendSuccess } = require('../utils/response');
const { parseId } = require('../utils/validate');

/** Load one order with its items. */
async function loadOrder(orderId) {
  const { rows } = await query(
    `SELECT o.order_id, o.user_id, u.username, u.email, o.total_amount, o.order_status, o.created_at,
       COALESCE(JSON_AGG(JSON_BUILD_OBJECT(
         'order_item_id', oi.order_item_id, 'game_id', g.game_id, 'title', g.title,
         'cover_image', g.cover_image, 'banner_image', g.banner_image, 'purchase_price', oi.purchase_price
       ) ORDER BY g.title) FILTER (WHERE oi.order_item_id IS NOT NULL), '[]') AS items
     FROM orders o
     JOIN users u ON u.user_id = o.user_id
     LEFT JOIN order_items oi ON oi.order_id = o.order_id
     LEFT JOIN games g ON g.game_id = oi.game_id
     WHERE o.order_id = $1
     GROUP BY o.order_id, u.user_id`,
    [orderId]
  );
  return rows[0];
}

/**
 * POST /api/orders/checkout
 * Everything below runs in ONE transaction. If any step fails, ROLLBACK undoes
 * all of it, so we never get an order without library entries (or vice versa).
 *  1. Lock & read the cart          4. Insert order_items (price snapshot)
 *  2. Validate (empty / owned)       5. Insert user_library rows
 *  3. Insert the order               6. Clear cart (+ remove from wishlist)
 */
async function checkout(req, res) {
  const userId = req.user.user_id;

  const orderId = await withTransaction(async (client) => {
    // 1. Lock the user's cart rows so a double-click cannot check out twice.
    const { rows: cart } = await client.query(
      `SELECT ci.game_id, g.title,
              ROUND(g.price * (100 - g.discount_percentage) / 100.0, 2) AS final_price
       FROM cart_items ci JOIN games g ON g.game_id = ci.game_id
       WHERE ci.user_id = $1
       FOR UPDATE OF ci`,
      [userId]
    );

    // 2. Validate
    if (!cart.length) throw ApiError.badRequest('Your cart is empty');
    const gameIds = cart.map((c) => c.game_id);
    const { rows: owned } = await client.query(
      `SELECT g.title FROM user_library l JOIN games g ON g.game_id = l.game_id
       WHERE l.user_id = $1 AND l.game_id = ANY($2::int[])`,
      [userId, gameIds]
    );
    if (owned.length) {
      throw ApiError.conflict(`You already own: ${owned.map((o) => o.title).join(', ')}. Remove it from your cart first.`);
    }

    // 3. Create the order
    const total = cart.reduce((sum, c) => sum + Number(c.final_price), 0);
    const { rows: [order] } = await client.query(
      `INSERT INTO orders (user_id, total_amount, order_status) VALUES ($1, $2, 'completed')
       RETURNING order_id, created_at`,
      [userId, total.toFixed(2)]
    );

    // 4 + 5. Order items (with the price paid) and library entries
    for (const item of cart) {
      await client.query(
        'INSERT INTO order_items (order_id, game_id, purchase_price) VALUES ($1, $2, $3)',
        [order.order_id, item.game_id, item.final_price]
      );
      await client.query(
        'INSERT INTO user_library (user_id, game_id, order_id, purchase_date) VALUES ($1, $2, $3, $4)',
        [userId, item.game_id, order.order_id, order.created_at]
      );
    }

    // 6. Clear the cart and drop purchased games from the wishlist
    await client.query('DELETE FROM cart_items WHERE user_id = $1', [userId]);
    await client.query('DELETE FROM wishlist WHERE user_id = $1 AND game_id = ANY($2::int[])', [userId, gameIds]);

    return order.order_id;
  });

  sendSuccess(res, await loadOrder(orderId), { status: 201, message: 'Purchase complete! Games added to your library.' });
}

// GET /api/orders – the current user's purchase history
async function listMine(req, res) {
  const { rows } = await query(
    `SELECT o.order_id, o.total_amount, o.order_status, o.created_at,
       COUNT(oi.order_item_id) AS item_count,
       COALESCE(JSON_AGG(JSON_BUILD_OBJECT('game_id', g.game_id, 'title', g.title,
         'cover_image', g.cover_image, 'purchase_price', oi.purchase_price) ORDER BY g.title)
         FILTER (WHERE oi.order_item_id IS NOT NULL), '[]') AS items
     FROM orders o
     LEFT JOIN order_items oi ON oi.order_id = o.order_id
     LEFT JOIN games g ON g.game_id = oi.game_id
     WHERE o.user_id = $1
     GROUP BY o.order_id ORDER BY o.created_at DESC`,
    [req.user.user_id]
  );
  sendSuccess(res, rows);
}

// GET /api/orders/:id – owner or admin only
async function getOne(req, res) {
  const order = await loadOrder(parseId(req.params.id));
  if (!order) throw ApiError.notFound('Order not found');
  if (order.user_id !== req.user.user_id && req.user.role !== 'admin') {
    throw ApiError.notFound('Order not found'); // don't reveal that the order exists
  }
  sendSuccess(res, order);
}

module.exports = { checkout, listMine, getOne, loadOrder };
