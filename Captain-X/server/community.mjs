const theoryIds = new Set(['insider', 'villain', 'traveler', 'unknown']);
const promptIds = ['prompt-rift', 'prompt-loop', 'prompt-island'];
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function json(data, status = 200, cookie) {
  const headers = { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' };
  if (cookie) headers['set-cookie'] = cookie;
  return new Response(JSON.stringify(data), { status, headers });
}

async function snapshot(db, visitor) {
  const [totals, choice, posts] = await db.batch([
    db.prepare('SELECT theory, COUNT(*) AS total FROM ballots GROUP BY theory'),
    db.prepare('SELECT theory FROM ballots WHERE visitor = ?').bind(visitor),
    db.prepare('SELECT id, author, body, created FROM posts ORDER BY created DESC, id DESC LIMIT 20'),
  ]);
  const ids = [...promptIds, ...posts.results.map(post => post.id)];
  const placeholders = ids.map(() => '?').join(',');
  const [counts, liked] = await db.batch([
    db.prepare(`SELECT post, COUNT(*) AS total FROM reactions WHERE post IN (${placeholders}) GROUP BY post`).bind(...ids),
    db.prepare(`SELECT post FROM reactions WHERE visitor = ? AND post IN (${placeholders})`).bind(visitor, ...ids),
  ]);
  return {
    votes: Object.fromEntries(totals.results.map(row => [row.theory, row.total])),
    choice: choice.results[0]?.theory ?? null,
    posts: posts.results,
    reactions: Object.fromEntries(counts.results.map(row => [row.post, row.total])),
    likes: liked.results.map(row => row.post),
  };
}

export async function communityApi(request, db) {
  const url = new URL(request.url);
  const route = url.pathname.slice('/api/'.length);
  const error = (message, status) => json({ error: message }, status);
  if (!['community', 'vote', 'posts', 'reaction'].includes(route)) return error('Unknown endpoint.', 404);
  if (request.method !== (route === 'community' ? 'GET' : 'POST')) return error('Method unavailable.', 405);
  const match = /(?:^|;\s*)captain_visitor=([^;]+)/.exec(request.headers.get('cookie') || '');
  const existing = uuid.test(match?.[1] ?? '');
  const visitor = existing ? match[1] : crypto.randomUUID();
  const cookie = existing ? null : `captain_visitor=${visitor}; HttpOnly; Path=/; Max-Age=31536000; SameSite=Lax${url.protocol === 'https:' ? '; Secure' : ''}`;
  if (route !== 'community') {
    const origin = request.headers.get('origin');
    if ((origin && origin !== url.origin) || !request.headers.get('content-type')?.startsWith('application/json')) return error('Invalid request.', 403);
    if (!existing) return error('Refresh the community board and enable cookies to participate.', 409);
    if (Number(request.headers.get('content-length')) > 2048) return error('Request is too large.', 413);
    const raw = await request.text();
    if (raw.length > 2048) return error('Request is too large.', 413);
    let data;
    try { data = JSON.parse(raw); } catch { return error('Invalid request.', 400); }
    if (!data || typeof data !== 'object' || Array.isArray(data)) return error('Invalid request.', 400);
    if (route === 'vote') {
      if (!theoryIds.has(data.theory)) return error('Choose a listed theory.', 400);
      // One row per browser. Changing a vote moves that ballot without inflating totals.
      await db.prepare('INSERT INTO ballots (visitor, theory) VALUES (?, ?) ON CONFLICT(visitor) DO UPDATE SET theory = excluded.theory').bind(visitor, data.theory).run();
    } else if (route === 'posts') {
      const author = typeof data.author === 'string' ? data.author.trim() : '';
      const body = typeof data.body === 'string' ? data.body.trim() : '';
      if (!/^[a-zA-Z0-9_]{2,20}$/.test(author)) return error('Use 2–20 letters, numbers or underscores for your handle.', 400);
      if (body.length < 4 || body.length > 240) return error('Write a theory between 4 and 240 characters.', 400);
      const now = Date.now();
      const result = await db.prepare('INSERT INTO posts (id, visitor, author, body, created) SELECT ?, ?, ?, ?, ? WHERE NOT EXISTS (SELECT 1 FROM posts WHERE visitor = ? AND created > ?)')
        .bind(crypto.randomUUID(), visitor, author, body, now, visitor, now - 45000).run();
      if (!result.meta.changes) return error('Give other fans a turn. You can post again in 45 seconds.', 429);
    } else {
      if (typeof data.liked !== 'boolean' || typeof data.id !== 'string') return error('Invalid reaction.', 400);
      if (!promptIds.includes(data.id) && !(uuid.test(data.id) && await db.prepare('SELECT id FROM posts WHERE id = ?').bind(data.id).first())) return error('Theory unavailable.', 404);
      const sql = data.liked ? 'INSERT OR IGNORE INTO reactions(visitor, post) VALUES (?, ?)' : 'DELETE FROM reactions WHERE visitor = ? AND post = ?';
      await db.prepare(sql).bind(visitor, data.id).run();
    }
  }
  return json(await snapshot(db, visitor), 200, cookie);
}
