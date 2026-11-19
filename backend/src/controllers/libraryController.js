// The authenticated user's owned games.
const { query } = require('../config/db');
const { sendSuccess } = require('../utils/response');

// GET /api/library?search=&genre=&sort=recent|title
async function getLibrary(req, res) {
  const params = [req.user.user_id];
  const where = ['l.user_id = $1']; // only ever this user's games
  if (req.query.search?.trim()) {
    params.push(`%${req.query.search.trim()}%`);
    where.push(`c.title ILIKE $${params.length}`);
  }
  if (req.query.genre) {
    params.push(req.query.genre);
    where.push(`EXISTS (SELECT 1 FROM game_genres gg JOIN genres ge ON ge.genre_id = gg.genre_id
                        WHERE gg.game_id = c.game_id AND (ge.genre_id::text = $${params.length} OR LOWER(ge.genre_name) = LOWER($${params.length})))`);
  }
  const order = req.query.sort === 'title' ? 'c.title ASC' : 'l.purchase_date DESC, c.title';

  const { rows } = await query(
    `SELECT l.library_id, l.purchase_date, l.order_id,
            c.game_id, c.title, c.cover_image, c.banner_image, c.developer_name, c.publisher_name,
            c.genres, c.release_date,
            r.review_id, r.rating AS my_rating
     FROM user_library l
     JOIN v_game_catalog c ON c.game_id = l.game_id
     LEFT JOIN reviews r ON r.game_id = l.game_id AND r.user_id = l.user_id
     WHERE ${where.join(' AND ')}
     ORDER BY ${order}`,
    params
  );
  sendSuccess(res, rows);
}

module.exports = { getLibrary };
