/* Cladia v1.10: tambalan tampilan luar angkasa + performa. Taruh di root repo, sejajar dengan notif.js */
(function () {
  try {
    var KEY = 'cl-lite', R = document.documentElement;
    function ld(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
    function sv(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }

    /* Mode hemat: otomatis nyala di HP spek rendah, bisa diubah di Pengaturan > Tampilan */
    var lowEnd = (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 4;
    var lite = ld(KEY) === null ? lowEnd : ld(KEY) === '1';
    R.classList.toggle('lite', lite);

    var css = [
      /* Aurora versi ringan: tanpa gradien fixed, tanpa kedip terus-menerus, tanpa blur */
      ':root[data-theme="aurora"] body{background:radial-gradient(800px 460px at 50% 118%,rgba(124,58,237,.6),transparent 65%),radial-gradient(600px 360px at 50% -10%,rgba(99,102,241,.22),transparent 60%),#07051a;background-attachment:scroll}',
      ':root[data-theme="aurora"] body::before{animation:none;opacity:.8}',
      ':root[data-theme="aurora"] .comp,:root[data-theme="aurora"] #drawer{-webkit-backdrop-filter:none;backdrop-filter:none}',
      ':root[data-theme="aurora"] .comp{background:rgba(24,16,72,.82)}',
      ':root[data-theme="aurora"] #drawer{background:rgba(12,8,38,.97)}',
      /* Gaya rancangan Astra: bola kosmik, gelembung ungu, kartu jawaban gelap */
      '.orb{display:none}',
      ':root[data-theme="aurora"] .orb{display:block;width:120px;height:120px;border-radius:50%;margin:4px auto 16px;background:radial-gradient(circle at 32% 28%,rgba(255,255,255,.95) 0,rgba(255,255,255,0) 18%),radial-gradient(circle at 70% 78%,rgba(56,189,248,.9),transparent 55%),conic-gradient(from 210deg,#f0abfc,#a78bfa,#60a5fa,#c4b5fd,#f0abfc);box-shadow:0 0 40px rgba(167,139,250,.55),inset -8px -10px 24px rgba(30,27,75,.55)}',
      ':root[data-theme="aurora"]:not(.lite) .orb{animation:cl-fl 6s ease-in-out infinite}',
      '@keyframes cl-fl{50%{transform:translateY(-6px)}}',
      ':root[data-theme="aurora"] .hint .mascot{display:none}',
      ':root[data-theme="aurora"] .msg.user{background:linear-gradient(135deg,#7c3aed,#a855f7);border:0;box-shadow:none;color:#fff}',
      ':root[data-theme="aurora"] .msg.bot{background:rgba(22,16,58,.9);border:1px solid rgba(140,110,255,.22);border-radius:16px;padding:14px 16px;font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;font-size:16px;line-height:1.6}',
      /* Animasi masuk hanya untuk pesan terbaru, bukan semua pesan sekaligus */
      '.msg.user,.wrap{animation:none}',
      '#col>.msg.user:last-child,#col>.wrap:last-child{animation:rise .2s ease-out both}',
      '.big,.mascot{animation:none!important}',
      /* Planet dan orbit (hanya tema Aurora) */
      '#sky{position:fixed;inset:0;z-index:-1;pointer-events:none;overflow:hidden;display:none}',
      ':root[data-theme="aurora"] #sky{display:block}',
      '#sky .sk{position:absolute;right:-90px;top:11%;width:260px;height:260px;perspective:700px}',
      '#sky .pl{position:absolute;inset:34px;border-radius:50%;background:radial-gradient(circle at 32% 30%,#e9d5ff,#8b5cf6 44%,#1e1b4b 80%);opacity:.28}',
      '#sky .rg{position:absolute;inset:-34px;border:2px solid rgba(96,165,250,.3);border-radius:50%;transform:rotateX(72deg);animation:cl-orb 32s linear infinite}',
      '#sky .rg::after{content:"";position:absolute;top:-6px;left:50%;width:10px;height:10px;border-radius:50%;background:#60a5fa;box-shadow:0 0 12px #60a5fa}',
      '@keyframes cl-orb{to{transform:rotateX(72deg) rotate(360deg)}}',
      'html.cl-hid #sky .rg{animation-play-state:paused}',
      /* Mode hemat: matikan semua animasi dan transisi (titik mengetik tetap jalan) */
      'html.lite :not(.dot){animation:none!important;transition:none!important}',
      'html.lite body::before{animation:none!important}'
    ].join('\n');
    var st = document.createElement('style');
    st.textContent = css;
    document.head.appendChild(st);

    var sky = document.createElement('div');
    sky.id = 'sky';
    sky.innerHTML = '<div class="sk"><i class="pl"></i><i class="rg"></i></div>';
    document.body.insertBefore(sky, document.body.firstChild);
    document.addEventListener('visibilitychange', function () { R.classList.toggle('cl-hid', document.hidden); });

    /* Beranda: bola kosmik + sapaan (bola hanya tampil di tema Aurora) */
    function hiasBeranda() {
      var h = document.querySelector('#col .hint');
      if (!h || h.querySelector('.orb')) return;
      var t = h.querySelector('h2'), big = h.querySelector('.big');
      if (!t || !big) return;
      var o = document.createElement('div');
      o.className = 'orb';
      h.insertBefore(o, big);
      t.textContent = 'Selamat datang kembali! Ada yang bisa kubantu?';
      var qh = h.querySelector('.qh');
      if (qh) qh.textContent = 'Jelajahi';
    }
    var shAsli = window.showHint;
    if (typeof shAsli === 'function') {
      window.showHint = function () { shAsli.apply(this, arguments); try { hiasBeranda(); } catch (e) {} };
    }
    hiasBeranda();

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

    /* Balasan streaming: gambar ulang tiap ~90 ms (sebelumnya tiap ~33 ms), jauh lebih ringan untuk jawaban panjang */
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
