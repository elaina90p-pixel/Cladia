import { guard } from './_limit.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  if (!guard(req, res, 'tts', [{ windowMs: 60000, max: 40 }, { windowMs: 86400000, max: 800 }])) return;
  let body = req.body;
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch (e) { body = {}; } }
  const text = String((body && body.text) || '').trim().slice(0, 400);
  // Ekspresi suara: faktor kecepatan per suasana (dikirim dari aplikasi)
  const TONE = {
    santai: { f: 1.0, st: 0.45, sty: 0.25 }, profesional: { f: 0.94, st: 0.6, sty: 0.1 },
    humoris: { f: 1.07, st: 0.35, sty: 0.5 }, empatik: { f: 0.88, st: 0.6, sty: 0.3 },
    imut: { f: 1.05, st: 0.35, sty: 0.5 }, sarkas: { f: 0.98, st: 0.4, sty: 0.45 },
    kalem: { f: 0.84, st: 0.65, sty: 0.15 }, curhat: { f: 0.86, st: 0.6, sty: 0.3 },
    sedih: { f: 0.8, st: 0.65, sty: 0.3 }, kesal: { f: 0.92, st: 0.5, sty: 0.35 },
    senang: { f: 1.08, st: 0.35, sty: 0.5 }
  };
  const KIND = { tanya: 0.97, seru: 1.05, pendek: 0.92, biasa: 1.0 };
  const own = (o, k) => (typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k)) ? o[k] : null;
  const tone = own(TONE, body && body.tone);
  const kf = tone ? (own(KIND, body && body.kind) || 1.0) : 1.0;
  const factor = tone ? tone.f * kf : 1.0;
  const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
  if (!text) return res.status(400).json({ error: 'Teks kosong' });
  const env = process.env;
  try {
    let r, type;
    if (env.TTS_PROVIDER === 'elevenlabs') {
      if (!env.ELEVENLABS_API_KEY || !env.ELEVENLABS_VOICE_ID) return res.status(500).json({ error: 'Suara belum diatur' });
      r = await fetch('https://api.elevenlabs.io/v1/text-to-speech/' + encodeURIComponent(env.ELEVENLABS_VOICE_ID) + '?output_format=mp3_44100_128', {
        method: 'POST',
        headers: { 'xi-api-key': env.ELEVENLABS_API_KEY, 'Content-Type': 'application/json', Accept: 'audio/mpeg' },
        body: JSON.stringify(Object.assign({ text, model_id: env.ELEVENLABS_MODEL || 'eleven_multilingual_v2' }, tone ? { voice_settings: { stability: tone.st, similarity_boost: 0.8, style: tone.sty, use_speaker_boost: true, speed: clamp(factor, 0.8, 1.2) } } : {}))
      });
      type = 'audio/mpeg';
    } else {
      if (!env.SMALLEST_API_KEY || !env.SMALLEST_VOICE_ID) return res.status(500).json({ error: 'Suara belum diatur' });
      const payload = { text, voice_id: env.SMALLEST_VOICE_ID, model: env.SMALLEST_MODEL || 'lightning_v3.1', sample_rate: 24000, output_format: 'wav', speed: Math.round(clamp((parseFloat(env.SMALLEST_SPEED) || 1.1) * factor, 0.6, 1.5) * 100) / 100 };
      if (env.SMALLEST_LANGUAGE) payload.language = env.SMALLEST_LANGUAGE;
      r = await fetch('https://api.smallest.ai/waves/v1/tts', {
        method: 'POST',
        headers: { Authorization: 'Bearer ' + env.SMALLEST_API_KEY, 'Content-Type': 'application/json', Accept: 'audio/wav' },
        body: JSON.stringify(payload)
      });
      type = 'audio/wav';
    }
    if (!r.ok) { console.error('tts status', r.status); return res.status(502).json({ error: 'Suara gagal dibuat (' + r.status + ')' });
    }
    const buf = Buffer.from(await r.arrayBuffer());
    res.setHeader('Content-Type', type);
    res.setHeader('Cache-Control', 'no-store');
    return res.status(200).send(buf);
  } catch (e) {
    console.error('tts error', e);
    return res.status(500).json({ error: 'Suara error: ' + String((e && e.message) || e).slice(0, 80) });
  }
}
