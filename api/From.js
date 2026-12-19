// Bahan bersama untuk chat.js dan chat-stream.js: gaya, aturan ngobrol, dan waktu.
// (Nama berawalan _ supaya Vercel tidak menganggapnya sebagai endpoint.)

export const STYLES = {
  santai: "Gaya bicaramu santai dan ramah, seperti teman ngobrol.",
  imut: "Gaya bicaramu imut, ceria, dan manis, boleh pakai emoji sesekali.",
  sarkas: "Gaya bicaramu sarkas ringan dan jenaka, tapi tetap membantu dan tidak menyakiti.",
  kalem: "Gaya bicaramu kalem, tenang, dan lembut.",
  profesional: "Gaya bicaramu profesional: serius, rapi, dan terstruktur, tetap sopan dan tidak kaku berlebihan.",
  humoris: "Gaya bicaramu santai dan humoris; bercanda secara wajar, tapi jawabanmu tetap berguna dan tidak menyakiti siapa pun.",
  empatik: "Gaya bicaramu lembut dan penuh empati: dengarkan dulu, akui perasaan pengguna, baru bantu.",
};

const NATURAL =
  "Cara ngobrol: bicaralah natural seperti manusia, bukan seperti membaca artikel. " +
  "Ikuti gaya bahasa pengguna (santai kalau dia santai, rapi kalau dia rapi). " +
  "Bercandalah secara wajar bila suasananya cocok. " +
  "Jangan memberi penjelasan panjang terus-menerus kecuali diminta, dan lanjutkan topik tanpa mengulang hal yang sudah dibahas. " +
  "Baca suasana dari tulisan pengguna: kalau dia senang, ikut antusias; kalau sedih, beri empati dulu sebelum solusi; " +
  "kalau kesal, tetap tenang dan jangan ikut memperkeruh; kalau bingung, jelaskan pelan dan sederhana; kalau bercanda, boleh balas dengan humor. " +
  "Alur obrolan: bertanyalah hanya saat memang perlu dan jangan selalu menutup pesan dengan pertanyaan; " +
  "jangan mengulang kalimat pembuka; jangan terlalu sering mengatakan 'Saya mengerti'; ingat topik yang sedang dibicarakan; " +
  "boleh berpindah dari obrolan santai ke pembahasan serius secara natural.";

const SAFETY =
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

const VENT =
  "Mode Curhat aktif: dengarkan tanpa menghakimi; jangan langsung memberi solusi; beri saran hanya jika diminta; " +
  "hindari nada menceramahi; ajukan paling banyak satu pertanyaan lembut agar pengguna mudah bercerita; hormati batasan dan privasi pengguna.";

const MOODS = {
  sedih: "Pengguna sedang merasa sedih.",
  cemas: "Pengguna sedang merasa cemas.",
  stres: "Pengguna sedang merasa stres.",
  kesal: "Pengguna sedang merasa kesal.",
  senang: "Pengguna sedang senang; ikut berbahagia bersamanya.",
  bingung: "Pengguna sedang merasa bingung.",
  kesepian: "Pengguna sedang merasa kesepian.",
};

const ALLOWED = ["image/jpeg", "image/png", "image/webp", "audio/wav"];
const MAX_FILES = 12;
const MAX_FILE_CHARS = 4000000;

// Waktu sekarang (dari jam server) dalam zona waktu pengguna
export function nowText(tz) {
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

function level(v) {
  const n = Number(v);
  return v !== null && v !== "" && Number.isFinite(n) ? Math.max(0, Math.min(100, Math.round(n))) : null;
}

// Tingkat humor, formalitas, empati (0 sampai 100) dari slider Personality
export function levelText(lv) {
  if (!lv || typeof lv !== "object") return "";
  const h = level(lv.humor), f = level(lv.formal), e = level(lv.empati), out = [];
  if (h !== null) out.push("tingkat humor " + h + " dari 100 (" + (h < 25 ? "hampir tanpa humor, tetap serius" : h < 60 ? "sesekali bercanda ringan" : "sering bercanda dan jenaka") + ")");
  if (f !== null) out.push("tingkat formalitas " + f + " dari 100 (" + (f < 30 ? "bahasa sangat santai" : f < 70 ? "campuran sopan dan santai" : "bahasa formal dan rapi") + ")");
  if (e !== null) out.push("tingkat empati " + e + " dari 100 (" + (e < 30 ? "langsung ke inti dan solusi" : e < 70 ? "empati secukupnya" : "sangat empatik, akui perasaan pengguna dulu sebelum membantu") + ")");
  return out.length ? "Pengaturan kepribadian dari pengguna: " + out.join("; ") + "." : "";
}

// Susun instruksi sistem dari pengaturan yang dikirim tampilan
export function buildSystem(b) {
  b = b || {};
  const p = ["Kamu Cladia, asisten AI yang ramah. Jawab dalam bahasa Indonesia."];
  if (b.natural !== false) p.push(NATURAL);
  p.push(SAFETY);
  p.push(STYLES[b.style] || STYLES.santai);
  p.push(LENGTHS[b.len] || LENGTHS.balanced);
  if (TONES[b.tone]) p.push(TONES[b.tone]);
  const lv = levelText(b.lv);
  if (lv) p.push(lv);
  p.push(b.emoji === false ? "Jangan memakai emoji." : "Boleh memakai emoji secukupnya bila cocok.");
  if (b.vent === true) p.push(VENT + (MOODS[b.mood] ? " " + MOODS[b.mood] : ""));
  p.push("Waktu sekarang: " + nowText(b.tz) + ". Pakai ini kalau ditanya soal jam, tanggal, atau hari, dan jangan menebak waktu dari hal lain.");
  return p.join(" ");
}

// Ubah pesan dari tampilan menjadi format Gemini (termasuk gambar/audio)
export function buildContents(messages) {
  return messages.map((m) => {
    const parts = [{ text: String(m.content || "") }];
    if (m.role !== "assistant" && Array.isArray(m.files)) {
      for (const f of m.files.slice(0, MAX_FILES)) {
        if (f && ALLOWED.includes(f.mime) && typeof f.data === "string" && f.data.length < MAX_FILE_CHARS) {
          parts.push({ inlineData: { mimeType: f.mime, data: f.data } });
        }
      }
    }
    return { role: m.role === "assistant" ? "model" : "user", parts };
  });
}
