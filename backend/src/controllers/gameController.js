// Game catalog: public browsing + admin CRUD.
const { query, withTransaction } = require('../config/db');
const ApiError = require('../utils/ApiError');
const { sendSuccess } = require('../utils/response');
const { parseId, Validator } = require('../utils/validate');
const gameService = require('../services/gameService');

// GET /api/games?search=&genre=&minPrice=&maxPrice=&category=&sort=&page=&limit=
async function list(req, res) {
  const q = req.query;
  const num = (v) => (v === undefined || v === '' ? undefined : Number(v));
  const minPrice = num(q.minPrice);
  const maxPrice = num(q.maxPrice);
  if ([minPrice, maxPrice].some((n) => n !== undefined && (Number.isNaN(n) || n < 0))) {
    throw ApiError.badRequest('minPrice and maxPrice must be non-negative numbers');
  }
  const result = await gameService.listGames({
    search: q.search?.trim() || undefined,
    genre: q.genre || undefined,
    minPrice,
    maxPrice,
    category: q.category,
    sort: q.sort,
    page: q.page,
    limit: q.limit,
  });
  sendSuccess(res, result);
}

// GET /api/games/:id
async function getOne(req, res) {
  const game = await gameService.getGameById(parseId(req.params.id), req.user?.user_id);
  sendSuccess(res, game);
}

