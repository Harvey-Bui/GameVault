// Admin-only reporting endpoints. All figures are aggregated live with SQL.
const { query } = require('../config/db');
const ApiError = require('../utils/ApiError');
const { sendSuccess } = require('../utils/response');
const { parseId } = require('../utils/validate');

// GET /api/admin/dashboard – sales statistics
async function dashboard(_req, res) {
  const [totals, daily, topGames, genreSales, recentOrders] = await Promise.all([
    query(`SELECT
        (SELECT COUNT(*) FROM users)                      AS user_count,
        (SELECT COUNT(*) FROM users WHERE role = 'admin') AS admin_count,
        (SELECT COUNT(*) FROM games)                      AS game_count,
        (SELECT COUNT(*) FROM genres)                     AS genre_count,
        (SELECT COUNT(*) FROM orders)                     AS order_count,
        (SELECT COUNT(*) FROM order_items)                AS units_sold,
        (SELECT COALESCE(SUM(total_amount), 0) FROM orders WHERE order_status = 'completed') AS revenue,
        (SELECT COALESCE(SUM(total_amount), 0) FROM orders WHERE order_status = 'completed'
           AND created_at >= NOW() - INTERVAL '30 days') AS revenue_30d,
        (SELECT COALESCE(ROUND(AVG(total_amount), 2), 0) FROM orders) AS avg_order_value,
        (SELECT COUNT(*) FROM reviews)                    AS review_count`),
    // Revenue per day for the last 30 days (days without sales return 0).
    query(`SELECT TO_CHAR(d.day, 'YYYY-MM-DD') AS day,
             COALESCE(SUM(o.total_amount), 0) AS revenue, COUNT(o.order_id) AS orders
           FROM GENERATE_SERIES(CURRENT_DATE - INTERVAL '29 days', CURRENT_DATE, INTERVAL '1 day') AS d(day)
           LEFT JOIN orders o ON o.created_at::date = d.day::date AND o.order_status = 'completed'
           GROUP BY d.day ORDER BY d.day`),
    query(`SELECT g.game_id, g.title, g.cover_image, COUNT(oi.order_item_id) AS units,
             COALESCE(SUM(oi.purchase_price), 0) AS revenue
           FROM order_items oi JOIN games g ON g.game_id = oi.game_id
           GROUP BY g.game_id ORDER BY units DESC, revenue DESC LIMIT 5`),
    query(`SELECT ge.genre_name, COUNT(oi.order_item_id) AS units, COALESCE(SUM(oi.purchase_price), 0) AS revenue
           FROM genres ge
           LEFT JOIN game_genres gg ON gg.genre_id = ge.genre_id
           LEFT JOIN order_items oi ON oi.game_id = gg.game_id
           GROUP BY ge.genre_id ORDER BY revenue DESC`),
    query(`SELECT o.order_id, u.username, o.total_amount, o.order_status, o.created_at
           FROM orders o JOIN users u ON u.user_id = o.user_id ORDER BY o.created_at DESC LIMIT 5`),
  ]);
  sendSuccess(res, {
    totals: totals.rows[0],
    daily_revenue: daily.rows,
    top_games: topGames.rows,
    genre_sales: genreSales.rows,
    recent_orders: recentOrders.rows,
  });
}

// GET /api/admin/users?search=
async function users(req, res) {
  const params = [];
  let where = '';
  if (req.query.search?.trim()) {
    params.push(`%${req.query.search.trim()}%`);
    where = 'WHERE u.username ILIKE $1 OR u.email ILIKE $1';
  }
  const { rows } = await query(
    `SELECT u.user_id, u.username, u.email, u.role, u.display_name, u.created_at,
       (SELECT COUNT(*) FROM user_library l WHERE l.user_id = u.user_id) AS library_count,
       (SELECT COUNT(*) FROM orders o WHERE o.user_id = u.user_id) AS order_count,
       (SELECT COALESCE(SUM(o.total_amount), 0) FROM orders o WHERE o.user_id = u.user_id AND o.order_status = 'completed') AS total_spent,
       (SELECT COUNT(*) FROM reviews r WHERE r.user_id = u.user_id) AS review_count
     FROM users u ${where} ORDER BY u.created_at DESC`,
    params
  );
  sendSuccess(res, rows);
}

// PATCH /api/admin/users/:id/role  { role: 'user' | 'admin' }
async function setRole(req, res) {
  const id = parseId(req.params.id);
  const role = req.body?.role;
  if (!['user', 'admin'].includes(role)) throw ApiError.badRequest("role must be 'user' or 'admin'");
  if (id === req.user.user_id) throw ApiError.badRequest('You cannot change your own role');
  const { rows } = await query('UPDATE users SET role = $1 WHERE user_id = $2 RETURNING user_id, username, role', [role, id]);
  if (!rows[0]) throw ApiError.notFound('User not found');
  sendSuccess(res, rows[0], { message: `${rows[0].username} is now ${role === 'admin' ? 'an admin' : 'a regular user'}` });
}

// GET /api/admin/orders?status=
async function orders(req, res) {
  const params = [];
  let where = '';
  if (req.query.status) {
    params.push(req.query.status);
    where = 'WHERE o.order_status = $1';
  }
  const { rows } = await query(
    `SELECT o.order_id, o.user_id, u.username, u.email, o.total_amount, o.order_status, o.created_at,
       COUNT(oi.order_item_id) AS item_count,
       COALESCE(STRING_AGG(g.title, ', ' ORDER BY g.title), '') AS game_titles
     FROM orders o
     JOIN users u ON u.user_id = o.user_id
     LEFT JOIN order_items oi ON oi.order_id = o.order_id
     LEFT JOIN games g ON g.game_id = oi.game_id
     ${where}
     GROUP BY o.order_id, u.user_id ORDER BY o.created_at DESC`,
    params
  );
  sendSuccess(res, rows);
}

module.exports = { dashboard, users, setRole, orders };
