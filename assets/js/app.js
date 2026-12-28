/* ============================================================
   X-SUIT STORE — app.js
   ============================================================ */
(function () {
  "use strict";
  /* deploy-path marker: pushed via branch merge, no downtime */

  const CFG = window.XSUIT_CONFIG;
  const PRODUCTS = window.XSUIT_PRODUCTS;
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fmt = (n) => Number(n).toLocaleString("en-US");
  const money = (n) => fmt(n) + " " + CFG.currency;

  /* ---------------- cart store ---------------- */
  const KEY = "xsuit_cart_v1";
  const product = (id) => PRODUCTS.find((p) => p.id === id);
  const colorOf = (p, id) => (p ? p.colors.find((c) => c.id === id) || p.colors[0] : null);
  const PAGE = (p) => (p && p.page) || "product.html";
  const colorOwner = (id) => {
    for (let i = 0; i < PRODUCTS.length; i++) {
      const c = PRODUCTS[i].colors.find((x) => x.id === id);
      if (c) return { p: PRODUCTS[i], c: c };
    }
    return null;
  };

  function readCart() {
    try {
      const raw = JSON.parse(localStorage.getItem(KEY) || "[]");
      if (!Array.isArray(raw)) return [];
      return raw.filter((it) => product(it.pid) && it.qty > 0).map((it) => ({
        pid: it.pid,
        color: colorOf(product(it.pid), it.color).id,
        size: it.size,
        qty: Math.min(99, Math.max(1, parseInt(it.qty, 10) || 1))
      }));
    } catch (e) {
      return [];
    }
  }
  function writeCart(items) {
    localStorage.setItem(KEY, JSON.stringify(items));
    document.dispatchEvent(new CustomEvent("cart:change", { detail: items }));
  }
  const Cart = {
    get: readCart,
    count() { return readCart().reduce((s, i) => s + i.qty, 0); },
    subtotal() { return readCart().reduce((s, i) => s + product(i.pid).price * i.qty, 0); },
    shipping() { return readCart().length ? CFG.shippingFlat : 0; },
    total() { return this.subtotal() + this.shipping(); },
    add(pid, color, size, qty) {
      const items = readCart();
      const hit = items.find((i) => i.pid === pid && i.color === color && i.size === size);
      if (hit) hit.qty = Math.min(99, hit.qty + qty);
      else items.push({ pid, color, size, qty });
      writeCart(items);
    },
    setQty(idx, qty) {
      const items = readCart();
      if (!items[idx]) return;
      if (qty <= 0) items.splice(idx, 1);
      else items[idx].qty = Math.min(99, qty);
      writeCart(items);
    },
    setSize(idx, size) {
      const items = readCart();
      if (!items[idx]) return;
      items[idx].size = size;
      writeCart(items);
    },
    remove(idx) {
      const items = readCart();
      items.splice(idx, 1);
      writeCart(items);
    },
    clear() { writeCart([]); }
  };
  window.XSUIT_Cart = Cart;

  /* ---------------- wishlist store (قائمة الأمنيات) ---------------- */
  const WKEY = "xsuit_wish_v1";
  function readWish() {
    try {
      const raw = JSON.parse(localStorage.getItem(WKEY) || "[]");
      if (!Array.isArray(raw)) return [];
      return raw.filter((id) => !!colorOwner(id));
    } catch (e) { return []; }
  }
  function writeWish(ids) {
    localStorage.setItem(WKEY, JSON.stringify(ids));
    document.dispatchEvent(new CustomEvent("wish:change", { detail: ids }));
  }
  const Wish = {
    get: readWish,
    count() { return readWish().length; },
    has(id) { return readWish().indexOf(id) >= 0; },
    toggle(id) {
      const ids = readWish();
      const i = ids.indexOf(id);
      if (i >= 0) ids.splice(i, 1); else ids.push(id);
      writeWish(ids);
      return i < 0;
    }
  };
  window.XSUIT_Wish = Wish;

  /* ---------------- toast ---------------- */
  let toastEl, toastTimer;
  function toast(msg) {
    if (!toastEl) {
      toastEl = document.createElement("div");
      toastEl.id = "toast";
      toastEl.setAttribute("role", "status");
      toastEl.innerHTML =
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg><span></span>';
      document.body.appendChild(toastEl);
    }
    $("span", toastEl).textContent = msg;
    toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("show"), 2600);
  }
  window.XSUIT_toast = toast;

  /* ---------------- P0: scroll progress bar ---------------- */
  (function scrollBar(){
    const bar = document.createElement("div");
    bar.className = "scroll-bar";
    bar.setAttribute("aria-hidden", "true");
    document.body.appendChild(bar);
    let ticking = false;
    const paint = () => {
      const d = document.documentElement;
      const max = d.scrollHeight - d.clientHeight;
      const p = max > 0 ? Math.min(1, Math.max(0, d.scrollTop / max)) : 0;
      bar.style.transform = "scaleX(" + p + ")";
      ticking = false;
    };
    addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(paint); } }, { passive: true });
    paint();
  })();

  /* ---------------- P0: header shrink + glass ---------------- */
  (function headShrink(){
    const h = document.getElementById("head");
    if (!h) return;
    let last = 0;
    addEventListener("scroll", () => {
      const y = scrollY;
      if ((y > 48) !== (last > 48)) h.classList.toggle("small", y > 48);
      last = y;
    }, { passive: true });
  })();

  /* ---------------- P0: numbers count up once ---------------- */
  (function counters(){
    const els = $$("[data-count]");
    if (!els.length) return;
    if (!("IntersectionObserver" in window) || reduce) {
      els.forEach((el) => { el.textContent = (+el.dataset.count).toLocaleString("ar-EG") + (el.dataset.suffix || ""); });
      return;
    }
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      if (!e.isIntersecting) return;
      io.unobserve(e.target);
      const el = e.target, to = +el.dataset.count, suffix = el.dataset.suffix || "";
      const t0 = performance.now(), dur = 900;
      const step = (t) => {
        const p = Math.min(1, (t - t0) / dur);
        el.textContent = Math.round(to * (1 - Math.pow(1 - p, 3))).toLocaleString("ar-EG") + suffix;
        if (p < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    }), { threshold: 0.5 });
    els.forEach((el) => io.observe(el));
  })();

  /* ---------------- P0: floating WhatsApp ----------------
     TODO(Nady): حط رقم واتساب بالصيغة الدولية بدون + (مثال: 201150985510).
     طول ما الرقم فاضي الزرار مش بيظهر خالص — مفيش رقم وهمي على الموقع. */
  const WA_NUMBER = "";
  const WA_TEXT = "أهلاً X-SUIT 👋 عندي سؤال على المقاس";
  (function waFloat(){
    if (!WA_NUMBER) return;
    const a = document.createElement("a");
    a.className = "wa-float";
    a.href = "https://wa.me/" + WA_NUMBER + "?text=" + encodeURIComponent(WA_TEXT);
    a.target = "_blank";
    a.rel = "noopener";
    a.setAttribute("aria-label", "كلّمنا واتساب");
    a.innerHTML = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M17.5 14.4c-.3-.2-1.8-.9-2.1-1-.3-.1-.5-.2-.7.1-.2.3-.8 1-.9 1.2-.2.2-.3.2-.6.1-1.5-.7-2.6-1.8-3.3-3.2-.2-.3 0-.5.1-.6.2-.2.5-.6.6-.8.1-.2.1-.4 0-.6-.1-.2-.7-1.7-.9-2.1-.2-.5-.5-.4-.7-.4h-.6c-.2 0-.6.1-.9.4-.3.3-1.1 1-1.1 2.5s1.1 2.9 1.2 3.1c.2.2 2.1 3.2 5.1 4.4 1.9.8 2.6.8 3.5.7.6-.1 1.8-.7 2-1.4.2-.7.2-1.3.2-1.4-.1-.1-.3-.2-.6-.4z"/><path d="M12 2a10 10 0 0 0-8.5 15.3L2 22l4.9-1.4A10 10 0 1 0 12 2zm0 18.2c-1.5 0-3-.4-4.3-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2z"/></svg><span>كلّمنا واتساب</span>';
    document.body.appendChild(a);
    const show = () => {
      const p = scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight);
      a.classList.toggle("on", p > 0.25);
    };
    addEventListener("scroll", show, { passive: true });
    show();
  })();

  /* ---------------- delivery time table (needs real times) ----------------
     TODO(Nady): املا المواعيد الحقيقية هنا. طول ما القايمة فاضية الجدول مش بيظهر. */
  const DELIVERY_TIMES = [];
  (function deliveryTable(){
    if (!DELIVERY_TIMES.length) return;
    const host = document.querySelector("[data-delivery-table]");
    if (!host) return;
    const rows = DELIVERY_TIMES.map((r) => '<tr><td>' + r.area + '</td><td>' + r.time + '</td><td>' + r.cost + '</td></tr>').join("");
    host.innerHTML = '<div class="delivery-table"><table><thead><tr><th>المنطقة</th><th>وقت التوصيل</th><th>الشحن</th></tr></thead><tbody>' + rows + '</tbody></table></div>';
  })();


  /* ---------------- header + cart badge ---------------- */
  const head = $("#head");
  function paintBadge() {
    const n = Cart.count();
    $$("[data-cart-count]").forEach((el) => {
      el.textContent = n;
      el.classList.toggle("on", n > 0);
    });
    $$("[data-cart-count-text]").forEach((el) => { el.textContent = n; });
  }
  document.addEventListener("cart:change", () => {
    paintBadge();
    const icon = $(".head-actions .icon-btn");
    if (icon) { icon.classList.remove("bump"); void icon.offsetWidth; icon.classList.add("bump"); }
    const b = $("[data-cart-count]");
    if (b) { b.classList.remove("pop"); void b.offsetWidth; b.classList.add("pop"); }
  });

  function renderWishList(ids) {
    const list = $("[data-wish-list]");
    if (!list) return;
    const empty = $("[data-wish-empty]");
    const rows = ids.map((id) => {
      const own = colorOwner(id);
      if (!own) return "";
      const p = own.p, c = own.c;
      return (
        '<div class="wish-item">' +
        '<img src="' + (c.card || c.img) + '.webp" alt="' + p.name + " " + c.name + '" loading="lazy">' +
        '<span><b><a href="' + PAGE(p) + '?color=' + id + '">' + p.name + " — " + c.name + "</a></b>" +
        '<small class="wish-price">' + money(p.price) + "</small></span>" +
        '<button class="wish-del" type="button" data-wish-remove="' + id + '">شيله</button>' +
        "</div>"
      );
    }).join("");
    list.innerHTML = rows;
    if (empty) empty.hidden = ids.length > 0;
  }

  function paintWish() {
    const ids = Wish.get();
    $$("[data-wish-count]").forEach((el) => {
      el.textContent = ids.length;
      el.classList.toggle("on", ids.length > 0);
    });
    $$(".wish-btn[data-wish]").forEach((b) => {
      const on = ids.indexOf(b.dataset.wish) >= 0;
      b.classList.toggle("on", on);
      b.setAttribute("aria-pressed", on ? "true" : "false");
    });
    renderWishList(ids);
  }
  document.addEventListener("wish:change", paintWish);

  function initWishDrawer() {
    const drawer = $("#wishDrawer"), btn = $("#wishBtn");
    if (!drawer || !btn) return;
    const close = () => {
      if (!drawer.classList.contains("open")) return;
      drawer.classList.remove("open");
      drawer.setAttribute("aria-hidden", "true");
      btn.setAttribute("aria-expanded", "false");
      document.body.classList.remove("drawer-open");
      btn.focus({ preventScroll: true });
    };
    const open = () => {
      drawer.classList.add("open");
      drawer.setAttribute("aria-hidden", "false");
      btn.setAttribute("aria-expanded", "true");
      document.body.classList.add("drawer-open");
      const first = drawer.querySelector("[data-wish-list] a");
      if (first) setTimeout(() => first.focus({ preventScroll: true }), 60);
    };
    btn.addEventListener("click", () => (drawer.classList.contains("open") ? close() : open()));
    $$("[data-wish-close]").forEach((b) => b.addEventListener("click", close));
    document.addEventListener("keydown", (e) => { if (e.key === "Escape") close(); });
    document.addEventListener("click", (e) => {
      const rm = e.target.closest("[data-wish-remove]");
      if (rm) { Wish.toggle(rm.dataset.wishRemove); return; }
      const wb = e.target.closest("[data-wish]");
      if (wb) {
        e.preventDefault();
        e.stopPropagation();
        const added = Wish.toggle(wb.dataset.wish);
        toast(added ? "ضفته لقائمة الأمنيات" : "شيلته من قائمة الأمنيات");
      }
    });
  }

  function onScrollHead() {
    if (!head) return;
    head.classList.toggle("solid", window.scrollY > 24);
  }

  /* ---------------- page ready (من غير أي شاشة تحميل) ----------------
     المحتوى بيظهر مع أول رسم للصفحة. مفيش overlay ولا انتظار لصور أو خطوط:
     الكلاس loaded بيروح على body أول ما الـDOM يجهز، فالهيرو بيتحرك فوراً. */
  function boot() {
    const go = () => {
      document.body.classList.add("loaded", "ready");
      document.body.classList.remove("leaving");
    };
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", go, { once: true });
    else go();
  }

  /* ---------------- counters ---------------- */
  function initCounters() {
    const els = $$("[data-count]");
    if (!els.length) return;
    const run = (el) => {
      const target = parseFloat(el.dataset.count);
      if (reduce) { el.textContent = fmt(target); return; }
      const t0 = performance.now(), dur = 1400;
      const tick = (t) => {
        const p = Math.min(1, (t - t0) / dur);
        const e = 1 - Math.pow(1 - p, 3);
        el.textContent = fmt(Math.round(target * e));
        if (p < 1) requestAnimationFrame(tick);
        else el.textContent = fmt(target);
      };
      requestAnimationFrame(tick);
    };
    if (!("IntersectionObserver" in window)) { els.forEach(run); return; }
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { run(e.target); io.unobserve(e.target); } }), { threshold: 0.4 });
    els.forEach((el) => io.observe(el));
  }

  /* ---------------- cursor glow ---------------- */
  function initCursor() {
    if (reduce || !window.matchMedia("(hover:hover) and (pointer:fine)").matches) return;
    const g = document.createElement("div");
    g.id = "cursorGlow";
    document.body.appendChild(g);
    let x = window.innerWidth / 2, y = window.innerHeight / 2, cx = x, cy = y, raf;
    window.addEventListener("pointermove", (e) => { x = e.clientX; y = e.clientY; }, { passive: true });
    const loop = () => {
      cx += (x - cx) * 0.12; cy += (y - cy) * 0.12;
      g.style.transform = "translate3d(" + cx + "px," + cy + "px,0) translate(-50%,-50%)";
      raf = requestAnimationFrame(loop);
    };
    loop();
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) cancelAnimationFrame(raf); else loop();
    });
  }

  /* ---------------- reveal ---------------- */
  function initReveal() {
    const els = $$(".reveal");
    if (!els.length) return;
    if (reduce || !("IntersectionObserver" in window)) {
      els.forEach((el) => el.classList.add("in"));
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -8% 0px" }
    );
    /* اللي ظاهر في أول شاشة بيظهر فوراً ومن غير أي انتظار.
       الحركة بتحصل للحاجات اللي تحت الشاشة بس. */
    const vh = window.innerHeight || document.documentElement.clientHeight;
    els.forEach((el) => {
      const r = el.getBoundingClientRect();
      if (r.top < vh * 0.92) { el.classList.add("in"); return; }
      el.classList.add("armed");
      io.observe(el);
    });
  }

  /* ---------------- parallax + progress ---------------- */
  const par = [];
  function initParallax() {
    if (reduce) return;
    $$("[data-parallax]").forEach((el) => par.push({ el, k: parseFloat(el.dataset.parallax) || 0.08 }));
    let ticking = false;
    const loop = () => {
      const vh = window.innerHeight;
      par.forEach(({ el, k }) => {
        const r = el.getBoundingClientRect();
        if (r.bottom < -200 || r.top > vh + 200) return;
        const mid = r.top + r.height / 2 - vh / 2;
        el.style.transform = "translate3d(0," + (-mid * k).toFixed(2) + "px,0)";
      });
      ticking = false;
    };
    window.addEventListener("scroll", () => {
      if (!ticking) { ticking = true; requestAnimationFrame(loop); }
    }, { passive: true });
    window.addEventListener("resize", loop, { passive: true });
    loop();
  }

  /* ---------------- tilt ---------------- */
  function initTilt() {
    if (reduce || !window.matchMedia("(hover:hover) and (pointer:fine)").matches) return;
    $$("[data-tilt]").forEach((el) => {
      const max = parseFloat(el.dataset.tilt) || 6;
      let raf;
      el.addEventListener("pointermove", (e) => {
        const r = el.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width - 0.5;
        const py = (e.clientY - r.top) / r.height - 0.5;
        cancelAnimationFrame(raf);
        raf = requestAnimationFrame(() => {
          el.style.transform = "perspective(1100px) rotateY(" + (px * max).toFixed(2) + "deg) rotateX(" + (-py * max).toFixed(2) + "deg) translateZ(0)";
        });
      });
      el.addEventListener("pointerleave", () => {
        cancelAnimationFrame(raf);
        el.style.transition = "transform .8s cubic-bezier(.22,1,.36,1)";
        el.style.transform = "perspective(1100px) rotateY(0) rotateX(0)";
        setTimeout(() => { el.style.transition = ""; }, 800);
      });
    });
  }

  /* ---------------- page transitions ---------------- */
  function initTransitions() {
    if (reduce) return;
    document.addEventListener("click", (e) => {
      const a = e.target.closest("a");
      if (!a) return;
      const href = a.getAttribute("href");
      if (!href || a.target === "_blank" || a.hasAttribute("download")) return;
      if (href.startsWith("#") || href.startsWith("http") || href.startsWith("mailto") || href.startsWith("tel")) return;
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
      e.preventDefault();
      document.body.classList.add("leaving");
      setTimeout(() => { window.location.href = href; }, 260);
    });
    window.addEventListener("pageshow", (ev) => {
      if (ev.persisted) document.body.classList.remove("leaving");
    });
  }

  /* ---------------- hero slider (٣ ألوان) ---------------- */
  function initHeroSlider() {
    const root = $("[data-hero-slider]");
    if (!root) return;
    const slides = $$(".hs-slide", root);
    const dots = $$(".hs-dot", root);
    const chip = $("[data-hs-chip]", root);
    if (slides.length < 2) return;
    let i = 0, timer = null;
    const go = (n) => {
      i = (n + slides.length) % slides.length;
      slides.forEach((s, k) => s.classList.toggle("on", k === i));
      dots.forEach((d, k) => {
        d.classList.toggle("on", k === i);
        d.setAttribute("aria-selected", k === i ? "true" : "false");
      });
      if (chip) chip.textContent = slides[i].dataset.name || "";
    };
    const stop = () => { if (timer) { clearInterval(timer); timer = null; } };
    const play = () => { if (reduce) return; stop(); timer = setInterval(() => go(i + 1), 5200); };
    dots.forEach((d, k) => d.addEventListener("click", () => { go(k); play(); }));
    $$(".hs-nav", root).forEach((b) => b.addEventListener("click", () => { go(i + (b.dataset.dir === "next" ? 1 : -1)); play(); }));
    root.addEventListener("mouseenter", stop);
    root.addEventListener("mouseleave", play);
    root.addEventListener("focusin", stop);
    root.addEventListener("focusout", play);
    document.addEventListener("visibilitychange", () => (document.hidden ? stop() : play()));
    let x0 = null;
    root.addEventListener("touchstart", (e) => { x0 = e.touches[0].clientX; stop(); }, { passive: true });
    root.addEventListener("touchend", (e) => {
      if (x0 === null) return;
      const dx = e.touches[0].clientX - x0;
      if (Math.abs(dx) > 40) go(i + (dx < 0 ? 1 : -1));
      x0 = null; play();
    }, { passive: true });
    go(0); play();
  }

  /* ---------------- product grid ---------------- */
  function renderGrid() {
    const grid = $("#collection-grid");
    if (!grid) return;
    const c0Of = (p) => p.colors[0];
    grid.className = "rack-track";
    grid.innerHTML = PRODUCTS.map((p, i) => {
      const c0 = c0Of(p);
      return '<article class="rack-item" data-d="' + (i + 1) + '" style="--c:' + c0.hex + '">' +
        '<a class="rack-hang" href="' + PAGE(p) + '" aria-label="' + p.name + '">' +
        '<img src="' + (c0.card || c0.img) + '.webp" alt="' + p.name + '" loading="lazy" width="620" height="710">' +
        "</a>" +
        '<div class="rack-body">' +
        '<span class="rack-code">موديل ' + p.code + "</span>" +
        '<h3 class="rack-title">' + p.name + "</h3>" +
        '<div class="rack-foot"><span class="rack-price">' + fmt(p.price) + " <small>" + CFG.currency + "</small></span>" +
        '<a class="rack-cta" href="' + PAGE(p) + '">اطلب</a></div>' +
        "</div></article>";
    }).join("");
    const wrap = grid.parentNode;
    if (wrap && !wrap.querySelector(".rack-rail")) {
      const rail = document.createElement("div");
      rail.className = "rack-rail";
      rail.setAttribute("aria-hidden", "true");
      wrap.insertBefore(rail, grid);
    }
    grid.addEventListener("click", (e) => {
      const item = e.target.closest(".rack-item");
      if (!item) return;
      if (e.target.closest("a")) {
        const on = item.classList.contains("on");
        if (!on) {
          e.preventDefault();
          $$(".rack-item.on", grid).forEach((x) => x.classList.remove("on"));
          item.classList.add("on");
        }
        return;
      }
      $$(".rack-item.on", grid).forEach((x) => x.classList.remove("on"));
      item.classList.add("on");
    });

    /* كل المنتجات في شبكة تحت الحاملة — كل حاجة ظاهرة من غير سحب */
    let allGrid = $("#collection-all");
    if (!allGrid) {
      allGrid = document.createElement("div");
      allGrid.className = "grid-products";
      allGrid.id = "collection-all";
      grid.parentNode.insertBefore(allGrid, grid.nextSibling);
    }
    allGrid.innerHTML = PRODUCTS.map(productCard).join("");
  }

  /* ---- quick add sheet: works on any page that renders product cards ---- */
  let quickReady = false;
  function initQuickSheet() {
    if (quickReady || !PRODUCTS || !PRODUCTS.length) return;
    quickReady = true;
  /* ---- ضيف بسرعة: شيت اختيار اللون والمقاس من غير ما تسيب الصفحة ---- */
  const qs = document.createElement("div");
  qs.setAttribute("data-qs", "");
  qs.style.cssText = "position:fixed;inset:0;z-index:120;display:none";
  qs.innerHTML =
    '<div data-qs-close style="position:absolute;inset:0;background:rgba(0,0,0,.62)"></div>' +
    '<div role="dialog" aria-modal="true" aria-label="ضيف للسلة" style="position:absolute;left:0;right:0;bottom:0;background:#0c0e11;border-top:1px solid rgba(255,255,255,.14);border-radius:16px 16px 0 0;padding:18px 16px 24px;max-height:82vh;overflow:auto;box-shadow:0 -18px 40px rgba(0,0,0,.5)">' +
    '<div style="display:flex;justify-content:space-between;align-items:center;gap:12px">' +
    '<strong data-qs-title style="font-size:1rem;font-weight:600"></strong>' +
    '<button type="button" data-qs-close aria-label="اقفل" style="background:none;border:0;color:var(--ink);font-size:1.5rem;line-height:1;cursor:pointer;padding:4px 6px">×</button></div>' +
    '<p class="tool-label" style="margin:14px 0 8px">اللون</p>' +
    '<div data-qs-colors style="display:flex;flex-wrap:wrap;gap:8px"></div>' +
    '<p class="tool-label" style="margin:16px 0 8px">المقاس</p>' +
    '<div data-qs-sizes style="display:flex;flex-wrap:wrap;gap:8px"></div>' +
    '<p data-qs-hint style="margin:14px 0 0;font-size:.78rem;color:var(--muted)">اختار مقاسك الأول.</p>' +
    '<button type="button" class="btn btn-primary" data-qs-add style="width:100%;margin-top:14px" disabled>ضيفه للسلة</button>' +
    "</div>";
  document.body.appendChild(qs);
  const qsState = { pid: null, color: null, size: null };
  const qsTitle = $("[data-qs-title]", qs);
  const qsColors = $("[data-qs-colors]", qs);
  const qsSizes = $("[data-qs-sizes]", qs);
  const qsAdd = $("[data-qs-add]", qs);
  const qsHint = $("[data-qs-hint]", qs);
  const closeQs = () => { qs.style.display = "none"; };
  const syncQs = () => {
    $$("[data-qs-color]", qs).forEach((b) => b.classList.toggle("on", b.dataset.qsColor === qsState.color));
    $$("[data-qs-size]", qs).forEach((b) => b.classList.toggle("on", b.dataset.qsSize === qsState.size));
    qsAdd.disabled = !qsState.size;
    qsHint.textContent = qsState.size ? "دوس ضيفه للسلة وهتلاقيه في السلة." : "اختار مقاسك الأول.";
  };
  const openQs = (pid) => {
    const p = product(pid);
    if (!p) return;
    qsState.pid = pid;
    qsState.color = p.colors[0].id;
    qsState.size = null;
    qsTitle.textContent = p.name;
    qsColors.innerHTML = p.colors.map((c) => '<button class="chip-btn" type="button" data-qs-color="' + c.id + '">' +
      '<i style="display:inline-block;width:10px;height:10px;border-radius:50%;background:' + c.hex + ';margin-inline-end:7px;vertical-align:middle"></i>' + c.name + "</button>").join("");
    qsSizes.innerHTML = p.sizes.map((z) => '<button class="chip-btn" type="button" data-qs-size="' + z.label + '">' + z.label + "</button>").join("");
    syncQs();
    qs.style.display = "block";
    const first = $("[data-qs-size]", qs);
    if (first) setTimeout(() => first.focus({ preventScroll: true }), 60);
  };
  qs.addEventListener("click", (e) => {
    if (e.target.closest("[data-qs-close]")) return closeQs();
    const cb = e.target.closest("[data-qs-color]");
    if (cb) { qsState.color = cb.dataset.qsColor; syncQs(); return; }
    const sb = e.target.closest("[data-qs-size]");
    if (sb) { qsState.size = sb.dataset.qsSize; syncQs(); return; }
    if (e.target.closest("[data-qs-add]")) {
      if (!qsState.size) return;
      Cart.add(qsState.pid, qsState.color, qsState.size, 1);
      toast("اتضاف للسلة — مقاس " + qsState.size);
      closeQs();
    }
  });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && qs.style.display === "block") closeQs(); });
    document.addEventListener("click", (e) => {
      const qb = e.target.closest("[data-quick]");
      if (!qb) return;
      e.preventDefault();
      openQs(qb.dataset.quick);
    });
  }

  const productCard = (p, i) => {
    const c0 = p.colors[0];
    const chips = p.colors
      .map((c) => '<i style="background:' + c.hex + '" title="' + c.name + '"></i>')
      .join("");
    return `
      <article class="card reveal" data-d="${i + 1}" style="--c:${c0.hex}">
        <a class="card-link" href="${PAGE(p)}" aria-label="${p.name}"></a>
        <span class="card-colorbar" aria-hidden="true"></span>
        <div class="card-media">
          ${p.badge ? `<span class="card-badge">${p.badge}</span>` : ""}
          <img src="${c0.card || c0.img}.webp" alt="${p.name}" loading="lazy" width="620" height="710">
        </div>
        <div class="card-body">
          <span class="card-code">موديل ${p.code}</span>
          <h2 class="card-title">${p.name}</h2>
          <p class="card-sub">${p.sub}</p>
          <div class="catalog-chips" aria-label="${p.colors.length} ألوان">${chips}</div>
          <p class="catalog-meta">${p.colors.length} ألوان · مقاسات ${p.sizes[0].label} — ${p.sizes[p.sizes.length - 1].label}</p>
          <div class="card-foot">
            <span class="card-price">${fmt(p.price)} <small>${CFG.currency}</small></span>
            <button class="card-quick" type="button" data-quick="${p.id}" aria-label="ضيف ${p.name} للسلة" style="display:inline-flex;align-items:center;gap:6px;border:1px solid var(--line-white);border-radius:999px;background:transparent;color:var(--gold);font-family:inherit;font-size:.74rem;padding:6px 10px;cursor:pointer">
              <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 6h15l-1.5 9h-12z"/><circle cx="9" cy="20" r="1"/><circle cx="18" cy="20" r="1"/><path d="M6 6 5 2H2"/></svg>
              ضيف بسرعة
            </button>
            <span class="card-go" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5M12 19l-7-7 7-7"/></svg></span>
          </div>
          <a class="card-cta" href="${PAGE(p)}">اطلب</a>
        </div>
      </article>`;
  };

  /* ---------------- صفحة كل المنتجات ---------------- */
  function initProductsPage() {
    const grid = $("#catalog-grid");
    if (!grid) return;
    const tools = $("#catalog-tools");
    const state = { size: "all", sort: "default", q: "" };
    const allSizes = [];
    PRODUCTS.forEach((p) => p.sizes.forEach((z) => { if (allSizes.indexOf(z.label) < 0) allSizes.push(z.label); }));

    const countLabel = (n) => {
      if (!n) return "مفيش نتايج";
      if (n === 1) return "منتج واحد";
      if (n === 2) return "منتجين";
      if (n <= 10) return n + " منتجات";
      return n + " منتج";
    };

    function paint() {
      let list = PRODUCTS.filter((p) => state.size === "all" || p.sizes.some((z) => z.label === state.size));
      const q = state.q.trim().toLowerCase();
      if (q) {
        list = list.filter((p) => {
          const hay = [p.code, p.name, p.sub].concat(p.colors.map((c) => c.name)).join(" ").toLowerCase();
          return hay.indexOf(q) >= 0;
        });
      }
      if (state.sort === "price-asc") list = list.slice().sort((a, b) => a.price - b.price);
      if (state.sort === "price-desc") list = list.slice().sort((a, b) => b.price - a.price);
      if (list.length) {
        grid.innerHTML = list.map(productCard).join("");
      } else {
        const safe = state.q.trim().replace(/[<>&"]/g, "");
        grid.innerHTML = '<div class="catalog-empty"><p>مفيش منتج مطابق لـ «' + safe + '»</p>' +
          '<button type="button" class="chip-btn" data-clear-search>امسح البحث</button></div>';
      }
      const count = $("#catalog-count");
      if (count) count.textContent = countLabel(list.length);
      if (tools) {
        $$("[data-size]", tools).forEach((b) => {
          const on = b.dataset.size === state.size;
          b.classList.toggle("on", on);
          b.setAttribute("aria-pressed", on ? "true" : "false");
        });
      }
    }

    if (tools && !tools.dataset.ready) {
      tools.dataset.ready = "1";
      tools.innerHTML = '<div class="tool-row">' +
        '<div class="tool-group tool-group--search"><label class="tool-label" for="catalogSearch">ابحث</label>' +
        '<input id="catalogSearch" type="search" placeholder="اسم الموديل أو اللون" autocomplete="off" enterkeyhint="search"></div>' +
        '<div class="tool-group"><span class="tool-label">المقاس</span><div class="tool-chips">' +
        ["all"].concat(allSizes).map((z) => '<button class="chip-btn" type="button" data-size="' + z + '" aria-pressed="false">' + (z === "all" ? "الكل" : z) + "</button>").join("") +
        '</div></div>' +
        '<div class="tool-group tool-group--sort"><label class="tool-label" for="catalogSort">الترتيب</label>' +
        '<select id="catalogSort"><option value="default">الافتراضي</option><option value="price-asc">الأرخص الأول</option><option value="price-desc">الأغلى الأول</option></select></div>' +
        '</div><p class="catalog-count" id="catalog-count"></p>';
      tools.addEventListener("click", (e) => {
        const b = e.target.closest("[data-size]");
        if (!b) return;
        state.size = b.dataset.size;
        paint();
      });
      tools.addEventListener("change", (e) => {
        if (e.target.id === "catalogSort") { state.sort = e.target.value; paint(); }
      });
      tools.addEventListener("input", (e) => {
        if (e.target.id === "catalogSearch") { state.q = e.target.value; paint(); }
      });
      grid.addEventListener("click", (e) => {
        if (!e.target.closest("[data-clear-search]")) return;
        state.q = "";
        const inp = $("#catalogSearch");
        if (inp) inp.value = "";
        paint();
      });
    }
    paint();
    $$("[data-year]").forEach((el) => { el.textContent = new Date().getFullYear(); });
  }

  function initHome() {
    renderGrid();
    $$("[data-year]").forEach((el) => { el.textContent = new Date().getFullYear(); });
  }

  /* ---------------- product ---------------- */
  function initProduct() {
    const params = new URLSearchParams(location.search);
    const p = product(document.body.dataset.product || params.get("p")) || PRODUCTS[0];
    if (!p) return;
    const startColor = p.colors.some((c) => c.id === params.get("color")) ? params.get("color") : p.colors[0].id;

    const state = { color: startColor, size: null, qty: 1, idx: Math.max(0, p.colors.findIndex((c) => c.id === startColor)) };

    /* ---- كل حاجة في الصفحة بتترسم من بيانات المنتج ---- */
    const swWrap = $(".swatches");
    if (swWrap) {
      swWrap.replaceChildren();
      p.colors.forEach((c) => {
        const b = document.createElement("button");
        b.className = "swatch";
        b.type = "button";
        b.dataset.color = c.id;
        b.setAttribute("aria-label", c.name);
        b.innerHTML = '<i style="background:' + c.hex + '"></i><span>' + c.name + "</span>";
        swWrap.appendChild(b);
      });
    }
    const sizeWrap = $("#sizesRow");
    if (sizeWrap) {
      sizeWrap.replaceChildren();
      p.sizes.forEach((z) => {
        const b = document.createElement("button");
        b.className = "size-btn";
        b.type = "button";
        b.dataset.size = z.id;
        b.innerHTML = "<b>" + z.label + "</b>" + (z.weight ? "<span>" + z.weight + "</span>" : "");
        sizeWrap.appendChild(b);
      });
    }
    const thumbWrap = $("#galThumbs");
    if (thumbWrap) {
      thumbWrap.replaceChildren();
      p.gallery.forEach((g) => {
        const b = document.createElement("button");
        b.type = "button";
        b.setAttribute("aria-label", g.alt);
        b.innerHTML = '<img src="' + (g.thumb || g.card || g.img) + '.webp" alt="' + g.alt + '" loading="lazy">';
        thumbWrap.appendChild(b);
      });
    }
    const pNum = $(".price-num");
    if (pNum) pNum.textContent = fmt(p.price);
    const pNote = $(".price-note");
    if (pNote) pNote.innerHTML = "شحن " + fmt(CFG.shippingFlat) + " ج.م لكل طلب<br>الإجمالي بيظهر في السلة";
    const sbPrice = $(".sb-price b");
    if (sbPrice) sbPrice.textContent = money(p.price);
    const gv = $("#galVideo");
    if (gv && !p.video) gv.remove();
    /* تلوين صورة المنتج بدرجة لون القماش لما اللون ملوش صورة لوحده */
    function hexHue(hex) {
      const h = String(hex || "").replace("#", "");
      if (h.length !== 6) return null;
      const r = parseInt(h.slice(0, 2), 16) / 255;
      const g = parseInt(h.slice(2, 4), 16) / 255;
      const b = parseInt(h.slice(4, 6), 16) / 255;
      const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
      const l = (max + min) / 2;
      if (d < 0.06 || l < 0.10) return null;            /* أبيض/أسود/رمادي فاتح: مفيش تلوين */
      let hue;
      if (max === r) hue = ((g - b) / d) % 6;
      else if (max === g) hue = (b - r) / d + 2;
      else hue = (r - g) / d + 4;
      hue = Math.round(hue * 60);
      if (hue < 0) hue += 360;
      return { hue: hue, sat: Math.min(1, d / max), light: l };
    }
    function tintImage(c) {
      const img = $(".gal-main img.on") || $(".gal-main img");
      if (!img) return;
      const info = hexHue(c && c.hex);
      const idx = p.colors.indexOf(c);
      const hasPhoto = !!(p.gallery && p.gallery[idx] && p.gallery.length >= p.colors.length);
      if (!info || hasPhoto) { img.style.filter = ""; return; }
      const rot = Math.round(info.hue - 45);
      const sat = (1.02 + info.sat * 0.45).toFixed(2);
      const bright = info.light > 0.62 ? 1.06 : info.light < 0.22 ? 0.9 : 1;
      img.style.filter = "sepia(.18) saturate(" + sat + ") hue-rotate(" + rot + "deg) brightness(" + bright + ")";
    }

    function paintColorNote() {
      const el = $("#galColorNote");
      if (!el) return;
      const c = colorOf(p, state.color);
      const idx = p.colors.indexOf(c);
      const hasPhoto = !!(p.gallery && p.gallery[idx] && p.gallery.length >= p.colors.length);
      if (hasPhoto) { el.hidden = true; el.textContent = ""; return; }
      el.hidden = false;
      el.textContent = "اللون المختار: " + c.name + " — صورة اللون لسه مش متاحة";
    }
    paintColorNote();


    const main = $("#galMain");
    const layers = main ? $$("img", main) : [];
    let front = 0;
    function paintMain(src, alt) {
      if (!layers.length) return;
      const next = layers[(front + 1) % 2];
      next.src = src;
      next.alt = alt || "";
      next.classList.add("on");
      layers[front].classList.remove("on");
      front = (front + 1) % 2;
      if (main) { main.classList.remove("swap"); void main.offsetWidth; main.classList.add("swap"); }
    }
    function setImage(idx) {
      const g = p.gallery[idx] || p.gallery[0];
      state.idx = idx;
      paintMain(g.img + ".webp", g.alt);
      $$("#galThumbs button").forEach((b, i) => b.classList.toggle("on", i === idx));
      if (idx < p.colors.length) setColor(p.colors[idx].id, false);
      $("#zoomHint") && ($("#zoomHint").dataset.src = g.img + ".webp");
    }
    function setColor(id, moveImage) {
      const c = p.colors.find((x) => x.id === id) || p.colors[0];
      state.color = c.id;
      $$(".swatch").forEach((s) => s.classList.toggle("on", s.dataset.color === c.id));
      const nameEl = $("#colorName");
      if (nameEl) nameEl.textContent = c.name;
      if (moveImage !== false && p.gallery[p.colors.indexOf(c)]) setImage(p.colors.indexOf(c));
      paintColorNote();
      tintImage(c);
      const sb = $("#stickyColor");
      if (sb) sb.textContent = c.name;
      if (typeof renderBundle === "function") renderBundle();
      const pw = $("#pdpWish");
      if (pw) {
        pw.dataset.wish = c.id;
        const on = Wish.has(c.id);
        pw.classList.toggle("on", on);
        pw.setAttribute("aria-pressed", on ? "true" : "false");
        pw.setAttribute("aria-label", "احفظ " + c.name + " في قائمة الأمنيات");
      }
    }
    function setSize(id) {
      state.size = id;
      $$(".size-btn").forEach((b) => b.classList.toggle("on", b.dataset.size === id));
      const sb = $("#stickySize");
      if (sb) sb.textContent = id || "اختار المقاس";
    }
    function setQty(n) {
      state.qty = Math.min(99, Math.max(1, n));
      const q = $("#qtyVal");
      if (q) q.textContent = state.qty;
    }

    if (main) {
      for (let i = 0; i < 2; i++) {
        const img = document.createElement("img");
        img.decoding = "async";
        main.appendChild(img);
      }
      layers.push.apply(layers, $$("img", main));
      layers[0].src = p.gallery[state.idx].img + ".webp";
      layers[0].alt = p.gallery[state.idx].alt;
      layers[0].classList.add("on");
      /* الطبقة التانية بتاخد نفس الصورة من الأول عشان مايفضلش src فاضي */
      if (layers[1]) { layers[1].src = layers[0].src; layers[1].alt = layers[0].alt; }
      $$("#galThumbs button").forEach((b, i) => b.classList.toggle("on", i === state.idx));
      main.addEventListener("click", () => openLightbox(layers[front].src, layers[front].alt));
    }

    $$(".swatch").forEach((s) => s.addEventListener("click", () => setColor(s.dataset.color)));
    $$("#galThumbs button").forEach((b, i) => b.addEventListener("click", () => setImage(i)));
    $$(".size-btn").forEach((b) => b.addEventListener("click", () => setSize(b.dataset.size)));
    $("#qtyMinus") && $("#qtyMinus").addEventListener("click", () => setQty(state.qty - 1));
    $("#qtyPlus") && $("#qtyPlus").addEventListener("click", () => setQty(state.qty + 1));

    function requireSize() {
      if (state.size) return true;
      const row = $("#sizesRow");
      if (row) {
        row.animate(
          [{ transform: "translateX(0)" }, { transform: "translateX(-6px)" }, { transform: "translateX(6px)" }, { transform: "translateX(0)" }],
          { duration: 320, easing: "ease-in-out" }
        );
      }
      toast("اختار المقاس الأول");
      return false;
    }
    function addToCart(btn) {
      if (!requireSize()) return;
      Cart.add(p.id, state.color, state.size, state.qty);
      toast("ضفت للسلة");
      if (btn) {
        const old = btn.dataset.label || btn.innerHTML;
        btn.dataset.label = old;
        btn.innerHTML = "في السلة ✓";
        btn.disabled = true;
        setTimeout(() => { btn.innerHTML = old; btn.disabled = false; }, 1500);
      }
    }
    $("#addBtn") && $("#addBtn").addEventListener("click", (e) => addToCart(e.currentTarget));
    $("#stickyAdd") && $("#stickyAdd").addEventListener("click", (e) => { addToCart(e.currentTarget); });

    /* اشتري دلوقتي: بيضيف المقاس واللون المختارين وبيمشي على صفحة الطلب */
    $("#buyNow") && $("#buyNow").addEventListener("click", () => {
      if (!requireSize()) return;
      Cart.add(p.id, state.color, state.size, state.qty);
      location.href = "checkout.html";
    });

    /* اشتري معاه: باقي الألوان، وبياخد نفس المقاس اللي اختاره فوق */
    function renderBundle() {
      const grid = $("#bundleGrid");
      if (!grid) return;
      grid.replaceChildren();
      p.colors
        .filter((c) => c.id !== state.color)
        .forEach((c) => {
          const card = document.createElement("article");
          card.className = "bundle-card reveal";
          card.innerHTML =
            '<div class="bundle-media"><img src="' + (c.card || c.img) + '.webp" alt="' + p.name + " — " + c.name + '" loading="lazy" width="620" height="710"></div>' +
            '<div class="bundle-body">' +
            '<span class="bundle-name"><i style="background:' + c.hex + '"></i>' + c.name + "</span>" +
            '<span class="bundle-price">' + fmt(p.price) + " <small>" + CFG.currency + "</small></span>" +
            '<button class="bundle-add" type="button" data-add-color="' + c.id + '">ضيفه للسلة</button>' +
            "</div>";
          grid.appendChild(card);
        });
    }
    renderBundle();
    const bundleSec = $("#bundle");
    if (bundleSec && (!p.gallery || p.gallery.length < 2)) bundleSec.remove();
    const bundleGrid = $("#bundleGrid");
    if (bundleGrid) {
      bundleGrid.addEventListener("click", (e) => {
        const btn = e.target.closest("[data-add-color]");
        if (!btn) return;
        if (!requireSize()) return;
        Cart.add(p.id, btn.dataset.addColor, state.size, 1);
        const name = (p.colors.find((c) => c.id === btn.dataset.addColor) || {}).name || "";
        toast("ضفت " + name + " للسلة");
        btn.textContent = "في السلة ✓";
        btn.disabled = true;
        setTimeout(() => { btn.textContent = "ضيفه للسلة"; btn.disabled = false; }, 1600);
      });
    }
    $$("[data-acc]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const item = btn.closest(".acc-item");
        const panel = $(".acc-panel", item);
        const open = item.classList.toggle("open");
        panel.style.height = open ? panel.scrollHeight + "px" : "0px";
        if (open) {
          $$(".acc-item.open").forEach((other) => {
            if (other !== item) {
              other.classList.remove("open");
              $(".acc-panel", other).style.height = "0px";
            }
          });
        }
      });
    });

    /* ---- شوف كمان: قطع تانية من نفس المجموعة (بتترسم هنا عشان تشتغل في كل صفحات المنتجات) ---- */
    const moreAnchor = $("#reviews");
    if (moreAnchor && !$("#more")) {
      const idxP = PRODUCTS.findIndex((x) => x.id === p.id);
      const picks = [];
      for (let k = 1; k < PRODUCTS.length && picks.length < 4; k++) {
        const cand = PRODUCTS[(idxP + k) % PRODUCTS.length];
        if (cand && cand.id !== p.id && !picks.some((x) => x.id === cand.id)) picks.push(cand);
      }
      if (picks.length) {
        const nums = $$(".section-num").map((e) => parseInt(e.textContent, 10) || 0);
        const num = String((nums.length ? Math.max.apply(null, nums) : 0) + 1).padStart(2, "0");
        const sec = document.createElement("section");
        sec.className = "sec";
        sec.id = "more";
        sec.style.paddingTop = "0";
        sec.innerHTML = '<div class="wrap"><div class="sec-head"><div class="reveal">' +
          '<span class="section-num">' + num + "</span>" +
          '<h2 class="h2" style="margin-top:10px">شوف <em>كمان</em></h2></div>' +
          '<p class="lead reveal" data-d="1">قطع تانية من نفس المجموعة — نفس الخامة ونفس القصة.</p></div>' +
          '<div class="grid-products" id="moreGrid"></div></div>';
        moreAnchor.parentNode.insertBefore(sec, moreAnchor.nextSibling);
        const mg = $("#moreGrid");
        if (mg) mg.innerHTML = picks.map(productCard).join("");
      }
    }

    const sb = $("#stickyBuy");
    if (sb) {
      const anchor = $("#buyRow");
      const io = new IntersectionObserver(
        (es) => es.forEach((e) => sb.classList.toggle("show", !e.isIntersecting)),
        { threshold: 0 }
      );
      if (anchor) io.observe(anchor);
    }
    const stk = $("[data-pdp-sticker]");
    if (stk && p.compare) {
      const off = Math.round((1 - p.price / p.compare) * 100);
      if (off > 0) { stk.innerHTML = "-" + off + "%<small>خصم</small>"; stk.hidden = false; }
    }
    setColor(state.color, false);
    setQty(1);
    setSize(null);
  }

  /* ---------------- lightbox ---------------- */
  function openLightbox(src, alt) {
    let lb = $("#lightbox");
    if (!lb) {
      lb = document.createElement("div");
      lb.id = "lightbox";
      lb.className = "lightbox";
      lb.innerHTML =
        '<button class="close" aria-label="إغلاق"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg></button><img alt="">';
      document.body.appendChild(lb);
      const close = () => lb.classList.remove("on");
      $(".close", lb).addEventListener("click", close);
      lb.addEventListener("click", (e) => { if (e.target === lb) close(); });
      document.addEventListener("keydown", (e) => { if (e.key === "Escape") close(); });
    }
    const img = $("img", lb);
    img.src = src;
    img.alt = alt || "";
    requestAnimationFrame(() => lb.classList.add("on"));
  }

  /* ---------------- cart page ---------------- */
  function rowHTML(it, idx) {
    const p = product(it.pid);
    const c = colorOf(p, it.color);
    const sizes = p.sizes
      .map((s) => `<option value="${s.id}"${s.id === it.size ? " selected" : ""}>مقاس ${s.label}</option>`)
      .join("");
    return `
      <div class="cart-row" data-idx="${idx}">
        <div class="thumb"><img src="${c.img}.webp" alt="${p.name} ${c.name}" width="200" height="250"></div>
        <div class="cart-main">
          <div class="cart-top">
            <div>
              <div class="cart-name">${p.name}</div>
              <div class="cart-meta">${c.name} · ${money(p.price)} للقطعة</div>
            </div>
            <div class="cart-line-price">${money(p.price * it.qty)}</div>
          </div>
          <div class="cart-controls">
            <div class="qty">
              <button type="button" data-act="dec" aria-label="تقليل الكمية">−</button>
              <span>${it.qty}</span>
              <button type="button" data-act="inc" aria-label="زيادة الكمية">+</button>
            </div>
            <select class="mini-select" data-act="size" aria-label="المقاس">${sizes}</select>
            <button type="button" class="link-btn" data-act="remove">إزالة</button>
          </div>
        </div>
      </div>`;
  }

  function paintTotals() {
    const sub = Cart.subtotal(), ship = Cart.shipping(), tot = Cart.total();
    const set = (sel, v) => { const el = $(sel); if (el) el.textContent = v; };
    set("[data-sub]", money(sub));
    set("[data-ship]", Cart.count() ? money(ship) : "—");
    set("[data-total]", money(tot));
    $$("[data-cart-count-text]").forEach((el) => { el.textContent = Cart.count(); });
    const empty = Cart.count() === 0;
    $$("[data-checkout-link]").forEach((a) => {
      a.classList.toggle("is-off", empty);
      if (empty) a.setAttribute("aria-disabled", "true");
      else a.removeAttribute("aria-disabled");
    });
  }

  function initCart() {
    const list = $("#cartList");
    const emptyBox = $("#cartEmpty");
    const layout = $("#cartLayout");
    function render(animate) {
      const items = Cart.get();
      if (!items.length) {
        if (list) list.innerHTML = "";
        if (emptyBox) emptyBox.hidden = false;
        if (layout) layout.hidden = true;
        paintTotals();
        return;
      }
      if (emptyBox) emptyBox.hidden = true;
      if (layout) layout.hidden = false;
      if (list) list.innerHTML = items.map(rowHTML).join("");
      paintTotals();
    }
    render();

    if (list) {
      list.addEventListener("click", (e) => {
        const btn = e.target.closest("[data-act]");
        if (!btn || btn.tagName === "SELECT") return;
        const row = btn.closest(".cart-row");
        const idx = +row.dataset.idx;
        const items = Cart.get();
        const it = items[idx];
        if (!it) return;
        const act = btn.dataset.act;
        if (act === "inc") Cart.setQty(idx, it.qty + 1);
        else if (act === "dec") {
          if (it.qty === 1) {
            row.classList.add("removing");
            setTimeout(() => Cart.setQty(idx, 0), 300);
          } else Cart.setQty(idx, it.qty - 1);
        } else if (act === "remove") {
          row.classList.add("removing");
          setTimeout(() => Cart.remove(idx), 300);
        }
      });
      list.addEventListener("change", (e) => {
        const sel = e.target.closest("select[data-act='size']");
        if (!sel) return;
        Cart.setSize(+sel.closest(".cart-row").dataset.idx, sel.value);
      });
    }
    document.addEventListener("cart:change", () => {
      const items = Cart.get();
      const rows = list ? $$(".cart-row", list) : [];
      // إعادة الرسم الكامل لما يتغير عدد الصفوف
      if (rows.length !== items.length) render(true);
      else paintTotals();
    });
    $$("[data-year]").forEach((el) => { el.textContent = new Date().getFullYear(); });
  }

  /* ---------------- checkout ---------------- */
  const GOVS = ["القاهرة","الجيزة","الإسكندرية","القليوبية","الشرقية","الدقهلية","الغربية","المنوفية","البحيرة","كفر الشيخ","دمياط","بورسعيد","الإسماعيلية","السويس","شمال سيناء","جنوب سيناء","بني سويف","الفيوم","المنيا","أسيوط","سوهاج","قنا","الأقصر","أسوان","البحر الأحمر","الوادي الجديد","مطروح"];

  function genOrderId() {
    const d = new Date();
    const p = (n) => String(n).padStart(2, "0");
    const abc = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    let r = "";
    for (let i = 0; i < 4; i++) r += abc[Math.floor(Math.random() * abc.length)];
    return "XS-" + String(d.getFullYear()).slice(2) + p(d.getMonth() + 1) + p(d.getDate()) + "-" + r;
  }

  function itemsText(items) {
    return items
      .map((it) => {
        const p = product(it.pid);
        const c = colorOf(p, it.color);
        return p.name + " — اللون: " + c.name + " · المقاس: " + it.size + " · الكمية: " + it.qty + " — " + money(p.price * it.qty);
      })
      .join("\n");
  }

  function orderMessage(data, id) {
    const items = Cart.get();
    return [
      "طلب جديد — " + CFG.storeName,
      "رقم الطلب: " + id,
      "",
      "الاسم: " + data.name,
      "الموبايل: " + data.phone,
      "المحافظة: " + data.gov,
      "العنوان: " + data.address,
      data.notes ? "ملاحظات: " + data.notes : "",
      "",
      "—————————",
      itemsText(items),
      "—————————",
      "الإجمالي الفرعي: " + money(Cart.subtotal()),
      "الشحن: " + money(Cart.shipping()),
      "الإجمالي عند الاستلام: " + money(Cart.total()),
      "",
      "الدفع عند الاستلام"
    ].filter((l) => l !== "").join("\n");
  }

  function dbReady() {
    const db = CFG.db || {};
    return !!(db.url && db.anonKey);
  }

  function submitSupabase(row) {
    const db = CFG.db;
    const base = String(db.url).replace(/\/$/, "");
    return fetch(base + "/rest/v1/" + (db.table || "orders"), {
      method: "POST",
      headers: {
        apikey: db.anonKey,
        Authorization: "Bearer " + db.anonKey,
        "Content-Type": "application/json",
        Prefer: "return=minimal"
      },
      body: JSON.stringify(row)
    }).then((res) => {
      if (!res.ok) throw new Error("HTTP " + res.status);
      return true;
    });
  }

  /* ---------- طلبات محفوظة على المتصفح (fallback من غير داتابيز) ---------- */
  const LOCAL_KEY = "xsuit_orders_local_v1";

  function readLocalOrders() {
    try {
      const raw = JSON.parse(localStorage.getItem(LOCAL_KEY) || "[]");
      return Array.isArray(raw) ? raw : [];
    } catch (e) { return []; }
  }
  function saveLocalOrder(rec) {
    const list = readLocalOrders().filter((o) => o.id !== rec.id);
    list.unshift(rec);
    localStorage.setItem(LOCAL_KEY, JSON.stringify(list.slice(0, 300)));
  }
  function markLocalSynced(id, synced) {
    const list = readLocalOrders();
    const hit = list.find((o) => o.id === id);
    if (!hit) return;
    hit.synced = synced;
    localStorage.setItem(LOCAL_KEY, JSON.stringify(list));
  }
  window.XSUIT_LocalOrders = { read: readLocalOrders, key: LOCAL_KEY };
  /* ---------- مكان لوجو الهيرو (بيتركب بعدين من غير ما نلمس الشكل) ---------- */
  window.XSUIT_HeroLogo = {
    mount(html) {
      const el = $("#heroLogo");
      if (!el) return null;
      el.innerHTML = html;
      el.hidden = false;
      document.body.classList.add("has-hero-logo");
      return el;
    },
    play() {
      const el = $("#heroLogo");
      if (!el || el.hidden) return;
      document.body.classList.add("hero-logo-play");
      const chars = el.querySelectorAll(".lchar");
      const cs = getComputedStyle(el);
      const dur = parseFloat(cs.getPropertyValue("--logo-char-dur")) || 0.62;
      const stagger = parseFloat(cs.getPropertyValue("--logo-stagger")) || 0.09;
      const hold = parseFloat(cs.getPropertyValue("--logo-hold")) || 0.4;
      chars.forEach((c, i) => { c.style.transitionDelay = (i * stagger).toFixed(3) + "s"; });
      return (chars.length * stagger) + dur + hold;
    },
    reset() {
      document.body.classList.remove("has-hero-logo", "hero-logo-play");
      const el = $("#heroLogo");
      if (el) { el.innerHTML = ""; el.hidden = true; }
    }
  };


  function submitOrder(payload, row) {
    if (dbReady()) return submitSupabase(row).then(() => ({ mode: "remote" }));
    const f = CFG.forms || {};
    if (f.mode === "appsScript" && f.appsScriptUrl) {
      return fetch(f.appsScriptUrl, {
        method: "POST",
        mode: "no-cors",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify(payload)
      }).then(() => ({ mode: "remote" }));
    }
    /* مفيش داتابيز ولا شيت: الطلب بيتحفظ على المتصفح، وصفحة الشكر بتطلع
       زرار يبعته للمتجر بالإيميل عشان مفيش أوردر يضيع. */
    return Promise.resolve({ mode: "local" });
  }

  function delay(ms) { return new Promise((r) => setTimeout(r, ms)); }

  /* نسخة بأقل بيانات: لو الطلب اتضرب بسبب حقل زيادة، ده بيمشي */
  function minimalRow(row) {
    const itemsTxt = (row.items || []).map((i) => i.name + " — " + i.color + " · مقاس " + i.size + " × " + i.qty).join(" | ");
    return {
      order_code: row.order_code,
      name: row.name,
      phone: row.phone,
      gov: row.gov,
      address: row.address,
      notes: (row.notes ? row.notes + " | " : "") + itemsTxt,
      total: row.total,
      status: "new"
    };
  }

  /* لو الداتابيز رفضت الطلب: إعادة محاولة، وبعدين بأقل بيانات، وبعدين على جدول
     الرسائل (نفس مسار فورم التواصل) — عشان مفيش طلب يتوه ومفيش عميل يوصل لطريق مسدود. */
  function saveFallback(row, data, id) {
    const attempts = [
      () => delay(700).then(() => submitSupabase(row)).then(() => "remote"),
      () => delay(1700).then(() => submitSupabase(row)).then(() => "remote"),
      () => submitSupabase(minimalRow(row)).then(() => "remote"),
      () => submitMessage({ name: data.name, phone: data.phone, message: orderMessage(data, id), page: "checkout-fallback" }).then(() => "messages")
    ];
    return attempts
      .reduce((p, fn) => p.catch(fn), Promise.reject(new Error("start")))
      .catch(() => null);
  }

  function initCheckout() {
    const items = Cart.get();
    if (!items.length) {
      if ($("#checkoutBody")) $("#checkoutBody").hidden = true;
      if ($("#checkoutEmpty")) $("#checkoutEmpty").hidden = false;
      return;
    }
    const govSel = $("#gov");
    if (govSel && !govSel.options.length) {
      govSel.innerHTML = '<option value="" disabled selected>اختار المحافظة</option>' + GOVS.map((g) => `<option value="${g}">${g}</option>`).join("");
    }

    function colorOptions(p, sel) {
      return p.colors.map((c) => `<option value="${c.id}"${c.id === sel ? " selected" : ""}>${c.name}</option>`).join("");
    }
    function sizeOptions(p, sel) {
      return p.sizes.map((s) => `<option value="${s.id}"${s.id === sel ? " selected" : ""}>مقاس ${s.label}</option>`).join("");
    }
    function renderItems() {
      const list = $("#checkItems");
      if (!list) return;
      list.innerHTML = Cart.get()
        .map((it, idx) => {
          const p = product(it.pid);
          const c = colorOf(p, it.color);
          return `<div class="check-item" data-idx="${idx}">
            <div class="thumb"><img src="${c.img}.webp" alt="${p.name} ${c.name}" width="140" height="175"></div>
            <div>
              <div class="ci-name">${p.name}</div>
              <div class="ci-meta">${c.name} · ${money(p.price)} للقطعة</div>
              <div class="ci-opts">
                <select class="mini-select" data-act="color" aria-label="اللون">${colorOptions(p, it.color)}</select>
                <select class="mini-select" data-act="size" aria-label="المقاس">${sizeOptions(p, it.size)}</select>
                <div class="qty qty-sm">
                  <button type="button" data-act="dec" aria-label="تقليل الكمية">−</button>
                  <span>${it.qty}</span>
                  <button type="button" data-act="inc" aria-label="زيادة الكمية">+</button>
                </div>
                <span class="ci-price">${money(p.price * it.qty)}</span>
              </div>
            </div>
          </div>`;
        })
        .join("");
      const sum = $("#checkSummary");
      if (sum) {
        sum.innerHTML = Cart.get()
          .map((it) => {
            const p = product(it.pid);
            const c = colorOf(p, it.color);
            return `<div class="check-item">
              <div class="thumb"><img src="${c.img}.webp" alt="${p.name} ${c.name}" width="140" height="175"></div>
              <div>
                <div class="ci-name">${p.name}</div>
                <div class="ci-meta">${c.name} · مقاس ${it.size} · ${it.qty} قطعة</div>
                <div class="ci-row"><span class="ci-price">${money(p.price * it.qty)}</span></div>
              </div>
            </div>`;
          })
          .join("");
      }
    }
    function paint() {
      const set = (sel, v) => { const el = $(sel); if (el) el.textContent = v; };
      set("[data-sub]", money(Cart.subtotal()));
      set("[data-ship]", money(Cart.shipping()));
      set("[data-total]", money(Cart.total()));
    }
    renderItems();
    paint();

    const list = $("#checkItems");
    if (list) {
      list.addEventListener("change", (e) => {
        const sel = e.target.closest("select[data-act]");
        if (!sel) return;
        const idx = +sel.closest(".check-item").dataset.idx;
        if (sel.dataset.act === "size") Cart.setSize(idx, sel.value);
        if (sel.dataset.act === "color") {
          const it = Cart.get()[idx];
          const next = Cart.get();
          next[idx].color = sel.value;
          writeCart(next);
        }
      });
      list.addEventListener("click", (e) => {
        const btn = e.target.closest("button[data-act]");
        if (!btn) return;
        const idx = +btn.closest(".check-item").dataset.idx;
        const it = Cart.get()[idx];
        if (!it) return;
        if (btn.dataset.act === "inc") Cart.setQty(idx, it.qty + 1);
        if (btn.dataset.act === "dec") Cart.setQty(idx, it.qty - 1);
      });
    }
    document.addEventListener("cart:change", () => {
      renderItems();
      paint();
      if (!Cart.get().length) {
        if ($("#checkoutBody")) $("#checkoutBody").hidden = true;
        if ($("#checkoutEmpty")) $("#checkoutEmpty").hidden = false;
      }
    });

    const form = $("#checkForm");
    if (!form) return;
    const fields = {
      name: { el: $("#name"), test: (v) => v.trim().length >= 3 },
      phone: { el: $("#phone"), test: (v) => /^01[0125][0-9]{8}$/.test(v.replace(/[\s-]/g, "")) },
      gov: { el: $("#gov"), test: (v) => !!v },
      address: { el: $("#address"), test: (v) => v.trim().length >= 8 }
    };
    Object.values(fields).forEach((f) => {
      if (!f.el) return;
      const clear = () => f.el.closest(".field").classList.remove("err");
      f.el.addEventListener("input", clear);
      f.el.addEventListener("change", clear);
    });

    const errBox = $("#formError");
    function showError(html) {
      if (!errBox) return;
      errBox.innerHTML = html;
      errBox.hidden = false;
    }

    function readForm() {
      return {
        name: $("#name").value.trim(),
        phone: $("#phone").value.replace(/[\s-]/g, ""),
        gov: $("#gov").value,
        address: $("#address").value.trim(),
        notes: $("#notes") ? $("#notes").value.trim() : ""
      };
    }

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      if (errBox) errBox.hidden = true;
      let ok = true, first = null;
      Object.values(fields).forEach((f) => {
        if (!f.el) return;
        const good = f.test(f.el.value);
        f.el.closest(".field").classList.toggle("err", !good);
        if (!good && !first) first = f.el;
        ok = ok && good;
      });
      if (!ok) {
        if (first) {
          first.focus({ preventScroll: true });
          first.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "center" });
        }
        toast("راجع البيانات الناقصة");
        return;
      }
      const data = readForm();
      const id = genOrderId();
      const date = new Date().toISOString();
      const cartItems = Cart.get();
      const payload = {
        "form-name": "order",
        order_id: id,
        order_date: date,
        name: data.name,
        phone: data.phone,
        gov: data.gov,
        address: data.address,
        notes: data.notes,
        items: itemsText(cartItems),
        total: money(Cart.total()),
        subtotal: money(Cart.subtotal()),
        shipping: money(Cart.shipping())
      };
      const row = {
        order_code: id,
        name: data.name,
        phone: data.phone,
        gov: data.gov,
        address: data.address,
        notes: data.notes || null,
        items: cartItems.map((it) => {
          const p = product(it.pid);
          const c = colorOf(p, it.color);
          return { name: p.name, color: c.name, size: it.size, qty: it.qty, price: p.price * it.qty, unit_price: p.price };
        }),
        subtotal: Cart.subtotal(),
        shipping: Cart.shipping(),
        total: Cart.total(),
        status: "new"
      };
      const msg = orderMessage(data, id);
      const record = {
        id, date, name: data.name, phone: data.phone, gov: data.gov, address: data.address, notes: data.notes,
        items: cartItems.map((it) => {
          const p = product(it.pid); const c = colorOf(p, it.color);
          return { name: p.name, color: c.name, size: it.size, qty: it.qty, price: p.price * it.qty, img: c.img };
        }),
        subtotal: Cart.subtotal(), shipping: Cart.shipping(), total: Cart.total(), msg
      };
      record.synced = false;
      saveLocalOrder(record);
      localStorage.setItem("xsuit_last_order", JSON.stringify(record));
      $("#orderIdField") && ($("#orderIdField").value = id);
      $("#orderDateField") && ($("#orderDateField").value = date);
      $("#itemsField") && ($("#itemsField").value = itemsText(cartItems));
      $("#totalField") && ($("#totalField").value = money(Cart.total()));

      const btn = $("#submitBtn");
      if (btn) { btn.classList.add("loading"); btn.disabled = true; }
      submitOrder(payload, row)
        .then((res) => {
          const remote = !!(res && res.mode === "remote");
          record.synced = remote;
          markLocalSynced(id, remote);
          localStorage.setItem("xsuit_last_order", JSON.stringify(record));
          Cart.clear();
          window.location.href = "thank-you.html?order=" + encodeURIComponent(id);
        })
        .catch((err) => {
          const mail = "mailto:" + ((CFG.orders && CFG.orders.email) || "xsuitstore.official@gmail.com") +
            "?subject=" + encodeURIComponent("طلب جديد " + id + " — " + CFG.storeName) +
            "&body=" + encodeURIComponent(msg);
          const emailBtn = '<a class="btn btn-ghost btn-sm" href="' + mail + '" style="margin-top:12px">ابعته بالإيميل كمان</a>';
          saveFallback(row, data, id)
            .then((saved) => {
              if (!saved) throw new Error("fallback-failed");
              record.synced = saved === "remote";
              markLocalSynced(id, saved === "remote");
              localStorage.setItem("xsuit_last_order", JSON.stringify(record));
              Cart.clear();
              window.location.href = "thank-you.html?order=" + encodeURIComponent(id) + (saved === "messages" ? "&fb=1" : "");
            })
            .catch(() => {
              if (btn) { btn.classList.remove("loading"); btn.disabled = false; }
              showError(
                "الطلب مش واصل عندنا دلوقتي (" + (err.message || "مشكلة في الاتصال") + "). " +
                "مفيش حاجة اتضاعت: بيانات طلبك محفوظة على الجهاز ده، ورقمه <b>" + id + "</b>.<br>" +
                "جرّب تاني بعد شوية، أو ابعته على إيميل المتجر بالزرار ده.<br>" +
                emailBtn
              );
            });
        });
    });
    $$("[data-year]").forEach((el) => { el.textContent = new Date().getFullYear(); });
  }

  /* ---------------- thank you ---------------- */
  function initThanks() {
    let last = null;
    try { last = JSON.parse(localStorage.getItem("xsuit_last_order") || "null"); } catch (e) { last = null; }
    const q = new URLSearchParams(location.search).get("order");
    const id = q || (last && last.id) || "—";
    const no = $("#orderNo");
    if (no) no.textContent = id;
    const card = $("#orderCard");
    if (last) {
      if ($("#thankName")) $("#thankName").textContent = last.name.split(" ")[0];
      if (card) {
        card.hidden = false;
        const items = $("#orderItems");
        if (items) {
          items.innerHTML = last.items.map((it) => `<div class="check-item">
            <div class="thumb"><img src="${it.img}.webp" alt="${it.name} ${it.color}" width="140" height="175"></div>
            <div>
              <div class="ci-name">${it.name}</div>
              <div class="ci-meta">${it.color} · مقاس ${it.size} · ${it.qty} قطعة</div>
              <div class="ci-row"><span class="ci-price">${money(it.price)}</span></div>
            </div>
          </div>`).join("");
        }
        const set = (sel, v) => { const el = $(sel); if (el) el.textContent = v; };
        set("[data-sub]", money(last.subtotal));
        set("[data-ship]", money(last.shipping));
        set("[data-total]", money(last.total));
        if ($("#shipTo")) {
          $("#shipTo").innerHTML = "<b>" + last.name + "</b> · " + last.phone + "<br>" + last.gov + " — " + last.address +
            (last.notes ? "<br>ملاحظات: " + last.notes : "");
        }
      }
    } else if (card) {
      card.hidden = true;
    }
    const copy = $("#copyOrder");
    if (copy) {
      copy.addEventListener("click", async () => {
        try {
          await navigator.clipboard.writeText(id);
          toast("تم نسخ رقم الطلب");
        } catch (e) { toast("النسخ مش متاح"); }
      });
    }

    /* لو الطلب محفوظ على المتصفح بس (مفيش داتابيز) → زرار يبعته للمتجر */
    const hand = $("#handoff");
    if (hand) {
      const needsSend = !!(last && last.synced === false);
      hand.hidden = !needsSend;
      if (needsSend) {
        const o = CFG.orders || {};
        const text = last.msg || "";
        const mail = $("#mailOrder");
        if (mail) {
          mail.href = "mailto:" + (o.email || "xsuitstore.official@gmail.com") +
            "?subject=" + encodeURIComponent("طلب جديد " + id + " — " + CFG.storeName) +
            "&body=" + encodeURIComponent(text);
        }
        const cp = $("#copyOrderText");
        if (cp) {
          cp.addEventListener("click", async () => {
            try {
              await navigator.clipboard.writeText(text);
              toast("تم نسخ تفاصيل الطلب");
            } catch (e) { toast("النسخ مش متاح"); }
          });
        }
      }
    }
    Cart.clear();
    $$("[data-year]").forEach((el) => { el.textContent = new Date().getFullYear(); });
  }

  /* ---------------- hero video: desktop only ---------------- */
  function initHeroVideo() {
    const v = $("video[data-src]");
    if (!v) return;
    const conn = navigator.connection || {};
    const slow = conn.saveData === true || /^(slow-2g|2g|3g)$/.test(conn.effectiveType || "");
    const wide = window.matchMedia("(min-width: 768px)").matches;
    if (!wide || slow) return;               /* الموبايل بيشوف البوستر بس */
    const src = v.getAttribute("data-src");
    if (!src) return;
    v.src = src;
    v.preload = "auto";
    const pr = v.play();
    if (pr && pr.catch) pr.catch(() => {});
  }

  /* ---------------- hero logo: يشتغل أول ما يبان ---------------- */
  function initHeroLogo() {
    const el = $("#heroLogo");
    if (!el) return;

    /* التوقيع ملف منفصل: بيتحمّل بعد أول رسم للصفحة.
       المحتوى مش مستنيه، والمساحة محجوزة عشان مفيش قفزة في الشكل. */
    const src = el.getAttribute("data-src");
    if (src && !el.firstElementChild) {
      document.body.classList.add("has-hero-logo");
      const load = () => {
        fetch(src, { credentials: "same-origin" })
          .then((r) => (r.ok ? r.text() : Promise.reject(new Error("sig " + r.status))))
          .then((txt) => { el.innerHTML = txt; startHeroLogo(el); })
          .catch(() => document.body.classList.remove("has-hero-logo"));
      };
      if ("requestIdleCallback" in window) requestIdleCallback(load, { timeout: 700 });
      else setTimeout(load, 60);
      return;
    }
    startHeroLogo(el);
  }

  function startHeroLogo(el) {
    if (!el || !el.firstElementChild) return;
    document.body.classList.add("has-hero-logo");
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) { el.classList.add("is-static"); return; }   /* ثابت بدون لوب */
    el.classList.remove("sig-on");

    const HOLD = 1000;   /* وقفة الثبات بعد الرسم */
    const FADE = 350;    /* مسح هادي قبل ما يبدأ من الأول */
    let timer = null, running = false, visible = false;

    /* الرسم بيتدار بالـJS فريم بفريم (مش CSS animations جوه الـSVG) عشان يشتغل
       على WebKit/Safari بنفس الشكل: كل مسار بيبدأ مخفي تماماً
       (stroke-opacity:0 + dashoffset كامل) والظهور هو اللي بيتحكم فيه. */
    const EASE = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
    let timeline = null;
    const readTimeline = (svg) => {
      const style = svg.querySelector("style");
      const txt = style ? style.textContent : "";
      const out = [];
      const re = /\.(?:sig-play )?\.?([A-Za-z][\w]*)\{(?:stroke-opacity:1;)?animation:(draw|fin)\s+([\d.]+)s\s+[^\s;]+\s+([\d.]+)s/g;
      let m;
      while ((m = re.exec(txt))) out.push({ name: m[1], kind: m[2], dur: parseFloat(m[3]) * 1000, delay: parseFloat(m[4]) * 1000 });
      return out;
    };
    let raf = null;
    let paintedOnce = false;
    const paint = (t) => {
      paintedOnce = true;
      /* بنقرأ من الـSVG الحي كل فريم — مفيش أي مرجع قديم */
      const svg = el.firstElementChild;
      if (!svg) return;
      const paths = svg.querySelectorAll('[class^="d"]');
      const fills = svg.querySelectorAll('[class^="fin"], .store');
      const groups = svg.querySelectorAll("g[mask]");
      const byName = {};
      (timeline || []).forEach((x) => { byName[x.name] = x; });
      const kOf = (spec, time) => (spec ? (time - spec.delay) / spec.dur : -1);
      paths.forEach((p) => {
        const spec = byName[(p.getAttribute("class") || "").split(" ")[0]];
        if (!spec) { p.style.strokeOpacity = "0"; p.style.strokeDashoffset = "1"; return; }
        const k = kOf(spec, t);
        if (k <= 0) { p.style.strokeOpacity = "0"; p.style.strokeDashoffset = "1"; return; }
        p.style.strokeOpacity = "1";
        p.style.strokeDashoffset = k >= 1 ? "0" : String(1 - EASE(k));
      });
      fills.forEach((f) => {
        const spec = byName[(f.getAttribute("class") || "").split(" ")[0]];
        if (!spec) { f.style.opacity = "0"; return; }
        const k = kOf(spec, t);
        f.style.opacity = k <= 0 ? "0" : k >= 1 ? "1" : String(EASE(k));
      });
      groups.forEach((g) => {
        const mask = (g.getAttribute("mask") || "").replace(/^url\(#|\)$/g, "").replace(/^m_/, "");
        const starts = (timeline || []).filter((x) => x.kind === "draw" && x.name.replace(/^d|_\d+$/g, "") === mask);
        const st = starts.length ? Math.min.apply(null, starts.map((x) => x.delay)) : 0;
        g.style.opacity = t >= st ? "1" : "0";
        /* nudge بيجبر WebKit يعيد رسم الـmask كل فريم */
        if (t >= st) g.style.transform = "translate(0," + (t % 2 < 1 ? "0.001" : "0") + "px)";
      });
    };
    const restart = () => {
      const fresh = el.firstElementChild.cloneNode(true);
      fresh.classList.remove("sig-play");
      el.replaceChildren(fresh);
      el.classList.remove("fading");
      if (!timeline) timeline = readTimeline(fresh);
      if (!timeline.length) { fresh.classList.add("sig-play"); el.classList.add("sig-on"); return; }
      if (raf) cancelAnimationFrame(raf);
      const t0 = performance.now();
      const maxEnd = timeline.reduce((a, x) => Math.max(a, x.delay + x.dur), 3400);
      const step = () => {
        if (!running) return;
        const t = performance.now() - t0;
        paint(t);
        if (t < maxEnd + 60) raf = requestAnimationFrame(step);
      };
      paint(0);
      raf = requestAnimationFrame(() => { el.classList.add("sig-on"); step(); });
    };
    const drawMs = () => {
      const list = timeline || [];
      return Math.max(3400, ...list.map((t) => t.delay + t.dur));
    };
    const schedule = () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        el.classList.add("fading");
        timer = setTimeout(() => {
          if (!running) return;
          restart();
          schedule();
        }, FADE);
      }, drawMs() + HOLD);
    };
    /* أمان: لو الرسم بالفريمات ما اشتغلش على المتصفح لأي سبب،
       التوقيع يظهر كامل ثابت بدل ما يفضل مكانه فاضي. */
    setTimeout(() => {
      if (paintedOnce) return;
      const svg = el.firstElementChild;
      if (!svg) return;
      el.classList.add("sig-on");
      svg.querySelectorAll('[class^="d"],[class^="fin"],.store').forEach((n) => {
        n.style.strokeOpacity = "1";
        n.style.strokeDashoffset = "0";
        n.style.fillOpacity = "1";
      });
    }, 1400);

    const start = () => { if (running) return; running = true; restart(); schedule(); };
    const stop = () => { running = false; clearTimeout(timer); if (raf) cancelAnimationFrame(raf); };

    /* الرسم بيبدأ أول ما الصفحة تجهز — مش مستني صور ولا خطوط */
    const readyNow = () => document.body.classList.contains("ready");
    const inView = () => {
      const r = el.getBoundingClientRect();
      return r.height > 0 && r.bottom > 0 && r.top < (window.innerHeight || 0);
    };
    const tryStart = () => {
      if (document.hidden) return;
      if (!visible && !inView()) return;
      if (!readyNow()) { setTimeout(tryStart, 120); return; }
      start();
    };
    /* كمان لو الـIO ما اشتغلش (CSS لسه ماوصلش وقت أول رصد) نبدأ لما الصفحة تجهز */
    const kick = () => { if (readyNow()) tryStart(); else setTimeout(kick, 150); };
    kick();
    if ("IntersectionObserver" in window) {
      new IntersectionObserver((es) => es.forEach((e) => {
        visible = e.isIntersecting;
        if (visible) tryStart(); else stop();
      }), { threshold: 0.25 }).observe(el);
    } else { visible = true; tryStart(); }
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) stop(); else if (visible) tryStart();
    });
  }


  /* ---------------- header: drawer + search ---------------- */
  function initHeader() {
    const drawer = $("#navDrawer"), menuBtn = $("#menuBtn");
    const overlay = $("#searchOverlay"), searchBtn = $("#searchBtn"), input = $("#searchInput");
    const results = $("[data-search-results]");
    const hints = $$(".search-hints a");
    const closeDrawer = () => {
      if (!drawer || !drawer.classList.contains("open")) return;
      drawer.classList.remove("open");
      drawer.setAttribute("aria-hidden", "true");
      document.body.classList.remove("drawer-open");
      if (menuBtn) { menuBtn.setAttribute("aria-expanded", "false"); menuBtn.focus({ preventScroll: true }); }
    };
    const openDrawer = () => {
      if (!drawer) return;
      drawer.classList.add("open");
      drawer.setAttribute("aria-hidden", "false");
      document.body.classList.add("drawer-open");
      if (menuBtn) menuBtn.setAttribute("aria-expanded", "true");
      const first = drawer.querySelector(".drawer-links a");
      if (first) setTimeout(() => first.focus({ preventScroll: true }), 60);
    };
    if (menuBtn && drawer) menuBtn.addEventListener("click", () => (drawer.classList.contains("open") ? closeDrawer() : openDrawer()));
    $$("[data-drawer-close]").forEach((b) => b.addEventListener("click", closeDrawer));

    const closeSearch = () => {
      if (!overlay || !overlay.classList.contains("open")) return;
      overlay.classList.remove("open");
      overlay.setAttribute("aria-hidden", "true");
      document.body.classList.remove("search-open");
      if (searchBtn) { searchBtn.setAttribute("aria-expanded", "false"); searchBtn.focus({ preventScroll: true }); }
    };
    const openSearch = () => {
      if (!overlay) return;
      overlay.classList.add("open");
      overlay.setAttribute("aria-hidden", "false");
      document.body.classList.add("search-open");
      if (searchBtn) searchBtn.setAttribute("aria-expanded", "true");
      if (input) setTimeout(() => input.focus({ preventScroll: true }), 80);
    };
    if (searchBtn && overlay) searchBtn.addEventListener("click", () => (overlay.classList.contains("open") ? closeSearch() : openSearch()));
    $$("[data-search-close]").forEach((b) => b.addEventListener("click", closeSearch));

    /* بحث باقتراحات: بيدوّر في المنتج والألوان والمقاسات وصفحات المتجر */
    const norm = (t) =>
      String(t || "")
        .replace(/[\u064B-\u0652\u0640]/g, "")
        .replace(/[أإآٱ]/g, "ا")
        .replace(/ى/g, "ي")
        .replace(/ة/g, "ه")
        .replace(/\s+/g, " ")
        .trim()
        .toLowerCase();

    function buildPool() {
      const out = [];
      PRODUCTS.forEach((p) => {
        const pg = PAGE(p);
        out.push({ text: p.name + " — " + p.sub, label: "المنتج", href: pg });
        p.colors.forEach((c) => out.push({ text: p.name + " — " + c.name, label: "لون", href: pg + "?color=" + c.id }));
        p.sizes.forEach((z) => out.push({ text: p.name + " — مقاس " + z.label + (z.weight ? " — " + z.weight : ""), label: "مقاس", href: pg + "#sizesRow" }));
        if (p.material) out.push({ text: "الخامة والتفاصيل — " + p.material, label: "تفاصيل", href: pg + "#details" });
      });
      out.push({ text: "كل المنتجات", label: "المتجر", href: "products.html" });
      out.push({ text: "أسئلة شائعة — الدفع والشحن", label: "أسئلة", href: "faq.html" });
      [
        { text: "المقاسات والوزن", label: "صفحة", href: "sizes.html" },
        { text: "الشحن والدفع", label: "صفحة", href: "shipping-returns.html" },
        { text: "الحكاية — عن البراند", label: "صفحة", href: "about.html" },
        { text: "تواصل معانا", label: "صفحة", href: "contact.html" },
        { text: "السلة", label: "صفحة", href: "cart.html" },
        { text: "المجموعة — كل الألوان", label: "صفحة", href: "index.html#collection" }
      ].forEach((x) => out.push(x));
      out.forEach((x) => { x.n = norm(x.text); });
      return out;
    }
    const pool = buildPool();
    let active = -1;
    let shown = [];

    const render = (q) => {
      if (!results) return;
      const term = norm(q);
      active = -1;
      results.replaceChildren();
      if (!term) {
        shown = [];
        results.hidden = true;
        hints.forEach((a) => (a.style.display = ""));
        return;
      }
      hints.forEach((a) => (a.style.display = "none"));
      const words = term.split(" ").filter(Boolean);
      const hits = pool
        .map((item) => {
          if (!words.every((w) => item.n.indexOf(w) >= 0)) return null;
          const rank = item.n.indexOf(term) === 0 ? 0 : item.n.indexOf(term) > 0 ? 1 : 2;
          return { item, rank };
        })
        .filter(Boolean)
        .sort((a, b) => a.rank - b.rank || a.item.n.length - b.item.n.length)
        .slice(0, 7)
        .map((h) => h.item);

      shown = hits;
      if (!hits.length) {
        const d = document.createElement("p");
        d.className = "search-empty";
        d.textContent = "مفيش نتايج — جرّب «كحلي» أو «مقاس» أو «الشحن».";
        results.appendChild(d);
        results.hidden = false;
        return;
      }
      hits.forEach((h, i) => {
        const a = document.createElement("a");
        a.href = h.href;
        a.dataset.i = i;
        a.innerHTML = "<span>" + h.text + '</span><span class="sr-tag">' + h.label + "</span>";
        results.appendChild(a);
      });
      const more = document.createElement("a");
      more.href = "index.html#collection";
      more.className = "sr-more";
      more.textContent = "شوف المجموعة كلها";
      results.appendChild(more);
      results.hidden = false;
    };

    const mark = () => {
      $$("a[data-i]", results).forEach((a) => a.classList.toggle("on", Number(a.dataset.i) === active));
    };

    if (input) {
      input.addEventListener("input", () => render(input.value));
      input.addEventListener("keydown", (e) => {
        if (!shown.length) return;
        if (e.key === "ArrowDown") { e.preventDefault(); active = Math.min(shown.length - 1, active + 1); mark(); }
        else if (e.key === "ArrowUp") { e.preventDefault(); active = Math.max(0, active - 1); mark(); }
        else if (e.key === "Enter" && active >= 0) { e.preventDefault(); closeSearch(); location.href = shown[active].href; }
      });
    }
    if (results) results.addEventListener("click", (e) => { if (e.target.closest("a")) closeSearch(); });

    const form = $(".search-form");
    if (form) form.addEventListener("submit", (e) => {
      e.preventDefault();
      const first = shown[active >= 0 ? active : 0];
      closeSearch();
      location.href = first ? first.href : "index.html#collection";
    });

    document.addEventListener("keydown", (e) => {
      if (e.key !== "Escape") return;
      closeSearch(); closeDrawer();
    });
    document.addEventListener("click", (e) => {
      if (overlay && overlay.classList.contains("open") && !overlay.contains(e.target) && !(searchBtn && searchBtn.contains(e.target))) closeSearch();
    });
  }


  /* ---------------- contact form: بيكتب في الداتابيز، ولو فشل بيبان زرار إيميل ---------------- */
  function submitMessage(row) {
    const db = CFG.db;
    const base = String(db.url).replace(/\/$/, "");
    return fetch(base + "/rest/v1/messages", {
      method: "POST",
      headers: {
        apikey: db.anonKey,
        Authorization: "Bearer " + db.anonKey,
        "Content-Type": "application/json",
        Prefer: "return=minimal"
      },
      body: JSON.stringify(row)
    }).then((res) => {
      if (!res.ok) throw new Error("HTTP " + res.status);
      return true;
    });
  }

  function initContact() {
    const form = $("#contactForm");
    if (!form) return;
    const status = $("#contactStatus");
    const sendBtn = $("#contactSend");

    const setStatus = (html, kind) => {
      if (!status) return;
      status.innerHTML = html;
      status.className = "form-status" + (kind ? " is-" + kind : "");
      status.hidden = false;
    };

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const d = new FormData(form);
      /* مصيدة السبام: الحقل مخفي، والروبوت هو اللي بيملاه */
      if ((d.get("company") || "").toString().trim()) return;

      const name = (d.get("name") || "").toString().trim();
      const phone = (d.get("phone") || "").toString().replace(/[\s-]/g, "");
      const msg = (d.get("message") || "").toString().trim();

      if (name.length < 2) return setStatus("اكتب اسمك.", "err");
      if (!/^01[0125][0-9]{8}$/.test(phone)) return setStatus("اكتب رقم مصري صحيح (11 رقم).", "err");
      if (msg.length < 5) return setStatus("اكتب رسالتك.", "err");

      const subject = "رسالة من موقع X-SUIT STORE — " + name;
      const body = "الاسم: " + name + "\nالموبايل: " + phone + "\n\n" + msg;
      const mailto = "mailto:" + ((CFG.orders && CFG.orders.email) || "xsuitstore.official@gmail.com") +
        "?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(body);

      if (sendBtn) { sendBtn.disabled = true; sendBtn.textContent = "بيبعت…"; }
      let saved = false;
      if (dbReady()) {
        try { saved = await submitMessage({ name: name, phone: phone, message: msg, page: "contact" }); }
        catch (err) { saved = false; }
      }
      if (sendBtn) { sendBtn.disabled = false; sendBtn.textContent = "ابعت"; }

      if (saved) {
        form.reset();
        setStatus("وصلتنا رسالتك، وهنرد عليك في أقرب وقت.", "ok");
        return;
      }
      setStatus(
        'مقدرناش نسجّل الرسالة دلوقتي. ابعتلك نسخة على إيميل المتجر بضغطة: ' +
        '<a class="btn btn-ghost btn-sm" href="' + mailto + '">ابعت بالإيميل</a>',
        "err"
      );
    });
  }


  /* ---------------- always start at the top ---------------- */
  function initScrollTop() {
    if ("scrollRestoration" in history) history.scrollRestoration = "manual";
    const top = () => {
      if (location.hash) return;              /* لو فيه #قسم سيبها */
      window.scrollTo(0, 0);
      document.documentElement.scrollTop = 0;
      document.body.scrollTop = 0;
    };
    top();
    window.addEventListener("load", top, { once: true });
    window.addEventListener("pageshow", (e) => { if (e.persisted) top(); });
  }

  /* ---------------- videos in view ---------------- */
  function initVideos() {
    const vids = $$("video[data-autoplay-onview]");
    if (!vids.length || !("IntersectionObserver" in window)) return;
    const io = new IntersectionObserver(
      (es) =>
        es.forEach((e) => {
          const v = e.target;
          if (e.isIntersecting) {
            v.preload = "auto";
            const pr = v.play();
            if (pr && pr.catch) pr.catch(() => {});
          } else if (!v.paused) v.pause();
        }),
      { threshold: 0.25 }
    );
    vids.forEach((v) => io.observe(v));
  }

  /* ---------------- logo fallback (بدون onerror inline عشان CSP) ---------------- */
  function initLogoFallback() {
    $$("img[data-fallback]").forEach((img) => {
      const swap = () => { img.removeEventListener("error", swap); img.src = img.getAttribute("data-fallback"); };
      img.addEventListener("error", swap);
      if (img.complete && img.naturalWidth === 0) swap();
    });
  }

  /* ---------------- reviews: بتظهر بس لو فيه تقييمات حقيقية ---------------- */
  function initReviews() {
    const sec = $("#reviews"), grid = $("#reviewsGrid");
    const list = window.XSUIT_REVIEWS || [];
    if (!sec || !grid || !list.length) return;
    const esc = (v) => String(v == null ? "" : v).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
    grid.innerHTML = list.map((r) => `<div class="review-card"><b>${esc(r.name)}</b><p>${esc(r.text)}</p><span>${esc(r.color || "")}${r.size ? " · مقاس " + esc(r.size) : ""}</span></div>`).join("");
    sec.hidden = false;
  }

  /* ---------------- فيديو المنتج: بيتحمّل بس لما المستخدم يضغط ---------------- */
  function initGalVideo() {
    const box = $("#galVideo");
    if (!box) return;
    const v = box.querySelector("video");
    const btn = box.querySelector(".gal-play");
    if (!v || !btn) return;
    btn.addEventListener("click", () => {
      box.classList.add("playing");
      v.preload = "auto";
      const pr = v.play();
      if (pr && pr.catch) pr.catch(() => box.classList.remove("playing"));
    });
    v.addEventListener("click", () => { if (!v.paused) { v.pause(); box.classList.remove("playing"); } });
  }

  /* ---------------- boot ---------------- */
  /* ---------------- وضع صاحب المتجر ----------------
     بيظهر بس لو فيه جلسة دخول صالحة لصاحب المتجر، وبيتأكد من الداتابيز
     بسؤال مسموح لصاحب المتجر فقط. الزائر مابيشوفش أي حاجة. */
  function initOwnerMode() {
    const KEY = "xsuit_admin_session";
    const db = CFG.db || {};
    if (!db.url || !db.anonKey) return;
    let sess = null;
    try { sess = JSON.parse(sessionStorage.getItem(KEY) || "null"); } catch (e) { return; }
    if (!sess || !sess.access_token) return;
    const base = String(db.url).replace(/\/$/, "");
    fetch(base + "/rest/v1/orders?select=id&limit=1", {
      headers: { apikey: db.anonKey, Authorization: "Bearer " + sess.access_token }
    }).then(function (res) {
      if (!res.ok) { sessionStorage.removeItem(KEY); return; }
      paintOwnerBar(sess);
    }).catch(function () {});
  }

  function paintOwnerBar(sess) {
    if (document.getElementById("ownerBar")) return;
    const bar = document.createElement("div");
    bar.id = "ownerBar";
    bar.className = "owner-bar";
    bar.innerHTML =
      '<span class="ob-dot" aria-hidden="true"></span>' +
      '<span class="ob-txt">انت داخل كصاحب المتجر</span>' +
      '<a class="ob-admin" href="admin.html">لوحة المتجر</a>' +
      '<button class="ob-out" type="button">خروج</button>';
    document.body.appendChild(bar);
    document.body.classList.add("owner-mode");
    bar.querySelector(".ob-out").addEventListener("click", function () {
      sessionStorage.removeItem(KEY);
      document.body.classList.remove("owner-mode");
      bar.remove();
      if (window.XSUIT_toast) window.XSUIT_toast("خرجت من وضع صاحب المتجر");
    });
  }

  document.addEventListener("DOMContentLoaded", function () {
    const page = document.body.dataset.page;
    paintBadge();
    paintWish();
    initWishDrawer();
    initHeroSlider();
    onScrollHead();
    initHeroVideo();
    initHeroLogo();
    initHeader();
    initLogoFallback();
    initContact();
    initScrollTop();
    window.addEventListener("scroll", onScrollHead, { passive: true });
    if (page === "home") { initHome(); initQuickSheet(); }
    if (page === "products") { initProductsPage(); initQuickSheet(); }
    if (page === "product") { initProduct(); renderGrid(); initReviews(); initGalVideo(); }
    if (page === "cart") initCart();
    if (page === "checkout") initCheckout();
    if (page === "thanks") initThanks();
    initReveal();
    initCounters();
    initCursor();
    initVideos();
    initParallax();
    initTilt();
    initTransitions();
    initOwnerMode();
    boot();
    document.addEventListener("cart:change", paintTotals);
  });
})();
