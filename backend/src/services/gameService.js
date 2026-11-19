// Data-access functions for games. Controllers call these instead of writing SQL
// inline, so the same queries are reused by the store, cart, library and admin.
const { query } = require('../config/db');
const ApiError = require('../utils/ApiError');

// Columns returned for a game "card" (list views). Built on the v_game_catalog view,
// which computes final_price, avg_rating, review_count, sales_count and genres.
const CARD_COLUMNS = `
  c.game_id, c.title, c.description, c.release_date, c.price, c.discount_percentage, c.final_price,
  c.cover_image, c.banner_image, c.is_featured, c.developer_name, c.publisher_name,
  c.avg_rating, c.review_count, c.sales_count, c.genres`;

const SORTS = {
  newest: 'c.release_date DESC',
  oldest: 'c.release_date ASC',
  price_asc: 'c.final_price ASC, c.title',
  price_desc: 'c.final_price DESC, c.title',
  rating: 'c.avg_rating DESC, c.review_count DESC, c.title',
  popular: 'c.sales_count DESC, c.avg_rating DESC, c.title',
  discount: 'c.discount_percentage DESC, c.title',
  title: 'c.title ASC',
};

/**
 * Search / filter / sort / paginate the catalog.
 * All user input goes into the $n parameter array – never concatenated into SQL.
 */
async function listGames(filters = {}) {
  const where = [];
  const params = [];
  const add = (value) => { params.push(value); return `$${params.length}`; };

  if (filters.search) where.push(`c.title ILIKE ${add(`%${filters.search}%`)}`);
  if (filters.genre) {
    // Accept a genre id or a genre name.
    const g = add(filters.genre);
    where.push(`EXISTS (SELECT 1 FROM game_genres gg JOIN genres ge ON ge.genre_id = gg.genre_id
                        WHERE gg.game_id = c.game_id AND (ge.genre_id::text = ${g} OR LOWER(ge.genre_name) = LOWER(${g})))`);
  }
  if (filters.minPrice !== undefined) where.push(`c.final_price >= ${add(filters.minPrice)}`);
  if (filters.maxPrice !== undefined) where.push(`c.final_price <= ${add(filters.maxPrice)}`);

  switch (filters.category) {
    case 'featured': where.push('c.is_featured'); break;
    case 'specials': where.push('c.discount_percentage > 0'); break;
    case 'free': where.push('c.final_price = 0'); break;
    case 'new': where.push(`c.release_date >= CURRENT_DATE - INTERVAL '4 years'`); break;
    default: break;
  }

  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const orderSql = SORTS[filters.sort] || SORTS.popular;
  const limit = Math.min(Math.max(Number(filters.limit) || 24, 1), 100);
  const page = Math.max(Number(filters.page) || 1, 1);

  const countRes = await query(`SELECT COUNT(*) AS total FROM v_game_catalog c ${whereSql}`, params);
  const { rows } = await query(
    `SELECT ${CARD_COLUMNS} FROM v_game_catalog c ${whereSql}
     ORDER BY ${orderSql} LIMIT ${add(limit)} OFFSET ${add((page - 1) * limit)}`,
    params
  );
  const total = countRes.rows[0].total;
  return { games: rows, pagination: { page, limit, total, totalPages: Math.max(Math.ceil(total / limit), 1) } };
}

/** Full game details including description, genres (with ids), gallery and requirements. */
async function getGameById(gameId, userId = null) {
  const { rows } = await query(
    `SELECT c.*,
       (SELECT COALESCE(JSON_AGG(JSON_BUILD_OBJECT('genre_id', ge.genre_id, 'genre_name', ge.genre_name)
                                 ORDER BY ge.genre_name), '[]')
          FROM game_genres gg JOIN genres ge ON ge.genre_id = gg.genre_id WHERE gg.game_id = c.game_id) AS genre_list,
       (SELECT COALESCE(JSON_AGG(s.image_url ORDER BY s.sort_order), '[]')
          FROM game_screenshots s WHERE s.game_id = c.game_id) AS screenshots,
       (SELECT COALESCE(JSON_AGG(JSON_BUILD_OBJECT('tier', r.tier, 'os', r.os, 'processor', r.processor,
                                                   'memory', r.memory, 'graphics', r.graphics, 'storage', r.storage)
                                 ORDER BY r.tier), '[]')
          FROM system_requirements r WHERE r.game_id = c.game_id) AS requirements
     FROM v_game_catalog c WHERE c.game_id = $1`,
    [gameId]
  );
  const game = rows[0];
  if (!game) throw ApiError.notFound('Game not found');

  // Per-user flags so the UI can show "In Library" / "In Cart" / "Wishlisted".
  game.user_state = null;
  if (userId) {
    const { rows: s } = await query(
      `SELECT
         EXISTS (SELECT 1 FROM user_library WHERE user_id = $1 AND game_id = $2) AS owned,
         EXISTS (SELECT 1 FROM cart_items   WHERE user_id = $1 AND game_id = $2) AS in_cart,
         EXISTS (SELECT 1 FROM wishlist     WHERE user_id = $1 AND game_id = $2) AS in_wishlist`,
      [userId, gameId]
    );
    game.user_state = s[0];
  }
  return game;
}

/** Throw 404 unless the game exists. Used before inserting into cart/wishlist/etc. */
async function assertGameExists(gameId, client = { query }) {
  const { rowCount } = await client.query('SELECT 1 FROM games WHERE game_id = $1', [gameId]);
  if (!rowCount) throw ApiError.notFound('Game not found');
}

async function userOwnsGame(userId, gameId, client = { query }) {
  const { rowCount } = await client.query(
    'SELECT 1 FROM user_library WHERE user_id = $1 AND game_id = $2',
    [userId, gameId]
  );
  return rowCount > 0;
}

module.exports = { CARD_COLUMNS, listGames, getGameById, assertGameExists, userOwnsGame };
