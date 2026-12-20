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
      ':root[data-theme="aurora"] body{background:radial-gradient(900px 560px at 88% -8%,rgba(99,102,241,.36),transparent 60%),radial-gradient(760px 520px at -12% 108%,rgba(168,85,247,.28),transparent 60%),#0b0720;background-attachment:scroll}',
      ':root[data-theme="aurora"] body::before{animation:none;opacity:.8}',
      ':root[data-theme="aurora"] .comp,:root[data-theme="aurora"] #drawer{-webkit-backdrop-filter:none;backdrop-filter:none}',
      ':root[data-theme="aurora"] .comp{background:rgba(24,16,72,.82)}',
      ':root[data-theme="aurora"] #drawer{background:rgba(12,8,38,.97)}',
      /* Animasi masuk hanya untuk pesan terbaru, bukan semua pesan sekaligus */
      '.msg.user,.wrap{animation:none}',
      '#col>.msg.user:last-child,#col>.wrap:last-child{animation:rise .2s ease-out both}',
      '.big,.mascot{animation:none!important}',
      /* Planet dan orbit (hanya tema Aurora) */
      '#sky{position:fixed;inset:0;z-index:-1;pointer-events:none;overflow:hidden;display:none}',
      ':root[data-theme="aurora"] #sky{display:block}',
      '#sky .sk{position:absolute;right:-90px;top:11%;width:260px;height:260px;perspective:700px}',
      '#sky .pl{position:absolute;inset:34px;border-radius:50%;background:radial-gradient(circle at 32% 30%,#e9d5ff,#8b5cf6 44%,#1e1b4b 80%);opacity:.5}',
      '#sky .rg{position:absolute;inset:-34px;border:2px solid rgba(96,165,250,.45);border-radius:50%;transform:rotateX(72deg);animation:cl-orb 32s linear infinite}',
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
