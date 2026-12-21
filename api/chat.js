import { buildContents, buildSystem } from "./_prompt.js";
import { guard } from "./_limit.js";

const URL =
  "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent";

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }
  if (!guard(req, res, "chat", [{ windowMs: 60000, max: 20 }, { windowMs: 86400000, max: 600 }])) return;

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

    let r, data;
    for (let i = 0; i < 3; i++) {
      r = await fetch(URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": process.env.GEMINI_API_KEY,
        },
        body,
      });
      data = await r.json();
      if (r.ok || (r.status !== 503 && r.status !== 429)) break;
      await sleep(1000 * (i + 1));
    }

    if (!r.ok) {
      console.error(JSON.stringify(data));
      return res
        .status(500)
        .json({ error: "Gemini error: " + (data.error?.message || "unknown") });
    }

    const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) {
      return res.status(500).json({ error: "Balasan kosong dari Gemini" });
    }

    res.status(200).json({ text });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "Server error: " + e.message });
  }
}
