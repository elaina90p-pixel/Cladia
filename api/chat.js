
import { buildContents, buildSystem } from "./_prompt.js";

const URL =
  "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent";

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    if (!process.env.GEMINI_API_KEY) {
      return res.status(500).json({ error: "GEMINI_API_KEY belum diatur" });
    }

    const b = req.body || {};
    if (!Array.isArray(b.messages) || !b.messages.length) {
      return res.status(400).json({ error: "Pesan kosong" });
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

// Jenis lampiran yang diterima (dikirim dari tombol + di tampilan)
const ALLOWED = ["image/jpeg", "image/png", "image/webp", "audio/wav"];
const MAX_FILES = 12;
const MAX_FILE_CHARS = 4000000;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Waktu sekarang (dari jam server) dalam zona waktu pengguna
function nowText(tz) {
  let zone = "Asia/Jakarta";
  try {
    if (typeof tz === "string" && tz) {
      new Intl.DateTimeFormat("id-ID", { timeZone: tz });
      zone = tz;
    }
  } catch (e) {}
  const d = new Date();
  const tgl = new Intl.DateTimeFormat("id-ID", {
    timeZone: zone, weekday: "long", day: "numeric", month: "long", year: "numeric",
  }).format(d);
  const jam = new Intl.DateTimeFormat("id-ID", {
    timeZone: zone, hour: "2-digit", minute: "2-digit", hour12: false,
  }).format(d).replace(":", ".");
  return tgl + ", pukul " + jam + " (" + zone + ")";
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    if (!process.env.GEMINI_API_KEY) {
      return res.status(500).json({ error: "GEMINI_API_KEY belum diatur" });
    }

    const { messages, style, tz, len, tone } = req.body || {};
    if (!Array.isArray(messages) || !messages.length) {
      return res.status(400).json({ error: "Pesan kosong" });
    }

    const contents = messages.map((m) => {
      const parts = [{ text: String(m.content || "") }];
      if (m.role !== "assistant" && Array.isArray(m.files)) {
        for (const f of m.files.slice(0, MAX_FILES)) {
          if (
            f &&
            ALLOWED.includes(f.mime) &&
            typeof f.data === "string" &&
            f.data.length < MAX_FILE_CHARS
          ) {
            parts.push({ inlineData: { mimeType: f.mime, data: f.data } });
          }
        }
      }
      return { role: m.role === "assistant" ? "model" : "user", parts };
    });

    const system =
      "Kamu Cladia, asisten AI yang ramah. Jawab dalam bahasa Indonesia. " +
      RULES + " " +
      (STYLES[style] || STYLES.santai) + " " +
      (LENGTHS[len] || LENGTHS.balanced) +
      (TONES[tone] ? " " + TONES[tone] : "") +
      " Waktu sekarang: " + nowText(tz) + ". Pakai ini kalau ditanya soal jam, tanggal, atau hari, dan jangan menebak waktu dari hal lain.";

    const body = JSON.stringify({
      systemInstruction: { parts: [{ text: system }] },
      contents,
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
