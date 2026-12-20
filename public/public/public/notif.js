(function () {
  const SB_URL = "https://ngvoinqtqijnrvtowjyw.supabase.co";
  const SB_KEY = "sb_publishable_U4vc85Kja9X-fTC5JOMpNQ_ZWtua0Xd";
  const VAPID_PUBLIC = "BKFHbC8gEWnz3WvUbeLpNYOUNghw5FSqVRJjbnw75oVXSXrIjJ_ZjVwZCRYdpvlnH6jd2cDq0k1XN215ng5_DUA";

  const st = document.createElement("style");
  st.textContent = `
  #ntBtn{position:fixed;top:calc(env(safe-area-inset-top,0px) + 6px);right:104px;z-index:30;width:40px;height:40px;border-radius:50%;border:1px solid var(--border);background:var(--surface);color:var(--text);font-size:18px;cursor:pointer}
  #ntBtn.on{border-color:#34d399}
  #ntMsg{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(env(safe-area-inset-bottom,0px) + 90px);background:#2b2457;color:#fff;border:1px solid rgba(165,140,255,.6);border-radius:14px;padding:10px 16px;font-size:14px;z-index:95;max-width:85%;text-align:center;display:none}`;
  document.head.appendChild(st);

  const btn = document.createElement("button");
  btn.id = "ntBtn";
  btn.textContent = "🔔";
  btn.setAttribute("aria-label", "Notifikasi");
  const msg = document.createElement("div");
  msg.id = "ntMsg";
  document.body.append(btn, msg);

  function tampil(t) {
    msg.textContent = t;
    msg.style.display = "block";
    setTimeout(() => (msg.style.display = "none"), 4000);
  }

  function b64ToBytes(s) {
    const pad = "=".repeat((4 - (s.length % 4)) % 4);
    const raw = atob((s + pad).replace(/-/g, "+").replace(/_/g, "/"));
    return Uint8Array.from(raw, (c) => c.charCodeAt(0));
  }

  async function muatSb() {
    if (!window.supabase) {
      await new Promise((r) => {
        const s = document.createElement("script");
        s.src = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2";
        s.onload = r;
        document.head.appendChild(s);
      });
    }
    const sb = window.supabase.createClient(SB_URL, SB_KEY);
    const { data } = await sb.auth.getSession();
    if (!data.session) {
      const { error } = await sb.auth.signInAnonymously();
      if (error) throw error;
    }
    return sb;
  }

  async function aktifkan() {
    if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) {
      tampil("Perangkat ini belum mendukung notifikasi.");
      return;
    }
    const izin = await Notification.requestPermission();
    if (izin !== "granted") {
      tampil("Izin notifikasi belum diberikan.");
      return;
    }
    try {
      const reg = await navigator.serviceWorker.register("/sw.js");
      await navigator.serviceWorker.ready;
      let sub = await reg.pushManager.getSubscription();
      if (!sub) {
        sub = await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: b64ToBytes(VAPID_PUBLIC),
        });
      }
      const j = sub.toJSON();
      const sb = await muatSb();
      const { error } = await sb.from("push_subs").upsert(
        {
          endpoint: j.endpoint,
          p256dh: j.keys.p256dh,
          auth: j.keys.auth,
          tz: Intl.DateTimeFormat().resolvedOptions().timeZone || "Asia/Jakarta",
        },
        { onConflict: "endpoint" }
      );
      if (error) throw error;
      btn.classList.add("on");
      tampil("Notifikasi aktif ✅");
    } catch (e) {
      tampil("Gagal mengaktifkan: " + (e.message || e));
    }
  }

  btn.onclick = aktifkan;
  if ("Notification" in window && Notification.permission === "granted") btn.classList.add("on");
})();
