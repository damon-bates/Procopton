/* Procopton — core: DOM helper, dates, storage (IndexedDB), settings, small utilities. */
window.P = window.P || {};

/* ---------- DOM ---------- */
P.h = function h(tag, props, ...kids) {
  const el = document.createElement(tag);
  if (props) {
    for (const [k, v] of Object.entries(props)) {
      if (v === null || v === undefined || v === false) continue;
      if (k === "class") el.className = v;
      else if (k === "style" && typeof v === "object") Object.assign(el.style, v);
      else if (k.startsWith("on") && typeof v === "function") el.addEventListener(k.slice(2).toLowerCase(), v);
      else if (k === "html") el.innerHTML = v;
      else if (k in el && typeof v !== "string") el[k] = v;
      else el.setAttribute(k, v === true ? "" : v);
    }
  }
  for (const kid of kids.flat(Infinity)) {
    if (kid === null || kid === undefined || kid === false) continue;
    el.append(kid instanceof Node ? kid : document.createTextNode(String(kid)));
  }
  return el;
};
P.svg = function svg(markup, cls) {
  const span = document.createElement("span");
  span.className = "ico" + (cls ? " " + cls : "");
  span.innerHTML = markup;
  span.setAttribute("aria-hidden", "true");
  return span;
};

/* ---------- Dates ---------- */
P.pad = (n) => String(n).padStart(2, "0");
P.keyOf = (d) => `${d.getFullYear()}-${P.pad(d.getMonth() + 1)}-${P.pad(d.getDate())}`;
/* The day rolls over at 4am, so a late evening review still counts for that day. */
P.todayKey = () => { const d = new Date(); if (d.getHours() < 4) d.setDate(d.getDate() - 1); return P.keyOf(d); };
P.dateOf = (key) => { const [y, m, d] = key.split("-").map(Number); return new Date(y, m - 1, d); };
P.addDays = (key, n) => { const d = P.dateOf(key); d.setDate(d.getDate() + n); return P.keyOf(d); };
P.fmtDay = (key, opts) => P.dateOf(key).toLocaleDateString("en-AU", opts || { weekday: "long", day: "numeric", month: "long" });
P.fmtShort = (key) => P.dateOf(key).toLocaleDateString("en-AU", { weekday: "short", day: "numeric", month: "short" });
P.fmtTime = (iso) => new Date(iso).toLocaleTimeString("en-AU", { hour: "numeric", minute: "2-digit" }).replace(" ", "").toLowerCase();
P.dayOfYear = () => { const d = new Date(); return Math.floor((d - new Date(d.getFullYear(), 0, 0)) / 864e5); };
P.uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

P.quoteFor = (pool, offset) => {
  const list = P.content.quotes[pool];
  return list[(P.dayOfYear() + (offset || 0)) % list.length];
};

/* ---------- Storage ---------- */
P.db = (() => {
  const NAME = "procopton", VERSION = 1;
  let dbp = null;
  /* If the browser blocks storage (private mode, some previews), fall back to memory so the app still runs. */
  const mem = { days: new Map(), resets: new Map(), kv: new Map() };
  const keyOf = { days: "key", resets: "id", kv: "k" };
  function open() {
    if (dbp) return dbp;
    dbp = new Promise((resolve) => {
      try {
        const req = indexedDB.open(NAME, VERSION);
        req.onupgradeneeded = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains("days")) db.createObjectStore("days", { keyPath: "key" });
          if (!db.objectStoreNames.contains("resets")) db.createObjectStore("resets", { keyPath: "id" });
          if (!db.objectStoreNames.contains("kv")) db.createObjectStore("kv", { keyPath: "k" });
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => { P.memoryOnly = true; resolve(null); };
        req.onblocked = () => { P.memoryOnly = true; resolve(null); };
      } catch (e) { P.memoryOnly = true; resolve(null); }
    });
    return dbp;
  }
  async function tx(store, mode, fn, memFn) {
    const db = await open();
    if (!db) return memFn(mem[store]);
    return new Promise((resolve, reject) => {
      const t = db.transaction(store, mode);
      const s = t.objectStore(store);
      let out;
      const r = fn(s);
      if (r && "onsuccess" in r) r.onsuccess = () => { out = r.result; };
      t.oncomplete = () => resolve(out);
      t.onerror = () => reject(t.error);
      t.onabort = () => reject(t.error);
    });
  }
  const clone = (v) => (v === undefined ? v : JSON.parse(JSON.stringify(v)));
  return {
    get: (store, key) => tx(store, "readonly", (s) => s.get(key), (m) => clone(m.get(key))),
    all: (store) => tx(store, "readonly", (s) => s.getAll(), (m) => clone([...m.values()])),
    put: (store, val) => tx(store, "readwrite", (s) => s.put(val), (m) => { m.set(val[keyOf[store]], clone(val)); }),
    del: (store, key) => tx(store, "readwrite", (s) => s.delete(key), (m) => { m.delete(key); }),
    clear: (store) => tx(store, "readwrite", (s) => s.clear(), (m) => { m.clear(); })
  };
})();

P.kv = {
  async get(k, fallback) { const r = await P.db.get("kv", k); return r ? r.v : fallback; },
  set(k, v) { return P.db.put("kv", { k, v }); }
};

