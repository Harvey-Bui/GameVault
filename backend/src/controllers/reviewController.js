// Reviews & ratings. Only owners of a game may review it; one review per user per game.
const { query } = require('../config/db');
const ApiError = require('../utils/ApiError');
const { sendSuccess } = require('../utils/response');
const { parseId, Validator } = require('../utils/validate');
const { assertGameExists, userOwnsGame } = require('../services/gameService');

const REVIEW_SELECT = `
  SELECT r.review_id, r.game_id, r.user_id, r.rating, r.review_text, r.created_at, r.updated_at,
         u.username, u.display_name, u.avatar_url
  FROM reviews r JOIN users u ON u.user_id = r.user_id`;

function readReview(body) {
  const v = new Validator(body);
  const rating = v.number('rating', { required: true, min: 1, max: 5, integer: true, label: 'Rating' });
  const text = v.string('review_text', { required: true, min: 1, max: 5000, label: 'Review' });
  v.check();
  return { rating, text };
}

// GET /api/games/:id/reviews – reviews + live average and star distribution
async function listForGame(req, res) {
  const gameId = parseId(req.params.id);
  await assertGameExists(gameId);
  const { rows: reviews } = await query(`${REVIEW_SELECT} WHERE r.game_id = $1 ORDER BY r.updated_at DESC`, [gameId]);
  // Average is calculated on the fly – never stored.
  const { rows: [stats] } = await query(
    `SELECT COALESCE(ROUND(AVG(rating)::numeric, 2), 0) AS avg_rating, COUNT(*) AS review_count,
            COUNT(*) FILTER (WHERE rating = 5) AS five,  COUNT(*) FILTER (WHERE rating = 4) AS four,
            COUNT(*) FILTER (WHERE rating = 3) AS three, COUNT(*) FILTER (WHERE rating = 2) AS two,
            COUNT(*) FILTER (WHERE rating = 1) AS one
     FROM reviews WHERE game_id = $1`,
    [gameId]
  );
  sendSuccess(res, { reviews, stats });
}

// POST /api/games/:id/reviews
async function create(req, res) {
  const gameId = parseId(req.params.id);
  const { rating, text } = readReview(req.body);
  await assertGameExists(gameId);
  if (!(await userOwnsGame(req.user.user_id, gameId))) {
    throw ApiError.forbidden('You can only review games in your library');
  }
  const { rows } = await query(
    `INSERT INTO reviews (user_id, game_id, rating, review_text) VALUES ($1, $2, $3, $4)
     ON CONFLICT (user_id, game_id) DO NOTHING RETURNING review_id`,
    [req.user.user_id, gameId, rating, text]
  );
  if (!rows[0]) throw ApiError.conflict('You have already reviewed this game – edit your existing review instead');
  const { rows: [review] } = await query(`${REVIEW_SELECT} WHERE r.review_id = $1`, [rows[0].review_id]);
  sendSuccess(res, review, { status: 201, message: 'Review posted' });
}

/** Load a review and make sure the caller may change it. */
async function loadOwnedReview(reviewId, user, allowAdmin) {
  const { rows } = await query('SELECT review_id, user_id FROM reviews WHERE review_id = $1', [reviewId]);
  if (!rows[0]) throw ApiError.notFound('Review not found');
  const isOwner = rows[0].user_id === user.user_id;
  if (!isOwner && !(allowAdmin && user.role === 'admin')) throw ApiError.forbidden('You can only change your own review');
}

// PUT /api/reviews/:id – owner only (updated_at is set by a trigger)
async function update(req, res) {
  const reviewId = parseId(req.params.id);
  const { rating, text } = readReview(req.body);
  await loadOwnedReview(reviewId, req.user, false);
  await query('UPDATE reviews SET rating = $1, review_text = $2 WHERE review_id = $3', [rating, text, reviewId]);
  const { rows: [review] } = await query(`${REVIEW_SELECT} WHERE r.review_id = $1`, [reviewId]);
  sendSuccess(res, review, { message: 'Review updated' });
}

// DELETE /api/reviews/:id – owner, or an admin moderating
async function remove(req, res) {
  const reviewId = parseId(req.params.id);
  await loadOwnedReview(reviewId, req.user, true);
  await query('DELETE FROM reviews WHERE review_id = $1', [reviewId]);
  sendSuccess(res, { review_id: reviewId }, { message: 'Review deleted' });
}

// GET /api/reviews/mine – the current user's reviews (profile page)
async function listMine(req, res) {
  const { rows } = await query(
    `${REVIEW_SELECT.replace('FROM reviews r', ', g.title, g.cover_image FROM reviews r JOIN games g ON g.game_id = r.game_id')}
     WHERE r.user_id = $1 ORDER BY r.updated_at DESC`,
    [req.user.user_id]
  );
  sendSuccess(res, rows);
}

module.exports = { listForGame, create, update, remove, listMine };
