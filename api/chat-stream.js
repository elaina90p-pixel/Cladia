import { buildContents, buildSystem } from "./_prompt.js";
import { guard } from "./_limit.js";

const URL =
  "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:streamGenerateContent?alt=sse";

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Sama seperti /api/chat, tapi jawabannya dikirim sedikit demi sedikit (teks biasa)
export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }
  if (!guard(req, res, "chat-stream", [{ windowMs: 60000, max: 20 }, { windowMs: 86400000, max: 600 }])) return;

  try {
    if (!process.env.GEMINI_API_KEY) {
      return res.status(500).json({ error: "GEMINI_API_KEY belum diatur" });
    }

    const b = req.body || {};
    if (!Array.isArray(b.messages) || !b.messages.length) {
      return res.status(400).json({ error: "Pesan kosong" });
    }
    if (b.messages.length > 80) {
      return res.status(400).json({ error: "Terlalu banyak pesan" });
    }

    const body = JSON.stringify({
      systemInstruction: { parts: [{ text: buildSystem(b) }] },
      contents: buildContents(b.messages),
    });

    let r;
    for (let i = 0; i < 3; i++) {
      r = await fetch(URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": process.env.GEMINI_API_KEY,
        },
        body,
      });
      if (r.ok || (r.status !== 503 && r.status !== 429)) break;
      await sleep(1000 * (i + 1));
    }

    if (!r.ok || !r.body) {
      const d = await r.json().catch(() => ({}));
      console.error(JSON.stringify(d));
      return res
        .status(500)
        .json({ error: "Gemini error: " + (d.error?.message || "unknown") });
    }

    res.statusCode = 200;
    res.setHeader("Content-Type", "text/plain; charset=utf-8");
    res.setHeader("Cache-Control", "no-cache, no-transform");
    res.setHeader("X-Accel-Buffering", "no");

    const reader = r.body.getReader();
    const dec = new TextDecoder();
    let buf = "";
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      buf += dec.decode(value, { stream: true });
      let i;
      while ((i = buf.indexOf("\n")) >= 0) {
        const line = buf.slice(0, i).trim();
        buf = buf.slice(i + 1);
        if (!line.startsWith("data:")) continue;
        try {
          const j = JSON.parse(line.slice(5));
          const t = (j.candidates?.[0]?.content?.parts || [])
            .map((p) => p.text || "")
            .join("");
          if (t) res.write(t);
        } catch (e) {}
      }
    }
    res.end();
  } catch (e) {
    console.error(e);
    if (!res.headersSent) {
      res.status(500).json({ error: "Server error: " + e.message });
    } else {
      res.end();
    }
  }
}