/** Validate the admin game form body. `partial` = PUT may omit fields. */
function validateGameBody(body, partial = false) {
  const required = !partial;
  const v = new Validator(body);
  const data = {
    title: v.string('title', { required, max: 150, label: 'Title' }),
    description: v.string('description', { required, max: 5000, label: 'Description' }),
    developer_name: v.string('developer_name', { required, max: 120, label: 'Developer' }),
    publisher_name: v.string('publisher_name', { required, max: 120, label: 'Publisher' }),
    release_date: v.date('release_date', { required, label: 'Release date' }),
    price: v.number('price', { required, min: 0, max: 9999.99, label: 'Price' }),
    discount_percentage: v.number('discount_percentage', { min: 0, max: 100, integer: true, label: 'Discount' }),
    cover_image: v.url('cover_image', { required, label: 'Cover image' }),
    banner_image: v.url('banner_image', { required, label: 'Banner image' }),
    is_featured: v.boolean('is_featured'),
  };
  if (body.genre_ids !== undefined) {
    if (!Array.isArray(body.genre_ids) || body.genre_ids.some((g) => !Number.isInteger(Number(g)))) {
      v.errors.push('genre_ids must be an array of genre ids');
    } else data.genre_ids = [...new Set(body.genre_ids.map(Number))];
  } else if (!partial) v.errors.push('Select at least one genre');
  if (data.genre_ids && !data.genre_ids.length) v.errors.push('Select at least one genre');

  if (body.screenshots !== undefined) {
    if (!Array.isArray(body.screenshots) || body.screenshots.some((s) => typeof s !== 'string' || !/^https?:\/\//.test(s))) {
      v.errors.push('screenshots must be an array of http(s) URLs');
    } else data.screenshots = [...new Set(body.screenshots.map((s) => s.trim()).filter(Boolean))].slice(0, 10);
  }
  if (body.requirements !== undefined) data.requirements = body.requirements;
  if (data.price !== undefined) data.price = Math.round(data.price * 100) / 100;
  v.check();
  return data;
}

/** Find a developer/publisher by name or create it. Keeps names unique (3NF). */
async function upsertLookup(client, table, idCol, nameCol, name) {
  const { rows } = await client.query(
    `INSERT INTO ${table} (${nameCol}) VALUES ($1)
     ON CONFLICT (${nameCol}) DO UPDATE SET ${nameCol} = EXCLUDED.${nameCol}
     RETURNING ${idCol}`,
    [name]
  );
  return rows[0][idCol];
}

/** Replace genres / screenshots / requirements for a game inside a transaction. */
async function writeChildren(client, gameId, data) {
  if (data.genre_ids) {
    await client.query('DELETE FROM game_genres WHERE game_id = $1', [gameId]);
    const { rowCount } = await client.query(
      `INSERT INTO game_genres (game_id, genre_id)
       SELECT $1, genre_id FROM genres WHERE genre_id = ANY($2::int[])`,
      [gameId, data.genre_ids]
    );
    if (rowCount !== data.genre_ids.length) throw ApiError.badRequest('One or more genres do not exist');
  }
  if (data.screenshots) {
    await client.query('DELETE FROM game_screenshots WHERE game_id = $1', [gameId]);
    for (const [i, url] of data.screenshots.entries()) {
      await client.query(
        'INSERT INTO game_screenshots (game_id, image_url, sort_order) VALUES ($1, $2, $3)',
        [gameId, url, i]
      );
    }
  }
  if (data.requirements && typeof data.requirements === 'object') {
    await client.query('DELETE FROM system_requirements WHERE game_id = $1', [gameId]);
    for (const tier of ['minimum', 'recommended']) {
      const r = data.requirements[tier];
      if (!r || !['os', 'processor', 'memory', 'graphics', 'storage'].some((k) => r[k])) continue;
      const clip = (s, n) => (s ? String(s).slice(0, n) : null);
      await client.query(
        `INSERT INTO system_requirements (game_id, tier, os, processor, memory, graphics, storage)
         VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [gameId, tier, clip(r.os, 200), clip(r.processor, 300), clip(r.memory, 100), clip(r.graphics, 300), clip(r.storage, 100)]
      );
    }
  }
}

// POST /api/games  (admin)
async function create(req, res) {
  const data = validateGameBody(req.body);
  const gameId = await withTransaction(async (client) => {
    const developerId = await upsertLookup(client, 'developers', 'developer_id', 'developer_name', data.developer_name);
    const publisherId = await upsertLookup(client, 'publishers', 'publisher_id', 'publisher_name', data.publisher_name);
    const { rows } = await client.query(
      `INSERT INTO games (title, description, developer_id, publisher_id, release_date, price,
                          discount_percentage, cover_image, banner_image, is_featured)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) RETURNING game_id`,
      [data.title, data.description, developerId, publisherId, data.release_date, data.price,
       data.discount_percentage ?? 0, data.cover_image, data.banner_image, data.is_featured ?? false]
    );
    await writeChildren(client, rows[0].game_id, data);
    return rows[0].game_id;
  });
  sendSuccess(res, await gameService.getGameById(gameId), { status: 201, message: 'Game created' });
}

// PUT /api/games/:id  (admin) – only the fields sent are changed
async function update(req, res) {
  const gameId = parseId(req.params.id);
  const data = validateGameBody(req.body, true);
  await withTransaction(async (client) => {
    const { rowCount } = await client.query('SELECT 1 FROM games WHERE game_id = $1 FOR UPDATE', [gameId]);
    if (!rowCount) throw ApiError.notFound('Game not found');
    const developerId = data.developer_name
      ? await upsertLookup(client, 'developers', 'developer_id', 'developer_name', data.developer_name) : null;
    const publisherId = data.publisher_name
      ? await upsertLookup(client, 'publishers', 'publisher_id', 'publisher_name', data.publisher_name) : null;
    await client.query(
      `UPDATE games SET
         title = COALESCE($1, title), description = COALESCE($2, description),
         developer_id = COALESCE($3, developer_id), publisher_id = COALESCE($4, publisher_id),
         release_date = COALESCE($5, release_date), price = COALESCE($6, price),
         discount_percentage = COALESCE($7, discount_percentage),
         cover_image = COALESCE($8, cover_image), banner_image = COALESCE($9, banner_image),
         is_featured = COALESCE($10, is_featured)
       WHERE game_id = $11`,
      [data.title, data.description, developerId, publisherId, data.release_date, data.price,
       data.discount_percentage, data.cover_image, data.banner_image, data.is_featured, gameId]
    );
    await writeChildren(client, gameId, data);
  });
  sendSuccess(res, await gameService.getGameById(gameId), { message: 'Game updated' });
}

// DELETE /api/games/:id  (admin)
async function remove(req, res) {
  const gameId = parseId(req.params.id);
  // Games that were sold are protected by ON DELETE RESTRICT on order_items/user_library.
  const sold = await query(
    `SELECT (SELECT COUNT(*) FROM order_items WHERE game_id = $1) + (SELECT COUNT(*) FROM user_library WHERE game_id = $1) AS n`,
    [gameId]
  );
  if (sold.rows[0].n > 0) {
    throw ApiError.conflict('This game has been purchased by users and cannot be deleted (order history must be preserved). Set a 100% discount or edit it instead.');
  }
  const { rowCount } = await query('DELETE FROM games WHERE game_id = $1', [gameId]);
  if (!rowCount) throw ApiError.notFound('Game not found');
  sendSuccess(res, { game_id: gameId }, { message: 'Game deleted' });
}

// GET /api/developers and /api/publishers – used by the admin form autocomplete
async function listDevelopers(_req, res) {
  const { rows } = await query(
    `SELECT d.developer_id, d.developer_name, COUNT(g.game_id) AS game_count
     FROM developers d LEFT JOIN games g ON g.developer_id = d.developer_id
     GROUP BY d.developer_id ORDER BY d.developer_name`
  );
  sendSuccess(res, rows);
}

async function listPublishers(_req, res) {
  const { rows } = await query(
    `SELECT p.publisher_id, p.publisher_name, COUNT(g.game_id) AS game_count
     FROM publishers p LEFT JOIN games g ON g.publisher_id = p.publisher_id
     GROUP BY p.publisher_id ORDER BY p.publisher_name`
  );
  sendSuccess(res, rows);
}

module.exports = { list, getOne, create, update, remove, listDevelopers, listPublishers };
