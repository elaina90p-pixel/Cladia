export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const { messages } = req.body;

    const contents = messages.map((m) => ({
      role: m.role === "assistant" ? "model" : "user",
      parts: [{ text: m.content }],
    }));

    const r = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": process.env.GEMINI_API_KEY,
        },
        body: JSON.stringify({
          systemInstruction: {
            parts: [{ text: "Kamu Cladia, asisten AI yang ramah dan santai. Jawab dalam bahasa Indonesia." }],
          },
          contents,
        }),
      }
    );

    const data = await r.json();
    if (!r.ok) {
      console.error(data);
      return res.status(500).json({ error: "API error" });
    }

    const reply = data.candidates?.[0]?.content?.parts?.[0]?.text || "";
    res.status(200).json({ reply });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "Server error" });
  }
}
