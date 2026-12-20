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
panel.style.cssText = 'position:fixed;inset:0;background:#0b0b1a;color:#fff;z-index:9999;display:none;overflow:auto;padding:16px;font-family:sans-serif';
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
    b.style.cssText = 'position:fixed;top:0;left:0;right:0;padding:8px;background:#6d28d9;color:#fff;text-align:center;z-index:10000;font:14px sans-serif';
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
    sos = true; setTimeout(() => sos =
