setTimeout(() => {
  const target = document.querySelector('button[data-sp="about"]');
  if (target) {
    alert('Ketemu! Isinya: ' + target.outerHTML.slice(0, 200));
  } else {
    alert('Tombol "Tentang" tidak ditemukan di halaman ini.');
  }
}, 500);
