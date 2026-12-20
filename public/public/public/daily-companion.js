(function () {
  const SB_URL = "https://ngvoinqtqijnrvtowjyw.supabase.co";
  const SB_KEY = "sb_publishable_U4vc85Kja9X-fTC5JOMpNQ_ZWtua0Xd";";
  let sb;

  const st = document.createElement("style");
  st.textContent = `
  #dcBtn{position:fixed;top:calc(env(safe-area-inset-top,0px) + 6px);right:56px;z-index:30;width:40px;height:40px;border-radius:50%;border:1px solid var(--border);background:var(--surface);color:var(--text);font-size:18px;cursor:pointer}
  #dcWrap{position:fixed;inset:0;z-index:70;background:rgba(0,0,0,.5);display:none;align-items:flex-end;justify-content:center}
  #dcWrap.open{display:flex}
  #dcBox{width:100%;max-width:520px;max-height:85vh;overflow-y:auto;background:var(--bg);color:var(--text);border:1px solid var(--border);border-radius:20px 20px 0 0;padding:18px;box-sizing:border-box}
  #dcBox h2{margin:0 0 4px;font-size:20px}
  #dcBox .sub{color:var(--muted);margin:0 0 12px;font-size:14px}
  #dcBox .tabs{display:flex;gap:8px;margin-bottom:12px}
  #dcBox .tab{flex:1;padding:10px;border-radius:12px;border:1px solid var(--border);background:none;color:var(--text);font:inherit;cursor:pointer}
  #dcBox .tab.on{background:linear-gradient(135deg,#6366f1,#a855f7);color:#fff;border-color:transparent}
  #dcBox textarea,#dcBox input,#dcBox select{width:100%;background:var(--surface);color:var(--text);border:1px solid var(--border);border-radius:12px;padding:10px;box-sizing:border-box;font:inherit;margin-bottom:8px}
  #dcBox textarea{min-height:80px}
  #dcBox .go{margin-top:4px;width:100%;padding:12px;border:0;border-radius:12px;background:linear-gradient(135deg,#6366f1,#a855f7);color:#fff;font:inherit;font-weight:600;cursor:pointer}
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

  function el(tag, props, kids) {
    const e = document.createElement(tag);
    Object.assign(e, props || {});
    (kids || []).forEach((k) => e.append(k));
    return e;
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

  const btn = el("button", { id: "dcBtn", textContent: "📔" });
  btn.setAttribute("aria-label", "Daily Companion");
  const wrap = el("div", { id: "dcWrap" });
  const box = el("div", { id: "dcBox" });
  wrap.appendChild(box);

  async function muatCatatan(list, info) {
    list.textContent = "";
    const { data } = await sb.from("daily_notes").select("*")
      .order("created_at", { ascending: false }).limit(10);
    (data || []).forEach((c) => {
      const x = el("button", { textContent: "Hapus" });
      x.onclick = async () => {
        await sb.from("daily_notes").delete().eq("id", c.id);
        muatCatatan(list, info);
      };
      list.append(el("div", { className: "it" }, [
        x, el("small", { textContent: c.tanggal }), el("div", { textContent: c.isi }),
      ]));
    });
  }

  async function muatJadwal(list) {
    list.textContent = "";
    const { data } = await sb.from("schedules").select("*").order("jam");
    (data || []).forEach((j) => {
      const x = el("button", { textContent: "Hapus" });
      x.onclick = async () => {
        await sb.from("schedules").delete().eq("id", j.id);
        muatJadwal(list);
      };
      list.append(el("div", { className: "it" }, [
        x,
        el("small", { textContent: j.jam.slice(0, 5) + " · " + j.ulang }),
        el("div", { textContent: j.judul }),
      ]));
    });
    if (!data || !data.length) list.append(el("div", { className: "sub", textContent: "Belum ada jadwal." }));
  }

  function tabCatatan(area, info) {
    area.textContent = "";
    const ta = el("textarea", { placeholder: "Tulis catatan hari ini..." });
    const list = el("div");
    const go = el("button", { className: "go", textContent: "Simpan catatan" });
    go.onclick = async () => {
      const isi = ta.value.trim();
      if (!isi) return;
      const { error } = await sb.from("daily_notes").insert({ isi });
      if (error) { info.textContent = "Gagal menyimpan: " + error.message; return; }
      ta.value = "";
      muatCatatan(list, info);
    };
    area.append(ta, go, list);
    muatCatatan(list, info);
  }

  function tabJadwal(area, info) {
    area.textContent = "";
    const judul = el("input", { placeholder: "Contoh: Belajar matematika" });
    const jam = el("input", { type: "time", value: "19:00" });
    const ulang = el("select");
    ["harian", "sekali"].forEach((v) => ulang.append(el("option", { value: v, textContent: v })));
    const list = el("div");
    const go = el("button", { className: "go", textContent: "Tambah jadwal" });
    go.onclick = async () => {
      const t = judul.value.trim();
      if (!t || !jam.value) { info.textContent = "Isi judul dan jamnya dulu ya."; return; }
      const { error } = await sb.from("schedules").insert({ judul: t, jam: jam.value, ulang: ulang.value });
      if (error) { info.textContent = "Gagal menyimpan: " + error.message; return; }
      info.textContent = "Hari ini gimana, Kak?";
      judul.value = "";
      muatJadwal(list);
    };
    area.append(judul, jam, ulang, go, list);
    muatJadwal(list);
  }

  async function buka() {
    box.textContent = "";
    wrap.classList.add("open");
    const info = el("p", { className: "sub", textContent: "Hari ini gimana, Kak?" });
    box.append(el("h2", { textContent: sapaan() }), info);
    const ok = await siapkan();
    if (!ok) {
      info.textContent = "Belum bisa tersambung ke penyimpanan. Coba lagi nanti ya.";
    } else {
      const area = el("div");
      const t1 = el("button", { className: "tab on", textContent: "Catatan" });
      const t2 = el("button", { className: "tab", textContent: "Jadwal" });
      t1.onclick = () => { t1.className = "tab on"; t2.className = "tab"; tabCatatan(area, info); };
      t2.onclick = () => { t2.className = "tab on"; t1.className = "tab"; tabJadwal(area, info); };
      box.append(el("div", { className: "tabs" }, [t1, t2]), area);
      tabCatatan(area, info);
    }
    box.append(el("button", { className: "tutup", textContent: "Tutup", onclick: () => wrap.classList.remove("open") }));
  }

  btn.onclick = buka;
  wrap.onclick = (e) => { if (e.target === wrap) wrap.classList.remove("open"); };
  document.body.append(btn, wrap);
})();
