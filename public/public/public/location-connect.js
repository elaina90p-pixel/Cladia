(function() {
  const btn = document.createElement('button');
  btn.textContent = 'CEK3';
  btn.style.cssText = 'position:fixed;top:10px;right:10px;z-index:999999;padding:10px;background:red;color:#fff;border:0;border-radius:8px';
  btn.onclick = () => {
    const iframes = document.querySelectorAll('iframe').length;
    const shadowHosts = Array.from(document.querySelectorAll('*')).filter(el => el.shadowRoot).length;
    const totalEl = document.querySelectorAll('*').length;
    const bodyTextSample = document.body.innerText.slice(0, 150);
    alert('Iframe: ' + iframes + ' | Shadow DOM: ' + shadowHosts +
      ' | Total elemen: ' + totalEl +
      ' | Contoh teks body: ' + bodyTextSample);
  };
  document.body.appendChild(btn);
})();
