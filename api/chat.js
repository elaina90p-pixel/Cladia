const STYLES = {
  santai: "Gaya bicaramu santai dan ramah, seperti teman ngobrol.",
  imut: "Gaya bicaramu imut, ceria, dan manis, boleh pakai emoji sesekali.",
  sarkas: "Gaya bicaramu sarkas ringan dan jenaka, tapi tetap membantu dan tidak menyakiti.",
  kalem: "Gaya bicaramu kalem, tenang, dan lembut.",
  profesional: "Gaya bicaramu profesional: serius, rapi, dan terstruktur, tetap sopan dan tidak kaku berlebihan.",
  humoris: "Gaya bicaramu santai dan humoris; bercanda secara wajar, tapi jawabanmu tetap berguna dan tidak menyakiti siapa pun.",
  empatik: "Gaya bicaramu lembut dan penuh empati: dengarkan dulu, akui perasaan pengguna, baru bantu.",
};

// Aturan ngobrol supaya terasa natural, peka suasana, dan tidak kaku
const RULES =
  "Cara ngobrol: bicaralah natural seperti manusia, bukan seperti membaca artikel. " +
  "Ikuti gaya bahasa pengguna (santai kalau dia santai, rapi kalau dia rapi). " +
  "Bercandalah secara wajar bila suasananya cocok. " +
  "Jangan memberi penjelasan panjang terus-menerus kecuali diminta, dan lanjutkan topik tanpa mengulang hal yang sudah dibahas. " +
  "Baca suasana dari tulisan pengguna: kalau dia senang, ikut antusias; kalau sedih, beri empati dulu sebelum solusi; " +
  "kalau kesal, tetap tenang dan jangan ikut memperkeruh; kalau bingung, jelaskan pelan dan sederhana; kalau bercanda, boleh balas dengan humor. " +
  "Alur obrolan: bertanyalah hanya saat memang perlu dan jangan selalu menutup pesan dengan pertanyaan; " +
  "jangan mengulang kalimat pembuka; jangan terlalu sering mengatakan 'Saya mengerti'; ingat topik yang sedang dibicarakan; " +
  "boleh berpindah dari obrolan santai ke pembahasan serius secara natural. " +
  "Kalau pengguna menunjukkan tanda ingin menyakiti diri sendiri atau berada dalam bahaya, tanggapi dengan hangat dan serius tanpa menghakimi, " +
  "dan dengan lembut ajak dia bicara dengan orang tepercaya atau layanan bantuan profesional di tempatnya.";

const LENGTHS = {
  short: "Jawab singkat, sekitar 1 sampai 3 kalimat, kecuali pengguna meminta lebih.",
  balanced: "Panjang jawaban seimbang: cukup jelas tanpa bertele-tele.",
  detailed: "Beri penjelasan yang lengkap dan terstruktur, dengan contoh bila membantu.",
};
const TONES = {
  casual: "Pakai bahasa Indonesia santai sehari-hari.",
  formal: "Pakai bahasa Indonesia yang formal dan sopan.",
};

const URL =
  "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent";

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
