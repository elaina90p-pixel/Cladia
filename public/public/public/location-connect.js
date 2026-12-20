(async () => {
const SB_URL = 'https://ngvoinqtqijnrvtowjyw.supabase.co';
const SB_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im5ndm9pbnF0cWlqbnJ2dG93anl3Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTc2MjU5MzUsImV4cCI6MjExMzIwMTkzNX0.Ixe-qy6d9KRSFYiNvhAKAWeQRZM0Psx_I_c0bYvfaVc';
const load = (src, css) => new Promise(r => {
  const e = document.createElement(css ? 'link' : 'script');
  if (css) { e.rel = 'stylesheet'; e.href = src; } else e.src = src;
  e.onload = r; document.head.appendChild(e);
});
const old = window.supabase;
await load('https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.css', true);
await Promise.all([
  load('https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.js'),
  load('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.js')
]);
const sb = window.supabase.createClient(SB_URL, SB_KEY);
if (old) window.supabase = old;

const $ = (s, p = document) => p.querySelector(s);
const bC = 'display:block;width:100%;padding:12px;margin:8px 0;border-radius:12px;border:0;background:#6d28d9;color:#fff;font-size:16px';
const iC = 'width:100%;padding:12px;margin:6px 0;border-radius:10px;border:1px solid #444;background:#15152b;color:#fff;font-size:16px;box-sizing:border-box';
const panel = document.createElement('div');
panel.style.cssText = 'position:fixed;inset:0;background:#0b0b1a;color:#fff;z-index:999999;display:none;overflow:auto;padding:16px;font-family:sans-serif';
document.body.append(panel);
const view = h => { panel.innerHTML = '<button id="x" style="float:right;font-size:20px;background:none;border:0;color:#fff">✕</button>' + h; $('#x', panel).onclick = () => panel.style.display = 'none'; };
window.openSafetyFeature = () => { panel.style.display = 'block'; home(); };

function home() {
  view(`<h2>🛡️ Keselamatan Pengguna</h2>
  <p style="opacity:.8">Bagikan lokasimu ke kontak darurat pilihanmu sendiri. Bisa dimatikan kapan saja.</p>
  <button id="a" style="${bC}">Bagikan lokasiku ke kontak darurat</button>
  <button id="b" style="${bC};background:#333">Jadi kontak darurat untuk orang lain</button>`);
  $('#a', panel).onclick = senderView; $('#b', panel).onclick = ownerView;
}

/* ===== PENGIRIM ===== */
let pairId = localStorage.getItem('lc_pair'), watchId = null, sos = false;
function banner(on) {
  let b = $('#lcBan');
  if (!on) { b && b.remove(); return; }
  if (!b) {
    b = document.createElement('div'); b.id = 'lcBan';
    b.style.cssText = 'position:fixed;top:0;left:0;right:0;padding:8px;background:#6d28d9;color:#fff;text-align:center;z-index:1000000;font:14px sans-serif';
    b.onclick = () => { panel.style.display = 'block'; sharingView(); };
    document.body.appendChild(b);
  }
  b.textContent = '📍 Lokasi dibagikan ke kontak darurat (ketuk untuk kelola)';
}
async function start() {
  const { data: { user } } = await sb.auth.getUser(); let last = 0;
  watchId = navigator.geolocation.watchPosition(async p => {
    if (Date.now() - last < 10000) return; last = Date.now();
    await sb.from('locations').upsert({ pair_id: pairId, user_id: user.id,
      lat: p.coords.latitude, lng: p.coords.longitude, accuracy: p.coords.accuracy,
      is_sos: sos, updated_at: new Date().toISOString() });
  }, () => {}, { enableHighAccuracy: true });
  banner(true);
}
async function stop() {
  if (watchId !== null) navigator.geolocation.clearWatch(watchId);
  watchId = null;
  const { data: { user } } = await sb.auth.getUser();
  await sb.from('locations').delete().eq('pair_id', pairId).eq('user_id', user.id);
  await sb.from('pairs').update({ status: 'stopped' }).eq('id', pairId);
  pairId = null; localStorage.removeItem('lc_pair'); banner(false); home();
}
function sendSOS() {
  navigator.geolocation.getCurrentPosition(async p => {
    const { data: { user } } = await sb.auth.getUser();
    sos = true; setTimeout(() => sos = false, 600000);
    await sb.from('locations').upsert({ pair_id: pairId, user_id: user.id,
      lat: p.coords.latitude, lng: p.coords.longitude, accuracy: p.coords.accuracy,
      is_sos: true, updated_at: new Date().toISOString() });
    alert('SOS terkirim 🚨');
  }, () => alert('Aktifkan izin lokasi dulu'), { enableHighAccuracy: true });
}
function sharingView() {
  view(`<h3>📍 Lokasi sedang dibagikan</h3>
  <button id="s" style="${bC};background:#dc2626">🚨 SOS</button>
  <button id="p" style="${bC};background:#333">Berhenti berbagi</button>`);
  $('#s', panel).onclick = sendSOS; $('#p', panel).onclick = stop;
}
function senderView() {
  if (pairId) return sharingView();
  view(`<h3>Masukkan kode kontak darurat</h3><input id="c" placeholder="KODE" style="${iC}">
  <p style="opacity:.8">Minta kode ini dari kontak darurat pilihanmu. Lokasi HP ini akan dikirim ke dia selama kamu mengizinkan. Bisa berhenti kapan saja.</p>
  <button id="ok" style="${bC}">Setuju & mulai bagikan</button><p id="m"></p>`);
  $('#ok', panel).onclick = async () => {
    try {
      const { data: { session } } = await sb.auth.getSession();
      if (!session) { const r = await sb.auth.signInAnonymously(); if (r.error) throw r.error; }
      const { data, error } = await sb.rpc('join_pair', { c: $('#c', panel).value.trim().toUpperCase() });
      if (error || !data) throw new Error('Kode tidak valid atau sudah dipakai');
      pairId = data; localStorage.setItem('lc_pair', pairId);
      await start(); sharingView();
    } catch (e) { $('#m', panel).textContent = e.message; }
  };
}

/* ===== KONTAK DARURAT ===== */
let map, marks = {}, chan;
async function ownerView() {
  const { data: { session } } = await sb.auth.getSession();
  if (!session || session.user.is_anonymous) return loginView();
  mapView();
}
function loginView() {
  view(`<h3>Masuk sebagai kontak darurat</h3>
  <input id="e" type="email" placeholder="Email" style="${iC}">
  <input id="pw" type="password" placeholder="Password (min 6)" style="${iC}">
  <button id="li" style="${bC}">Masuk</button>
  <button id="su" style="${bC};background:#333">Daftar</button><p id="m"></p>`);
  const go = async fn => {
    const { error } = await sb.auth[fn]({ email: $('#e', panel).value, password: $('#pw', panel).value });
    if (error) $('#m', panel).textContent = error.message; else mapView();
  };
  $('#li', panel).onclick = () => go('signInWithPassword');
  $('#su', panel).onclick = () => go('signUp');
}
function draw(r, fit) {
  const k = r.pair_id + r.user_id;
  if (marks[k]) map.removeLayer(marks[k]);
  const m = L.circleMarker([r.lat, r.lng], { radius: 10, color: r.is_sos ? '#dc2626' : '#6d28d9', fillOpacity: .8 }).addTo(map);
  m.bindPopup((r.is_sos ? '🚨 SOS! ' : '') + 'Update: ' + new Date(r.updated_at).toLocaleTimeString());
  marks[k] = m;
  if (r.is_sos) { m.openPopup(); map.setView([r.lat, r.lng], 16); alert('🚨 SOS diterima!'); }
  else if (fit) map.setView([r.lat, r.lng], 15);
}
async function refresh() {
  const { data: ps } = await sb.from('pairs').select('*').order('created_at', { ascending: false });
  $('#info', panel).innerHTML = (ps || []).map(p =>
    `<p>Kode <b>${p.code}</b> · ${p.status === 'pending' ? 'menunggu' : p.status === 'active' ? 'aktif' : 'berhenti'}</p>`).join('') || '<p>Belum ada kode.</p>';
  const { data: ls } = await sb.from('locations').select('*');
  (ls || []).forEach(r => draw(r, true));
}
async function mapView() {
  view(`<h3>Peta orang yang kamu lindungi</h3><div id="map" style="height:50vh;border-radius:12px"></div>
  <button id="nw" style="${bC}">+ Buat kode untuk dibagikan ke teman</button><div id="info"></div>
  <button id="lo" style="${bC};background:#333">Keluar</button>`);
  map = L.map('map').setView([-2.5, 118], 4); marks = {};
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { attribution: '© OpenStreetMap' }).addTo(map);
  const { data: { user } } = await sb.auth.getUser();
  $('#nw', panel).onclick = async () => {
    const code = Math.random().toString(36).slice(2, 8).toUpperCase();
    const { error } = await sb.from('pairs').insert({ owner_id: user.id, code });
    if (error) return alert(error.message);
    alert('Kode untuk dibagikan: ' + code); refresh();
  };
  $('#lo', panel).onclick = async () => { await sb.auth.signOut(); home(); };
  if (chan) sb.removeChannel(chan);
  chan = sb.channel('lc').on('postgres_changes', { event: '*', schema: 'public', table: 'locations' }, p => {
    if (p.eventType === 'DELETE') {
      const k = p.old.pair_id + p.old.user_id;
      if (marks[k]) { map.removeLayer(marks[k]); delete marks[k]; }
    } else draw(p.new, false);
  }).subscribe();
  refresh();
}

/* ===== SISIPKAN KE MENU (atribut yang benar: data-go) ===== */
function trySisip() {
  const target = document.querySelector('button[data-go="about"]');
  if (!target || target.dataset.lcDone) return;
  target.dataset.lcDone = '1';
  const baru = document.createElement('button');
  baru.innerHTML = '🛡️ Keselamatan Pengguna';
  baru.setAttribute('style', target.getAttribute('style') || '');
  baru.className = target.className;
  baru.onclick = (e) => { e.stopPropagation(); openSafetyFeature(); };
  target.insertAdjacentElement('beforebegin', baru);
}
new MutationObserver(trySisip).observe(document.body, { childList: true, subtree: true });
trySisip();

if (pairId) start();
})();
