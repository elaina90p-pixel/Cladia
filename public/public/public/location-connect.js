(function() {
  const btn = document.createElement('button');
  btn.textContent = 'CEK2';
  btn.style.cssText = 'position:fixed;top:10px;right:10px;z-index:999999;padding:10px;background:red;color:#fff;border:0;border-radius:8px';
  btn.onclick = () => {
    const semua = Array.from(document.querySelectorAll('button'));
    const ketemu = semua.filter(b => b.textContent.includes('Tentang'));
    if (ketemu.length) {
      alert('KETEMU ' + ketemu.length + ' tombol. Contoh HTML: ' + ketemu[0].outerHTML.slice(0, 400));
    } else {
      alert('Total tombol di halaman: ' + semua.length + '. Tidak ada yang teksnya mengandung "Tentang".');
    }
  };
  document.body.appendChild(btn);
})();
