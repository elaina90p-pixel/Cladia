 export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    if (!process.env.GEMINI_API_KEY) {
      return res.status(200).json({ reply: "DEBUG: GEMINI_API_KEY tidak terbaca" });
    }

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
      return res.status(200).json({ reply: "DEBUG: " + JSON.stringify(data) });
    }

    const reply = data.candidates?.[0]?.content?.parts?.[0]?.text || "DEBUG: balasan kosong " + JSON.stringify(data);
    res.status(200).json({ reply });
  } catch (e) {
    res.status(200).json({ reply: "DEBUG: " + e.message });
  }
 }
