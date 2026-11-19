// Shopping cart for the logged-in user.
const { query } = require('../config/db');
const ApiError = require('../utils/ApiError');
const { sendSuccess } = require('../utils/response');
const { parseId } = require('../utils/validate');
const { assertGameExists, userOwnsGame } = require('../services/gameService');

/** Load the cart with prices and totals computed in SQL. */
async function loadCart(userId) {
  const { rows: items } = await query(
    `SELECT ci.cart_item_id, ci.added_at, c.game_id, c.title, c.cover_image, c.banner_image,
            c.price, c.discount_percentage, c.final_price, c.developer_name, c.genres
     FROM cart_items ci JOIN v_game_catalog c ON c.game_id = ci.game_id
     WHERE ci.user_id = $1 ORDER BY ci.added_at DESC`,
    [userId]
  );
  const { rows } = await query(
    `SELECT COUNT(*) AS item_count,
            COALESCE(SUM(c.price), 0)        AS subtotal,
            COALESCE(SUM(c.price - c.final_price), 0) AS discount,
            COALESCE(SUM(c.final_price), 0)  AS total
     FROM cart_items ci JOIN v_game_catalog c ON c.game_id = ci.game_id
     WHERE ci.user_id = $1`,
    [userId]
  );
  return { items, summary: rows[0] };
}

// GET /api/cart
async function getCart(req, res) {
  sendSuccess(res, await loadCart(req.user.user_id));
}

// POST /api/cart  { gameId }
async function addToCart(req, res) {
  const gameId = parseId(req.body?.gameId, 'gameId');
  const userId = req.user.user_id;
  await assertGameExists(gameId);
  if (await userOwnsGame(userId, gameId)) throw ApiError.conflict('You already own this game');

  // UNIQUE(user_id, game_id) makes duplicates impossible; DO NOTHING lets us detect them.
  const { rowCount } = await query(
    'INSERT INTO cart_items (user_id, game_id) VALUES ($1, $2) ON CONFLICT (user_id, game_id) DO NOTHING',
    [userId, gameId]
  );
  if (!rowCount) throw ApiError.conflict('This game is already in your cart');
  sendSuccess(res, await loadCart(userId), { status: 201, message: 'Added to cart' });
}

// DELETE /api/cart/:gameId
async function removeFromCart(req, res) {
  const gameId = parseId(req.params.gameId, 'gameId');
  const { rowCount } = await query('DELETE FROM cart_items WHERE user_id = $1 AND game_id = $2', [req.user.user_id, gameId]);
  if (!rowCount) throw ApiError.notFound('That game is not in your cart');
  sendSuccess(res, await loadCart(req.user.user_id), { message: 'Removed from cart' });
}

// DELETE /api/cart – empty the cart
async function clearCart(req, res) {
  await query('DELETE FROM cart_items WHERE user_id = $1', [req.user.user_id]);
  sendSuccess(res, await loadCart(req.user.user_id), { message: 'Cart cleared' });
}

module.exports = { getCart, addToCart, removeFromCart, clearCart };