P.getDay = async (key) => (await P.db.get("days", key)) || { key };
P.saveDay = (day) => P.db.put("days", day);
P.allDays = async () => (await P.db.all("days")).sort((a, b) => (a.key < b.key ? 1 : -1));
P.allResets = async () => (await P.db.all("resets")).sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
P.saveReset = (r) => P.db.put("resets", r);

P.defaultSettings = {
  name: "",
  pinHash: "", pinSalt: "",
  lockAfter: 5,
  breath: "sigh",
  haptics: true,
  voice: false,
  supportName: "", supportPhone: "",
  holdUrl: "",
  lastBackup: "",
  onboarded: false
};
P.settings = { ...P.defaultSettings };
P.loadSettings = async () => { P.settings = { ...P.defaultSettings, ...(await P.kv.get("settings", {})) }; return P.settings; };
P.saveSettings = (patch) => { Object.assign(P.settings, patch || {}); return P.kv.set("settings", P.settings); };

P.ssGet = (k) => { try { return sessionStorage.getItem(k); } catch (e) { return null; } };
P.ssSet = (k, v) => { try { sessionStorage.setItem(k, v); } catch (e) {} };

/* ---------- PIN ---------- */
P.hashPin = async (pin, salt) => {
  const data = new TextEncoder().encode(salt + ":" + pin);
  if (window.crypto && crypto.subtle) {
    const buf = await crypto.subtle.digest("SHA-256", data);
    return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
  }
  let h = 2166136261; for (const b of data) { h ^= b; h = Math.imul(h, 16777619); } return "f" + (h >>> 0).toString(16);
};

/* ---------- Feedback ---------- */
P.buzz = (pattern) => { if (P.settings.haptics && navigator.vibrate) try { navigator.vibrate(pattern); } catch (e) {} };
P.say = (text, opts) => {
  if (!("speechSynthesis" in window)) return;
  try {
    const u = new SpeechSynthesisUtterance(text);
    const voices = speechSynthesis.getVoices();
    const v = voices.find((x) => /en-AU/i.test(x.lang)) || voices.find((x) => /en-GB/i.test(x.lang)) || voices.find((x) => /^en/i.test(x.lang));
    if (v) u.voice = v;
    u.rate = (opts && opts.rate) || 0.92; u.pitch = 0.95;
    if (opts && opts.onend) u.onend = opts.onend;
    speechSynthesis.speak(u);
  } catch (e) {}
};
P.hush = () => { if ("speechSynthesis" in window) try { speechSynthesis.cancel(); } catch (e) {} };

P.toast = (msg) => {
  const t = P.h("div", { class: "toast", role: "status" }, msg);
  document.body.append(t);
  requestAnimationFrame(() => t.classList.add("in"));
  setTimeout(() => { t.classList.remove("in"); setTimeout(() => t.remove(), 300); }, 2200);
};

P.copy = async (text) => {
  try { await navigator.clipboard.writeText(text); P.toast("Copied"); return true; }
  catch (e) {
    const ta = P.h("textarea", { style: { position: "fixed", opacity: "0" } }); ta.value = text; document.body.append(ta); ta.select();
    try { document.execCommand("copy"); P.toast("Copied"); } catch (e2) { P.toast("Couldn’t copy. Select the text and copy it by hand."); }
    ta.remove(); return false;
  }
};

P.download = (filename, text, type) => {
  const blob = new Blob([text], { type: type || "application/json" });
  const a = P.h("a", { href: URL.createObjectURL(blob), download: filename });
  document.body.append(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
};

/* ---------- Icons (stroke, 24px grid) ---------- */
P.icons = {
  today: '<svg viewBox="0 0 24 24"><path d="M3 17h18M6.5 17a5.5 5.5 0 0 1 11 0M12 5v2.5M5.2 9.2l1.6 1.6M18.8 9.2l-1.6 1.6"/></svg>',
  habits: '<svg viewBox="0 0 24 24"><path d="M4 19h4v-4h4v-4h4V7h4"/></svg>',
  journal: '<svg viewBox="0 0 24 24"><path d="M4 19V5M4 19h16M8 15l3.5-4 3 2.5L19 8"/></svg>',
  reset: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="7.5"/><circle cx="12" cy="12" r="3.5"/></svg>',
  why: '<svg viewBox="0 0 24 24"><path d="M12 3v18M12 3l-4 4M12 3l4 4M7 13h10M8.5 17.5h7"/></svg>',
  more: '<svg viewBox="0 0 24 24"><path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/></svg>',
  close: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  back: '<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>',
  check: '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  phone: '<svg viewBox="0 0 24 24"><path d="M7 3h3l1.5 4.5-2 1.5a12 12 0 0 0 5.5 5.5l1.5-2L21 14v3a3 3 0 0 1-3 3A15 15 0 0 1 4 6a3 3 0 0 1 3-3z"/></svg>',
  share: '<svg viewBox="0 0 24 24"><path d="M12 15V3M8 7l4-4 4 4M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"/></svg>',
  play: '<svg viewBox="0 0 24 24"><path d="M8 5.5v13l10-6.5z"/></svg>',
  mic: '<svg viewBox="0 0 24 24"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3"/></svg>',
  stop: '<svg viewBox="0 0 24 24"><rect x="7" y="7" width="10" height="10" rx="1.5"/></svg>',
  edit: '<svg viewBox="0 0 24 24"><path d="M4 20h4L19 9l-4-4L4 16v4zM13.5 6.5l4 4"/></svg>',
  lock: '<svg viewBox="0 0 24 24"><rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/></svg>'
};
