/* Cladia v1.10 (perilaku). Taruh di root repo; dimuat di bawah, setelah notif.js */
(function () {
  try {
    var KEY = 'cl-lite', R = document.documentElement;
    function ld(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
    function sv(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }

    /* Mode hemat: otomatis nyala di HP spek rendah */
    var lowEnd = (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 4;
    var lite = ld(KEY) === null ? lowEnd : ld(KEY) === '1';
    R.classList.toggle('lite', lite);

    /* Jeda latar saat aplikasi ditinggalkan */
    document.addEventListener('visibilitychange', function () { R.classList.toggle('cl-hid', document.hidden); });

    /* Label versi */
    var sm = document.querySelector('.brand small');
    if (sm) sm.textContent = 'v1.10 · Aurora Intelligence Engine';
    var ab = document.querySelector('#sp_about .about');
    if (ab) ab.textContent += ' Versi 1.10, Aurora Intelligence Engine.';

    /* Saklar Mode hemat di Pengaturan > Tampilan */
    var pg = document.getElementById('sp_theme');
    if (pg) {
      var row = document.createElement('div');
      row.className = 'swrow';
      row.style.marginTop = '14px';
      var sp = document.createElement('span');
      sp.textContent = 'Mode hemat (tanpa animasi)';
      var tg = document.createElement('button');
      tg.className = 'tog';
      tg.setAttribute('role', 'switch');
      tg.setAttribute('aria-label', 'Mode hemat');
      var paint = function () {
        tg.classList.toggle('on', lite);
        tg.setAttribute('aria-checked', lite ? 'true' : 'false');
        R.classList.toggle('lite', lite);
      };
      tg.onclick = function () { lite = !lite; sv(KEY, lite ? '1' : '0'); paint(); };
      row.appendChild(sp);
      row.appendChild(tg);
      pg.appendChild(row);
      var tip = document.createElement('p');
      tip.className = 'about';
      tip.style.marginTop = '8px';
      tip.textContent = 'Nyala otomatis di HP berspek rendah. Matikan kalau ingin semua animasi.';
      pg.appendChild(tip);
      paint();
    }

    /* Balasan streaming: gambar ulang tiap ~90 ms, lebih ringan untuk jawaban panjang */
    window.streamChat = async function (payload, bubble) {
      var r = await fetch('/api/chat-stream', { method: 'POST', headers: { 'content-type': 'application/json' }, body: payload });
      if (!r.ok || !r.body) throw new Error('stream');
      var reader = r.body.getReader(), dec = new TextDecoder();
      var target = '', shown = 0, finished = false, raf = 0, last = 0;
      var paintText = function () {
        var near = log.scrollHeight - log.scrollTop - log.clientHeight < 140;
        bubble.innerHTML = md(fixPartial(target.slice(0, shown)));
        if (near) log.scrollTop = log.scrollHeight;
      };
      var typed = new Promise(function (ok) {
        var tick = function (ts) {
          var back = target.length - shown;
          if (back > 0) {
            shown = Math.min(target.length, shown + Math.max(2, Math.ceil(back / 10)));
            if (ts - last > 90 || shown >= target.length) { paintText(); last = ts; }
          }
          if (finished && shown >= target.length) { ok(); return; }
          raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick);
      });
      for (;;) {
        var chunk = await reader.read();
        if (chunk.done) break;
        target += dec.decode(chunk.value, { stream: true });
      }
      target += dec.decode();
      finished = true;
      await Promise.race([typed, new Promise(function (ok) { setTimeout(ok, 6000); })]);
      cancelAnimationFrame(raf);
      return target.trim();
    };
  } catch (e) {}
})();
