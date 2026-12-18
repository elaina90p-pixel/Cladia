module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  const key = process.env.SMALLEST_API_KEY, voice = process.env.SMALLEST_VOICE_ID;
  if (!key || !voice) return res.status(500).json({ error: 'Suara belum diatur' });
  let body = req.body;
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch (e) { body = {}; } }
  const text = String((body && body.text) || '').trim().slice(0, 900);
  if (!text) return res.status(400).json({ error: 'Teks kosong' });
  const payload = { text, voice_id: voice, model: process.env.SMALLEST_MODEL || 'lightning_v3.1', sample_rate: 24000, output_format: 'wav', speed: parseFloat(process.env.SMALLEST_SPEED) || 1.1 };
  if (process.env.SMALLEST_LANGUAGE) payload.language = process.env.SMALLEST_LANGUAGE;
  try {
    const r = await fetch('https://api.smallest.ai/waves/v1/tts', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json', Accept: 'audio/wav' },
      body: JSON.stringify(payload)
    });
    if (!r.ok) { console.error('tts status', r.status); return res.status(502).json({ error: 'Suara gagal dibuat' }); }
    const buf = Buffer.from(await r.arrayBuffer());
    res.setHeader('Content-Type', 'audio/wav');
    res.setHeader('Cache-Control', 'no-store');
    return res.status(200).send(buf);
  } catch (e) {
    console.error('tts error');
    return res.status(502).json({ error: 'Suara gagal dibuat' });
  }
};
