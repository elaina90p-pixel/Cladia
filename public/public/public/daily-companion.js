const SB_URL = "https://ngvoinqtqijnrvtowjyw.supabase.co";
const SB_KEY = "sb_publishable_U4vc85Kja9X-fTC5JOMpNQ_ZWtua0Xd";
(function () {
  const SB_URL = "https://ngvoinqtqijnrvtowjyw.supabase.co";
  const SB_KEY = "sb_publishable_U4vc85Kja9X-fTC5JOMpNQ_ZWtua0Xd;
  let sb;

  const st = document.createElement("style");
  st.textContent = `
  #dcBtn{position:fixed;top:calc(env(safe-area-inset-top,0px) + 6px);right:56px;z-index:30;width:40px;height:40px;border-radius:50%;border:1px solid var(--border);background:var(--surface);color:var(--text);font-size:18px;cursor:pointer}
  #dcWrap{position:fixed;inset:0;z-index:70;background:rgba(0,0,0,.5);display:none;align-items:flex-end;justify-content:center}
  #dcWrap.open{display:flex}
  #dcBox{width:100%;max-width:520px;max-height:85vh;overflow-y:auto;background:var(--bg);color:var(--text);border:1px solid var(--border);border-radius:20px 20px 0 0;padding:18px;box-sizing:border-box}
  #dcBox h2{margin:0 0 4px;font-size:20px}
  #dcBox .sub{color:var(--muted);margin:0 0 12px;font-size:14px}
  #dcBox textarea{width:100%;min-height:80px;background:var(--surface);color:var(--text);border:1px solid var(--border);border-radius:12px;padding:10px;box-sizing:border-box;font:inherit}
  #dcBox .go{margin-top:10px;width:100%;padding:12px;border:0;border-radius:12px;background:linear-gradient(135deg,#6366f1,#a855f7);color:#fff;font:inherit;font-weight:600;cursor:pointer}
  #dcBox .it{margin-top:10px;padding:10px;border-radius:12px;background:var(--surface);font-size:14px}
  #dcBox .it small{color:var(--muted)}
  #dcBox .it button{float:right;background:none;border:0;color:#e5484d;cursor:pointer}
  #dcBox .tutup{margin-top:14px;width:100%;background:none;border:0;color:var(--muted);font:inherit;cursor:pointer}`;
  document.head.appendChild(st);

  function sapaan() {
    const j = new Date().getHours();
    if (j >= 5 && j < 11) return "Selamat pagi ☀️";
    if (j >= 11 && j < 15) return "Selamat siang 🌤️";
    if (j >= 15 && j < 18) return "Selamat sore 🌇";
    return "Selamat malam 🌙";
  }

  async function siapkan() {
    if (sb) return true;
    if (!window.supabase) {
      await new Promise((r) => {
        const s = document.createElement("script");
        s.src = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2";
        s.onload = r;
        document.head.appendChild(s);
      });
    }
    sb = window.supabase.createClient(SB_URL, SB_KEY);
    const { data } = await sb.auth.getSession();
    if (!data.session) {
      const { error } = await sb.auth.signInAnonymously();
      if (error) { sb = null; return false; }
    }
    return true;
  }

  const btn = document.createElement("button");
  btn.id = "dcBtn";
  btn.textContent = "📔";
  btn.setAttribute("aria-label", "Daily Companion");

  const wrap = document.createElement("div");
  wrap.id = "dcWrap";
  const box = document.createElement("div");
  box.id = "dcBox";
  wrap.appendChild(box);

  async function muat(listEl) {
    listEl.textContent = "";
    const { data } = await sb.from("daily_notes").select("*")
      .order("created_at", { ascending: false }).limit(10);
    (data || []).forEach((c) => {
      const d = document.createElement("div");
      d.className = "it";
      const x = document.createElement("button");
      x.textContent = "Hapus";
      x.onclick = async () => {
        await sb.from("daily_notes").delete().eq("id", c.id);
        muat(listEl);
      };
      const s = document.createElement("small");
      s.textContent = c.tanggal;
      const p = document.createElement("div");
      p.textContent = c.isi;
      d.append(x, s, p);
      listEl.appendChild(d);
    });
  }

  async function buka() {
    box.textContent = "";
    wrap.classList.add("open");
    const h = document.createElement("h2");
    h.textContent = sapaan();
    const sub = document.createElement("p");
    sub.className = "sub";
    sub.textContent = "Hari ini gimana, Kak?";
    box.append(h, sub);
    const ok = await siapkan();
    if (!ok) {
      sub.textContent = "Belum bisa tersambung ke penyimpanan. Coba lagi nanti ya.";
    } else {
      const ta = document.createElement("textarea");
      ta.placeholder = "Tulis catatan hari ini...";
      const go = document.createElement("button");
      go.className = "go";
      go.textContent = "Simpan catatan";
      const list = document.createElement("div");
      go.onclick = async () => {
        const isi = ta.value.trim();
        if (!isi) return;
        const { error } = await sb.from("daily_notes").insert({ isi });
        if (error) { sub.textContent = "Gagal menyimpan: " + error.message; return; }
        ta.value = "";
        muat(list);
      };
      box.append(ta, go, list);
      muat(list);
    }
    const t = document.createElement("button");
    t.className = "tutup";
    t.textContent = "Tutup";
    t.onclick = () => wrap.classList.remove("open");
    box.appendChild(t);
  }

  btn.onclick = buka;
  wrap.onclick = (e) => { if (e.target === wrap) wrap.classList.remove("open"); };
  document.body.append(btn, wrap);
})();
