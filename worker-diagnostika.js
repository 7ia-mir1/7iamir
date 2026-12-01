export async function handleDiagnostikaRequest(request, env) {
    const url = new URL(request.url);
    if (!url.pathname.startsWith('/api/diagnostika')) return null;

    const json = (data, status = 200) => new Response(JSON.stringify(data), {
        status,
        headers: { 'Content-Type': 'application/json; charset=utf-8' }
    });

    await env.DB.prepare(`
        CREATE TABLE IF NOT EXISTS diagnostika_config (
            key TEXT PRIMARY KEY,
            val TEXT NOT NULL,
            updated_at TEXT DEFAULT CURRENT_TIMESTAMP
        )
    `).run();

    await env.DB.prepare(`
        CREATE TABLE IF NOT EXISTS diagnostika_archive (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id TEXT NOT NULL,
            viewer_role TEXT NOT NULL,
            person1_label TEXT NOT NULL,
            person2_label TEXT NOT NULL,
            report_html TEXT NOT NULL,
            meta_json TEXT,
            created_at TEXT DEFAULT (datetime('now', 'localtime'))
        )
    `).run();

    if (url.pathname === '/api/diagnostika/config' && request.method === 'GET') {
        const { results } = await env.DB.prepare('SELECT key, val FROM diagnostika_config').all();
        const cfg = {};
        for (const r of (results || [])) {
            try { cfg[r.key] = JSON.parse(r.val); } catch { cfg[r.key] = r.val; }
        }
        return json({ ok: true, config: cfg });
    }

    if (url.pathname === '/api/diagnostika/config' && request.method === 'POST') {
        const body = await request.json();
        const entries = Object.entries(body.config || {});
        for (const [k, v] of entries) {
            await env.DB.prepare(`
                INSERT INTO diagnostika_config (key, val, updated_at)
                VALUES (?, ?, CURRENT_TIMESTAMP)
                ON CONFLICT(key) DO UPDATE SET val = excluded.val, updated_at = CURRENT_TIMESTAMP
            `).bind(k, JSON.stringify(v)).run();
        }
        return json({ ok: true });
    }

    if (url.pathname === '/api/diagnostika/archive' && request.method === 'POST') {
        const body = await request.json();
        const userId = String(body.user_id || '').trim();
        if (!userId) return json({ ok: false, error: 'Не указан пользователь' }, 400);

        await env.DB.prepare(`
            INSERT INTO diagnostika_archive (user_id, viewer_role, person1_label, person2_label, report_html, meta_json)
            VALUES (?, ?, ?, ?, ?, ?)
        `).bind(
            userId,
            String(body.viewer_role || ''),
            String(body.person1_label || ''),
            String(body.person2_label || ''),
            String(body.report_html || ''),
            JSON.stringify(body.meta || {})
        ).run();

        return json({ ok: true });
    }

    if (url.pathname === '/api/diagnostika/archive' && request.method === 'GET') {
        const userId = String(url.searchParams.get('user_id') || '').trim();
        if (!userId) return json({ ok: true, items: [] });

        const { results } = await env.DB.prepare(`
            SELECT id, viewer_role, person1_label, person2_label, report_html, meta_json, created_at
            FROM diagnostika_archive
            WHERE user_id = ?
            ORDER BY id DESC
        `).bind(userId).all();

        return json({ ok: true, items: results || [] });
    }

    return json({ ok: false, error: 'Неизвестный маршрут диагностики' }, 404);
}