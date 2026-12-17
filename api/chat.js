const STYLES = {
  santai: "Gaya bicaramu santai dan ramah, seperti teman ngobrol.",
  imut: "Gaya bicaramu imut, ceria, dan manis, boleh pakai emoji sesekali.",
  sarkas: "Gaya bicaramu sarkas ringan dan jenaka, tapi tetap membantu dan tidak menyakiti.",
  kalem: "Gaya bicaramu kalem, tenang, dan lembut.",
};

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

    const { messages, style } = req.body;

    const contents = messages.map((m) => ({
      role: m.role === "assistant" ? "model" : "user",
      parts: [{ text: m.content }],
    }));

    const system =
      "Kamu Cladia, asisten AI yang ramah. Jawab dalam bahasa Indonesia. " +
      (STYLES[style] || STYLES.santai);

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
