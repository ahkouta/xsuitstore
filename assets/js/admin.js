/* لوحة الطلبات — X-SUIT STORE */
(function () {
  "use strict";
  const CFG = window.XSUIT_CONFIG;
  const DB = CFG.db || {};
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const money = (n) => Number(n || 0).toLocaleString("en-US") + " " + CFG.currency;
  const TOKEN_KEY = "xsuit_admin_session";
  const LABELS = { new: "جديد", confirmed: "تم التأكيد", shipped: "تم الشحن", delivered: "تم التسليم", canceled: "ملغي" };
  const DOT = { new: "#39d98a", confirmed: "#c6a15b", shipped: "#5b9cff", delivered: "#39d98a", canceled: "#ff6b6b" };

  let orders = [];
  let view = [];
  let localMode = false;
  const LOCAL_KEY = "xsuit_orders_local_v1";

  const esc = (v) => String(v == null ? "" : v).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  const ready = () => !!(DB.url && DB.anonKey);

  function readLocal() {
    try {
      const raw = JSON.parse(localStorage.getItem(LOCAL_KEY) || "[]");
      return Array.isArray(raw) ? raw : [];
    } catch (e) { return []; }
  }
  function writeLocal(list) {
    try { localStorage.setItem(LOCAL_KEY, JSON.stringify(list)); } catch (e) {}
  }
  function normalizeLocal(o) {
    return {
      order_code: o.id, created_at: o.date, name: o.name, phone: o.phone, gov: o.gov,
      address: o.address, notes: o.notes, items: o.items || [],
      subtotal: o.subtotal, shipping: o.shipping, total: o.total,
      status: o.status || "new", local: true, synced: !!o.synced
    };
  }
  /* النسخة المحلية للطوارئ بس. أي طلب اتسجل في الداتابيز فعلاً بنشيله منها،
     فمستحيل يظهر في اللوحة كطلب حقيقي وهو مش موجود في الجدول. */
  function pruneLocal() {
    const list = readLocal();
    const keep = list.filter((o) => o && !o.synced);
    if (keep.length !== list.length) writeLocal(keep);
  }

  function loadLocal() {
    localMode = true;
    orders = readLocal().map(normalizeLocal);
    buildFilters();
    applyFilters();
    paintStats();
    const note = $("#localNote");
    if (note) note.hidden = false;
    const ls = $("#lastSync");
    if (ls) ls.textContent = "غير مؤكد · نسخة المتصفح · " + orders.length + " طلب";
    const out = $("#logoutBtn");
    if (out) out.hidden = true;
  }
  const base = () => String(DB.url || "").replace(/\/$/, "");
  const table = () => DB.table || "orders";

  function session() {
    try { return JSON.parse(sessionStorage.getItem(TOKEN_KEY) || "null"); } catch (e) { return null; }
  }
  function saveSession(s) {
    if (s) sessionStorage.setItem(TOKEN_KEY, JSON.stringify(s));
    else sessionStorage.removeItem(TOKEN_KEY);
  }

  function api(path, opts) {
    const s = session();
    const headers = Object.assign(
      {
        apikey: DB.anonKey,
        Authorization: "Bearer " + ((s && s.access_token) || DB.anonKey),
        "Content-Type": "application/json"
      },
      (opts && opts.headers) || {}
    );
    return fetch(base() + path, Object.assign({}, opts, { headers }));
  }

  async function login(email, pass) {
    const res = await fetch(base() + "/auth/v1/token?grant_type=password", {
      method: "POST",
      headers: { apikey: DB.anonKey, "Content-Type": "application/json" },
      body: JSON.stringify({ email, password: pass })
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error_description || data.msg || "بيانات الدخول غلط");
    saveSession({ access_token: data.access_token, refresh_token: data.refresh_token, email: (data.user && data.user.email) || email, at: Date.now() });
    return data;
  }

  /* لينك دخول على البريد: مفيش باسورد بيتولد ولا بيتخزن */
  async function sendMagicLink(email) {
    const res = await fetch(base() + "/auth/v1/otp", {
      method: "POST",
      headers: { apikey: DB.anonKey, "Content-Type": "application/json" },
      body: JSON.stringify({
        email: email,
        create_user: false,
        options: { email_redirect_to: location.origin + "/admin" }
      })
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.msg || data.error_description || "مقدرناش نبعت اللينك");
    return true;
  }

  /* بعد ما يدوس على اللينك، Supabase بيرجع التوكن في الهاش */
  function consumeHashSession() {
    const h = location.hash || "";
    if (h.indexOf("access_token=") < 0) return false;
    const p = new URLSearchParams(h.replace(/^#/, ""));
    const at = p.get("access_token");
    if (!at) return false;
    let email = "";
    try {
      const payload = JSON.parse(atob(at.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")));
      email = payload.email || "";
    } catch (e) {}
    saveSession({ access_token: at, refresh_token: p.get("refresh_token") || "", email: email, at: Date.now() });
    history.replaceState(null, "", location.pathname);
    return true;
  }

  async function refreshSession(s) {
    if (!s || !s.refresh_token) return null;
    const res = await fetch(base() + "/auth/v1/token?grant_type=refresh_token", {
      method: "POST",
      headers: { apikey: DB.anonKey, "Content-Type": "application/json" },
      body: JSON.stringify({ refresh_token: s.refresh_token })
    });
    if (!res.ok) return null;
    const d = await res.json().catch(() => null);
    if (!d || !d.access_token) return null;
    saveSession({ access_token: d.access_token, refresh_token: d.refresh_token || s.refresh_token, email: (d.user && d.user.email) || s.email, at: Date.now() });
    return d.access_token;
  }

  async function loadOrders() {
    let res = await api("/rest/v1/" + table() + "?select=*&order=created_at.desc&limit=500");
    if (res.status === 401 || res.status === 403) {
      const fresh = await refreshSession(session());
      if (fresh) res = await api("/rest/v1/" + table() + "?select=*&order=created_at.desc&limit=500");
    }
    if (res.status === 401 || res.status === 403) {
      saveSession(null);
      throw new Error("auth");
    }
    if (!res.ok) throw new Error("HTTP " + res.status);
    orders = await res.json();
    if (!Array.isArray(orders)) orders = [];
    /* الداتابيز شغالة: الطلبات من الجدول بس، والنسخة المحلية مش بتتقرا خالص */
    localMode = false;
    pruneLocal();
    const localNoteEl = $("#localNote");
    if (localNoteEl) localNoteEl.hidden = true;
    buildFilters();
    applyFilters();
    paintStats();
    const t = new Date().toLocaleTimeString("ar-EG-u-nu-latn", { hour: "2-digit", minute: "2-digit" });
    $("#lastSync") && ($("#lastSync").textContent = "آخر تحديث " + t + " · " + orders.length + " طلب");
    loadFallback();
  }

  /* طلبات وصلت من الفورم الاحتياطي (اتسجلت في جدول الرسائل بدل جدول الطلبات) */
  async function loadFallback() {
    const box = $("#fallbackBox");
    const list = $("#fallbackList");
    if (!box || !list) return;
    try {
      const res = await api("/rest/v1/messages?select=id,name,phone,message,created_at&page=eq.checkout-fallback&order=created_at.desc&limit=100");
      if (!res.ok) { box.hidden = true; list.innerHTML = ""; return; }
      const rows = await res.json();
      if (!Array.isArray(rows) || !rows.length) { box.hidden = true; list.innerHTML = ""; return; }
      box.hidden = false;
      list.innerHTML = rows
        .map((r) => '<article class="fb-item"><div class="fb-head"><b>' + esc(r.name) + "</b><span>" + esc(r.phone) + '</span><span class="muted">' + dateStr(r.created_at) + "</span></div><pre>" + esc(r.message) + "</pre></article>")
        .join("");
    } catch (e) {
      box.hidden = true;
    }
  }

  function paintStats() {
    const sales = orders.filter((o) => o.status !== "canceled").reduce((s, o) => s + Number(o.total || 0), 0);
    $("#statCount") && ($("#statCount").textContent = orders.length);
    $("#statNew") && ($("#statNew").textContent = orders.filter((o) => (o.status || "new") === "new").length);
    $("#statSales") && ($("#statSales").textContent = money(sales));
  }

  function dateStr(d) {
    if (!d) return "—";
    try {
      return new Date(d).toLocaleString("ar-EG-u-nu-latn", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });
    } catch (e) { return d; }
  }

  function itemsHTML(items) {
    if (!Array.isArray(items) || !items.length) return "—";
    return items.map((it) => esc(it.name || "") + " — " + esc(it.color || "") + " · مقاس " + esc(it.size || "") + " · الكمية " + esc(it.qty || 1)).join("<br>");
  }

  function callCustomer(o) {
    const p = String(o.phone || "").replace(/\D/g, "");
    const intl = p.startsWith("20") ? p : "20" + p.replace(/^0/, "");
    return "tel:+" + intl;
  }

  function render() {
    const body = $("#adminRows");
    const empty = $("#adminEmpty");
    if (!body) return;
    if (!view.length) {
      body.innerHTML = "";
      if (empty) empty.hidden = false;
      return;
    }
    if (empty) empty.hidden = true;
    body.innerHTML = view
      .map((o) => {
        const st = o.status || "new";
        const dot = DOT[st] || "#39d98a";
        const items = itemsOf(o);
        const first = items[0];
        const itemsLine = first
          ? esc(first.name || "") + " — " + esc(first.color || "") + " · مقاس " + esc(first.size || "") + " · الكمية " + esc(first.qty || 1) +
            (items.length > 1 ? " · +" + (items.length - 1) + " تاني" : "")
          : "مفيش تفاصيل منتج";
        const addr = String(o.address || "");
        return `<article class="adm-card adm-order" data-code="${esc(o.order_code)}">
          <div class="adm-order-top">
            <span class="adm-tile" style="--tint:${dot}" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M6 8h12l-1 12H7L6 8Z"/><path d="M9 8V6.5a3 3 0 0 1 6 0V8"/></svg>
            </span>
            <div class="adm-order-main">
              <h3 class="adm-name o-name">${esc(o.name) || "—"}</h3>
              <p class="adm-status"><i class="dot" style="--dot:${dot}"></i><span>${LABELS[st] || st}</span><span>·</span><span>${dateStr(o.created_at)}</span></p>
            </div>
            <span class="adm-amount o-total">${money(o.total)}</span>
          </div>
          <div class="adm-meta">
            <span class="adm-pill adm-pill-code o-code">${esc(o.order_code) || "—"}</span>
            ${o.gov ? `<span class="adm-pill">${esc(o.gov)}</span>` : ""}
            <span class="adm-pill o-phone">${esc(o.phone) || "—"}</span>
          </div>
          <p class="adm-items-line o-items">${itemsLine}</p>
          ${addr ? `<p class="adm-items-line">${esc(addr.slice(0, 90))}${addr.length > 90 ? "…" : ""}</p>` : ""}
          <div class="adm-order-actions">
            <select class="status-select" data-status="${st}" data-act="status" aria-label="حالة الطلب">
              ${Object.keys(LABELS).map((k) => `<option value="${k}"${k === st ? " selected" : ""}>${LABELS[k]}</option>`).join("")}
            </select>
            <a class="adm-mini" href="${callCustomer(o)}" aria-label="اتصال بالعميل" title="اتصال بالعميل">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M6 3h3l2 5-2.5 1.5a11 11 0 0 0 5 5L15 12l5 2v3a2 2 0 0 1-2.2 2A16 16 0 0 1 4 5.2 2 2 0 0 1 6 3Z"/></svg>
              اتصال
            </a>
            <button class="adm-mini" type="button" data-act="copy" aria-label="انسخ رقم الطلب" title="انسخ رقم الطلب">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/></svg>
              انسخ
            </button>
          </div>
        </article>`;
      })
      .join("");
  }

  /* تبويب المنتجات: كروت من data.js نفسه، فمفيش نسخة تانية من البيانات */
  function renderProducts() {
    const box = $("#productList");
    if (!box) return;
    const list = Array.isArray(window.XSUIT_PRODUCTS) ? window.XSUIT_PRODUCTS : [];
    if (!list.length) {
      box.innerHTML = '<div class="adm-empty"><p>مفيش منتجات مسجلة في data.js.</p></div>';
      return;
    }
    box.innerHTML = list
      .map((p) => {
        const colors = (p.colors || [])
          .map((c) => `<span class="adm-pill"><i style="display:inline-block;width:9px;height:9px;border-radius:50%;background:${esc(c.hex)};margin-inline-end:6px;vertical-align:middle"></i>${esc(c.name)}</span>`)
          .join("");
        const sizes = (p.sizes || []).map((s) => `<span class="adm-pill">${esc(s.label)} · ${esc(s.weight || "")}</span>`).join("");
        const first = (p.colors || [])[0] || {};
        const img = first.card || first.img || "";
        return `<article class="adm-card adm-order">
          <div class="adm-order-top">
            <span class="adm-tile adm-tile-img">${img ? `<img src="${esc(img)}.webp" alt="${esc(p.name)}" loading="lazy">` : ""}</span>
            <div class="adm-order-main">
              <h3 class="adm-name">${esc(p.name)}</h3>
              <p class="adm-status">${esc(p.sub || "")}</p>
            </div>
            <span class="adm-amount">${money(p.price)}</span>
          </div>
          <div class="adm-meta">${colors}${sizes}</div>
          <p class="adm-items-line">${esc(p.material || "")}</p>
          <div class="adm-order-actions">
            <a class="adm-mini" href="product.html">صفحة المنتج</a>
            <a class="adm-mini" href="index.html#collection">الألوان في المتجر</a>
          </div>
        </article>`;
      })
      .join("");
  }

  /* التابات السفلية */
  function initTabs() {
    const tabs = $$(".adm-tab");
    const views = $$(".adm-view");
    if (!tabs.length) return;
    const titles = { orders: "الطلبات", products: "المنتجات", numbers: "الأرقام" };
    const go = (name) => {
      tabs.forEach((t) => {
        const on = t.dataset.tab === name;
        t.classList.toggle("on", on);
        if (on) t.setAttribute("aria-current", "page");
        else t.removeAttribute("aria-current");
      });
      views.forEach((v) => { v.hidden = v.dataset.view !== name; });
      const tt = $("#viewTitle");
      if (tt) tt.textContent = titles[name] || "";
    };
    tabs.forEach((t) => t.addEventListener("click", () => go(t.dataset.tab)));
    renderProducts();
    go("orders");
  }

  const itemsOf = (o) => (Array.isArray(o.items) ? o.items : []);

  /* بيجمع الفلاتر من الطلبات نفسها، عشان متبقاش قايمة ثابتة */
  function fillFilter(sel, values, allLabel) {
    const el = $(sel);
    if (!el) return;
    const cur = el.value;
    const list = Array.from(new Set(values.filter(Boolean))).sort();
    el.innerHTML = '<option value="">' + allLabel + "</option>" + list.map((v) => '<option value="' + esc(v) + '">' + esc(v) + "</option>").join("");
    if (list.indexOf(cur) >= 0) el.value = cur;
  }

  function buildFilters() {
    fillFilter("#govFilter", orders.map((o) => o.gov), "كل المحافظات");
    fillFilter("#colorFilter", [].concat(...orders.map((o) => itemsOf(o).map((i) => i.color))), "كل الألوان");
    fillFilter("#sizeFilter", [].concat(...orders.map((o) => itemsOf(o).map((i) => i.size))), "كل المقاسات");
  }

  function applyFilters() {
    const q = ($("#q") && $("#q").value.trim().toLowerCase()) || "";
    const st = ($("#statusFilter") && $("#statusFilter").value) || "";
    const gv = ($("#govFilter") && $("#govFilter").value) || "";
    const cl = ($("#colorFilter") && $("#colorFilter").value) || "";
    const sz = ($("#sizeFilter") && $("#sizeFilter").value) || "";
    view = orders.filter((o) => {
      const hitQ = !q || [o.order_code, o.name, o.phone, o.gov, o.address].join(" ").toLowerCase().includes(q);
      const hitS = !st || (o.status || "new") === st;
      const hitG = !gv || o.gov === gv;
      const items = itemsOf(o);
      const hitC = !cl || items.some((i) => i.color === cl);
      const hitZ = !sz || items.some((i) => i.size === sz);
      return hitQ && hitS && hitG && hitC && hitZ;
    });
    render();
    paintBreakdown();
  }

  /* ملخص سريع: إيه اللي بيتباع فعلًا (بالقطعة مش بالطلب) */
  function paintBreakdown() {
    const box = $("#breakdown");
    if (!box) return;
    const count = (getKey) => {
      const m = {};
      view.filter((o) => (o.status || "new") !== "canceled").forEach((o) => {
        itemsOf(o).forEach((it) => {
          const k = getKey(o, it);
          if (!k) return;
          m[k] = (m[k] || 0) + Number(it.qty || 1);
        });
      });
      return Object.entries(m).sort((a, b) => b[1] - a[1]);
    };
    const paint = (sel, pairs) => {
      const el = $(sel);
      if (!el) return;
      el.innerHTML = pairs.length
        ? pairs.slice(0, 6).map(([k, v]) => "<li><span>" + esc(k) + "</span><b>" + v + "</b></li>").join("")
        : '<li class="bd-empty">مفيش بيانات</li>';
    };
    paint("#bdColors", count((o, it) => it.color));
    paint("#bdSizes", count((o, it) => it.size));
    paint("#bdGovs", count((o) => o.gov));
    box.hidden = !view.length;
  }

  async function setStatus(code, status, sel) {
    const row = orders.find((o) => o.order_code === code);
    if (!row) return;
    const prev = row.status;
    row.status = status;
    if (sel) sel.dataset.status = status;
    paintStats();
    if (localMode) {
      const list = readLocal();
      const hit = list.find((o) => o.id === code);
      if (hit) { hit.status = status; writeLocal(list); }
      window.XSUIT_toast && window.XSUIT_toast("تم تحديث حالة الطلب");
      return;
    }
    try {
      const res = await api("/rest/v1/" + table() + "?order_code=eq." + encodeURIComponent(code), {
        method: "PATCH",
        headers: { Prefer: "return=minimal" },
        body: JSON.stringify({ status })
      });
      if (!res.ok) throw new Error("HTTP " + res.status);
      window.XSUIT_toast && window.XSUIT_toast("تم تحديث حالة الطلب");
    } catch (e) {
      row.status = prev;
      if (sel) { sel.value = prev; sel.dataset.status = prev; }
      window.XSUIT_toast && window.XSUIT_toast("مقدرناش نحدّث الحالة");
    }
  }

  function csvCell(v) {
    const s = String(v == null ? "" : v).replace(/"/g, '""');
    return '"' + s + '"';
  }

  function exportCSV() {
    const head = ["رقم الطلب", "التاريخ", "الاسم", "الموبايل", "المحافظة", "العنوان", "المنتج", "اللون", "المقاس", "الكمية", "الإجمالي", "الحالة", "ملاحظات"];
    const rows = [];
    view.forEach((o) => {
      const items = itemsOf(o);
      if (!items.length) {
        rows.push([o.order_code, o.created_at, o.name, o.phone, o.gov, o.address, "", "", "", "", o.total, LABELS[o.status || "new"] || o.status, o.notes]);
        return;
      }
      items.forEach((it) => {
        rows.push([o.order_code, o.created_at, o.name, o.phone, o.gov, o.address,
          it.name || "", it.color || "", it.size || "", it.qty || 1, o.total,
          LABELS[o.status || "new"] || o.status, o.notes]);
      });
    });
    const csv = "\uFEFF" + [head, ...rows].map((r) => r.map(csvCell).join(",")).join("\r\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "xsuit-orders-" + new Date().toISOString().slice(0, 10) + ".csv";
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  }

  function show(which) {
    ["setupBox", "loginBox", "dashBox"].forEach((id) => {
      const el = $("#" + id);
      if (el) el.hidden = id !== which;
    });
  }

  function bindDash() {
    ["#q", "#statusFilter", "#govFilter", "#colorFilter", "#sizeFilter"].forEach((sel) => {
      const el = $(sel);
      if (!el) return;
      el.addEventListener(sel === "#q" ? "input" : "change", applyFilters);
    });
    const clear = $("#clearFilters");
    if (clear) clear.addEventListener("click", () => {
      ["#q", "#statusFilter", "#govFilter", "#colorFilter", "#sizeFilter"].forEach((sel) => { const el = $(sel); if (el) el.value = ""; });
      applyFilters();
    });
    $("#refreshBtn") && $("#refreshBtn").addEventListener("click", () => {
      if (localMode) { loadLocal(); return; }
      loadOrders().catch((e) => { if (e.message !== "auth" && readLocal().length) loadLocal(); });
    });
    $("#exportBtn") && $("#exportBtn").addEventListener("click", exportCSV);
    $("#logoutBtn") && $("#logoutBtn").addEventListener("click", () => { saveSession(null); show("loginBox"); });
    const rows = $("#adminRows");
    if (rows) {
      rows.addEventListener("change", (e) => {
        const sel = e.target.closest("select[data-act='status']");
        if (!sel) return;
        setStatus(sel.closest("[data-code]").dataset.code, sel.value, sel);
      });
      rows.addEventListener("click", async (e) => {
        const btn = e.target.closest("button[data-act='copy']");
        if (!btn) return;
        const code = btn.closest("[data-code]").dataset.code;
        try { await navigator.clipboard.writeText(code); window.XSUIT_toast && window.XSUIT_toast("تم نسخ رقم الطلب"); }
        catch (err) { window.XSUIT_toast && window.XSUIT_toast("النسخ مش متاح"); }
      });
    }
  }

  function bindMagic() {
    const btn = $("#magicBtn");
    if (!btn) return;
    btn.addEventListener("click", async () => {
      const emailEl = $("#adminEmail");
      const note = $("#magicNote");
      const err = $("#loginError");
      const email = (emailEl && emailEl.value.trim()) || "xsuitstore.official@gmail.com";
      if (emailEl && !emailEl.value.trim()) emailEl.value = email;
      if (err) err.hidden = true;
      btn.disabled = true;
      const old = btn.textContent;
      btn.textContent = "بيبعت…";
      try {
        await sendMagicLink(email);
        if (note) { note.textContent = "بعتنا لينك دخول على " + email + ". افتحه من نفس الجهاز وهتدخل على طول."; note.hidden = false; }
      } catch (ex) {
        if (err) { err.textContent = ex.message; err.hidden = false; }
      } finally {
        btn.disabled = false;
        btn.textContent = old;
      }
    });
  }

  function bindLogin() {
    const form = $("#loginForm");
    if (!form) return;
    const err = $("#loginError");
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (err) err.hidden = true;
      const email = $("#adminEmail").value.trim();
      const pass = $("#adminPass").value;
      if (!email || !pass) {
        if (err) { err.textContent = "اكتب الإيميل والباسورد."; err.hidden = false; }
        return;
      }
      const btn = $("#loginBtn");
      if (btn) { btn.disabled = true; btn.textContent = "بيدخل…"; }
      try {
        await login(email, pass);
        show("dashBox");
        await loadOrders();
      } catch (ex) {
        if (err) { err.textContent = ex.message === "auth" ? "الجلسة انتهت، سجّل دخول تاني." : ex.message; err.hidden = false; }
      } finally {
        if (btn) { btn.disabled = false; btn.textContent = "دخول"; }
      }
    });
  }

  document.addEventListener("DOMContentLoaded", async function () {
    initTabs();
    bindDash();
    if (!ready()) {
      show("setupBox");
      const btn = $("#showLocal");
      if (btn) btn.addEventListener("click", () => { show("dashBox"); loadLocal(); });
      return;
    }
    bindLogin();
    bindMagic();
    consumeHashSession();
    const s = session();
    if (s && s.access_token) {
      show("dashBox");
      try { await loadOrders(); }
      catch (e) {
        if (e.message === "auth") show("loginBox");
        else if (readLocal().length) loadLocal(); /* الداتابيز مش موصولة: نسخة المتصفح، ومعلّمة إنها غير مؤكدة */
      }
    } else {
      show("loginBox");
    }
    setInterval(() => {
      if ($("#dashBox").hidden) return;
      loadOrders().catch((e) => { if (e.message !== "auth" && readLocal().length) loadLocal(); });
    }, 60000);
  });
})();
