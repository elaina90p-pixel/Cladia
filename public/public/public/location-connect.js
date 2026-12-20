(function() {
  const btn = document.createElement('button');
  btn.textContent = 'CEK';
  btn.style.cssText = 'position:fixed;top:10px;right:10px;z-index:999999;padding:10px;background:red;color:#fff;border:0;border-radius:8px';
  btn.onclick = () => {
    const target = document.querySelector('button[data-sp="about"]');
    if (target) {
      alert('KETEMU: ' + target.outerHTML.slice(0, 300));
    } else {
      const semuaTombol = document.querySelectorAll('button[data-sp]');
      let daftar = [];
      semuaTombol.forEach(b => daftar.push(b.getAttribute('data-sp')));
      alert('Tidak ketemu data-sp="about". Tombol data-sp yang ada: ' + (daftar.join(', ') || 'TIDAK ADA SAMA SEKALI'));
    }
  };
  document.body.appendChild(btn);
})();
