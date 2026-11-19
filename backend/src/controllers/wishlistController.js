// Wishlist for the logged-in user.
const { query } = require('../config/db');
const ApiError = require('../utils/ApiError');
const { sendSuccess } = require('../utils/response');
const { parseId } = require('../utils/validate');
const { assertGameExists, userOwnsGame } = require('../services/gameService');

// GET /api/wishlist
async function getWishlist(req, res) {
  const { rows } = await query(
    `SELECT w.wishlist_id, w.added_at, c.game_id, c.title, c.cover_image, c.banner_image,
            c.price, c.discount_percentage, c.final_price, c.release_date, c.genres,
            c.avg_rating, c.review_count, c.developer_name,
            EXISTS (SELECT 1 FROM cart_items ci WHERE ci.user_id = w.user_id AND ci.game_id = w.game_id) AS in_cart
     FROM wishlist w JOIN v_game_catalog c ON c.game_id = w.game_id
     WHERE w.user_id = $1 ORDER BY w.added_at DESC`,
    [req.user.user_id]
  );
  sendSuccess(res, rows);
}

// POST /api/wishlist  { gameId }
async function addToWishlist(req, res) {
  const gameId = parseId(req.body?.gameId, 'gameId');
  await assertGameExists(gameId);
  if (await userOwnsGame(req.user.user_id, gameId)) throw ApiError.conflict('You already own this game');
  const { rowCount } = await query(
    'INSERT INTO wishlist (user_id, game_id) VALUES ($1, $2) ON CONFLICT (user_id, game_id) DO NOTHING',
    [req.user.user_id, gameId]
  );
  if (!rowCount) throw ApiError.conflict('This game is already on your wishlist');
  sendSuccess(res, { game_id: gameId }, { status: 201, message: 'Added to wishlist' });
}

// DELETE /api/wishlist/:gameId
async function removeFromWishlist(req, res) {
  const gameId = parseId(req.params.gameId, 'gameId');
  const { rowCount } = await query('DELETE FROM wishlist WHERE user_id = $1 AND game_id = $2', [req.user.user_id, gameId]);
  if (!rowCount) throw ApiError.notFound('That game is not on your wishlist');
  sendSuccess(res, { game_id: gameId }, { message: 'Removed from wishlist' });
}

module.exports = { getWishlist, addToWishlist, removeFromWishlist };
