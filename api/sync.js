const BASE = process.env.SUPABASE_URL + "/rest/v1";
const H = {
  apikey: process.env.SUPABASE_SECRET_KEY,
  "Content-Type": "application/json",
};

async function db(path, opts = {}) {
  const r = await fetch(BASE + path, {
    ...opts,
    headers: { ...H, ...(opts.headers || {}) },
  });
  const t = await r.text();
  if (!r.ok) throw new Error(t);
  return t ? JSON.parse(t) : null;
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }
  try {
    const { action, owner, chats } = req.body || {};
    if (!owner || typeof owner !== "string" || owner.length < 20 || owner.length > 100) {
      return res.status(400).json({ error: "kode tidak valid" });
    }

    if (action === "push") {
      if (!Array.isArray(chats) || chats.length > 10) {
        return res.status(400).json({ error: "data tidak valid" });
      }
      const rows = chats
        .map((c) => ({
          owner,
          chat_id: String(c.chat_id || "").slice(0, 64),
          title: String(c.title || "").slice(0, 200),
          ts: Number(c.ts) || 0,
          msgs: c.deleted
            ? null
            : (Array.isArray(c.msgs) ? c.msgs : []).slice(-200).map((m) => ({
                role: m.role === "assistant" ? "assistant" : "user",
                content: String(m.content || "").slice(0, 8000),
              })),
          deleted: !!c.deleted,
          updated_at: new Date().toISOString(),
        }))
        .filter((r) => r.chat_id);
      if (rows.length) {
        await db("/chat_sync?on_conflict=owner,chat_id", {
          method: "POST",
          headers: { Prefer: "resolution=merge-duplicates" },
          body: JSON.stringify(rows),
        });
      }
      return res.status(200).json({ ok: true });
    }

    if (action === "pull") {
      const rows = await db(
        `/chat_sync?owner=eq.${encodeURIComponent(owner)}` +
          "&select=chat_id,title,ts,msgs,deleted&order=ts.desc&limit=100"
      );
      return res.status(200).json({ chats: rows || [] });
    } 

    return res.status(400).json({ error: "action tidak dikenal" });
  } catch (e) {console.error(e);
        return res.status(500).json({ error: String(e.message).slice(0, 70) });
  }
}
