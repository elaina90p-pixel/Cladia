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
    const { action, owner } = req.body || {};
    if (!owner || typeof owner !== "string" || owner.length < 20) {
      return res.status(400).json({ error: "owner tidak valid" });
    }
    const o = encodeURIComponent(owner);

    if (action === "save") {
      const { conversationId, title, messages } = req.body;
      let id = conversationId;
      if (!id) {
        const c = await db("/conversations", {
          method: "POST",
          headers: { Prefer: "return=representation" },
          body: JSON.stringify({
            owner,
            title: String(title || "Obrolan baru").slice(0, 80),
          }),
        });
        id = c[0].id;
      } else {
        await db(`/conversations?id=eq.${id}&owner=eq.${o}`, {
          method: "PATCH",
          body: JSON.stringify({ updated_at: new Date().toISOString() }),
        });
      }
      const rows = (messages || []).slice(0, 4).map((m) => ({
        conversation_id: id,
        owner,
        role: m.role === "assistant" ? "assistant" : "user",
        content: String(m.content || "").slice(0, 8000),
      }));
      if (rows.length) {
        await db("/messages", { method: "POST", body: JSON.stringify(rows) });
      }
      return res.status(200).json({ conversationId: id });
    }

    if (action === "search") {
      const { q = "", from, to, limit = 20 } = req.body;
      let p =
        "/messages?select=id,role,content,crea
