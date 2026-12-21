// Pembatas permintaan sederhana untuk endpoint API (chat, chat-stream, tts).
// Hitungan disimpan di memori server, jadi ini perlindungan "secukupnya" terhadap
// spam dan perulangan tak sengaja, bukan pengaman mutlak. Nama berawalan _ supaya
// Vercel tidak menganggapnya sebagai endpoint.
const buckets = new Map();

export function clientIp(req) {
  const xf = String(req.headers["x-forwarded-for"] || "").split(",")[0].trim();
  return xf || String(req.headers["x-real-ip"] || "") || (req.socket && req.socket.remoteAddress) || "unknown";
}

// Permintaan dari situs lain (bukan dari aplikasimu sendiri) ditolak
function sameOrigin(req) {
  const origin = req.headers.origin;
  const hosts = [req.headers.host, req.headers["x-forwarded-host"]].filter(Boolean);
  if (origin) {
    try { return hosts.includes(new URL(origin).host); } catch (e) { return false; }
  }
  const site = req.headers["sec-fetch-site"];
  if (site) return site === "same-origin" || site === "none";
  return true; // tanpa petunjuk asal (mis. alat command-line): tetap lewat, tapi kena pembatas
}

// rules: [{ windowMs, max }, ...]. Mengembalikan true kalau boleh lanjut.
// Kalau false, jawaban error sudah dikirim, jadi handler tinggal return.
export function guard(req, res, name, rules) {
  if (!sameOrigin(req)) {
    res.status(403).json({ error: "Akses ditolak" });
    return false;
  }
  const now = Date.now();
  const key = name + ":" + clientIp(req);
  const longest = Math.max(...rules.map((r) => r.windowMs));
  const hits = (buckets.get(key) || []).filter((t) => now - t < longest);
  for (const r of rules) {
    const recent = hits.filter((t) => now - t < r.windowMs);
    if (recent.length >= r.max) {
      const wait = Math.max(1, Math.ceil((r.windowMs - (now - recent[0])) / 1000));
      res.setHeader("Retry-After", String(wait));
      buckets.set(key, hits);
      res.status(429).json({
        error: r.windowMs >= 3600000
          ? "Batas pemakaian harian tercapai. Coba lagi nanti ya."
          : "Terlalu banyak permintaan. Coba lagi sebentar ya.",
      });
      return false;
    }
  }
  hits.push(now);
  buckets.set(key, hits);
  if (buckets.size > 5000) {
    for (const [k, v] of buckets) {
      if (!v.length || now - v[v.length - 1] > 86400000) buckets.delete(k);
    }
  }
  return true;
}
