(function() {
function trySisip() {
  const target = document.querySelector('button[data-go="about"]');
  if (!target || target.dataset.lcDone) return;
  target.dataset.lcDone = '1';
  const baru = document.createElement('button');
  baru.innerHTML = '🛡️ Keselamatan Pengguna';
  baru.setAttribute('style', target.getAttribute('style') || '');
  baru.className = target.className;
  baru.onclick = (e) => {
    e.stopPropagation();
    window.openSafetyFeature ? window.openSafetyFeature() : alert('Fitur belum siap');
  };
  target.insertAdjacentElement('beforebegin', baru);
}
new MutationObserver(trySisip).observe(document.body, { childList: true, subtree: true });
trySisip();
})();
