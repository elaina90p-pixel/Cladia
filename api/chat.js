const STYLES = {
  santai: "Gaya bicaramu santai dan ramah, seperti teman ngobrol.",
  imut: "Gaya bicaramu imut, ceria, dan manis, boleh pakai emoji sesekali.",
  sarkas: "Gaya bicaramu sarkas ringan dan jenaka, tapi tetap membantu dan tidak menyakiti.",
  kalem: "Gaya bicaramu kalem, tenang, dan lembut.",
};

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

    const r = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": process.env.GEMINI_API_KEY,
        },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: system }] },
          contents,
        }),
      }
    );

    const data = await r.json();
    if (!r.ok) {
      console.error(JSON.stringify(data));
      return res.status(500).json({ error: "Gemini error: " + (data.error?.message || "unknown") });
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
