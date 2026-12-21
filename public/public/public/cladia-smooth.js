/* cladia-smooth.js - helper kelancaran Cladia (tanpa library) */
(function () {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const S = {};

  /* 1. Scroll halus ke bawah */
  S.scrollBottom = (box) =>
    box.scrollTo({ top: box.scrollHeight, behavior: reduce ? 'auto' : 'smooth' });

  /* 2. Tambah bubble langsung (optimistic UI) */
  S.addBubble = (box, text, who) => {
    const d = document.createElement('div');
    d.className = 'bubble ' + who;      // who: 'user' atau 'ai'
    d.textContent = text;
    box.appendChild(d);
    S.scrollBottom(box);
    return d;
  };

  /* 3. Indikator "mengetik..." - panggil hasilnya untuk menghapus */
  S.typing = (box) => {
    const d = document.createElement('div');
    d.className = 'bubble ai cl-typing';
    d.innerHTML = '<i></i><i></i><i></i>';
    box.appendChild(d);
    S.scrollBottom(box);
    return () => d.remove();
  };

  /* 4. Streamer: teks masuk sepotong-sepotong, tampil per kata dengan
        kecepatan stabil. Cocok untuk streaming asli maupun jawaban penuh. */
  S.makeStreamer = (el, box, wordsPerSec = 28) => {
    let queue = [], running = false, finished = false, last = 0, acc = 0;
    let onEnd = null;
    const tick = (t) => {
      if (!last) last = t;
      acc += ((t - last) / 1000) * wordsPerSec;
      last = t;
      // kalau antrean menumpuk, percepat sedikit supaya tidak tertinggal
      const boost = queue.length > 40 ? 2 : 1;
      let n = Math.floor(acc) * boost;
      if (n > 0) {
        acc = 0;
        el.textContent += queue.splice(0, n).join('');
        if (box) S.scrollBottom(box);
      }
      if (queue.length || !finished) requestAnimationFrame(tick);
      else { running = false; onEnd && onEnd(); }
    };
    return {
      push(text) {
        queue.push(...text.split(/(\s+)/).filter(Boolean));
        if (!running) { running = true; last = 0; requestAnimationFrame(tick); }
      },
      done() { finished = true; if (!running) onEnd && onEnd(); },
      finished: () => new Promise((r) => { onEnd = r; if (finished && !running) r(); }),
    };
  };

  /* 5. Baca streaming dari fetch (teks biasa) ke streamer.
        Pakai: const res = await fetch('/api/chat', {...});
               await Cladia.readStream(res, streamer); */
  S.readStream = async (res, streamer) => {
    const reader = res.body.getReader();
    const dec = new TextDecoder();
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      streamer.push(dec.decode(value, { stream: true }));
    }
    streamer.done();
  };

  /* 6. Pindah layar halus: <section class="screen" id="beranda"> dst. */
  S.show = (id) => {
    document.querySelectorAll('.screen').forEach((s) => s.classList.remove('active'));
    const t = document.getElementById(id);
    if (t) t.classList.add('active');
  };

  /* 7. Cache stale-while-revalidate: tampil instan dari cache,
        lalu diperbarui diam-diam dari server (mis. Supabase). */
  S.cached = async (key, fetcher, onData) => {
    try {
      const old = localStorage.getItem('cl_' + key);
      if (old) onData(JSON.parse(old));
    } catch (e) {}
    try {
      const fresh = await fetcher();
      localStorage.setItem('cl_' + key, JSON.stringify(fresh));
      onData(fresh);
    } catch (e) { console.warn('cache refresh gagal', e); }
  };

  /* 8. Untuk suara: pecah jawaban per kalimat supaya kalimat pertama
        bisa diputar duluan sementara yang lain diproses. */
  S.splitSentences = (text) =>
    (text.match(/[^.!?\n]+[.!?]*\s*/g) || [text]).map((s) => s.trim()).filter(Boolean);

  /* Pemutar antrean suara: kirim fungsi speak(kalimat) -> Promise */
  S.speakQueue = async (text, speak) => {
    for (const kalimat of S.splitSentences(text)) await speak(kalimat);
  };

  window.Cladia = Object.assign(window.Cladia || {}, S);
})();

/* ===== CONTOH PEMAKAIAN =====
const box = document.querySelector('#chat');

async function kirim(teks) {
  Cladia.addBubble(box, teks, 'user');          // muncul langsung
  const stopTyping = Cladia.typing(box);        // titik-titik mengetik

  const res = await fetch('/api/chat', { method: 'POST',
    headers: {'Content-Type':'application/json'},
    body: JSON.stringify({ pesan: teks }) });

  stopTyping();
  const bubble = Cladia.addBubble(box, '', 'ai');
  const st = Cladia.makeStreamer(bubble, box);
  await Cladia.readStream(res, st);             // tampil per kata, halus
}
*/
