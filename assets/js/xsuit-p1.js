/* =====================================================================
   X-SUIT — طبقة الحركة والثقة (P1/P2 + إضافات الموقع)
   ملف مستقل: بيشتغل جنب app.js من غير ما يعدّله.
   كل حاجة محتاجة بيانات حقيقية بتظهر لوحدها أول ما تتكتب في config.js
   ===================================================================== */
(function () {
  "use strict";
  function ready(fn) {
    if (document.readyState !== "loading") fn();
    else document.addEventListener("DOMContentLoaded", fn);
  }
  ready(function () {
    var CFG = window.XSUIT_CONFIG || {};
    var PRODUCTS = window.XSUIT_PRODUCTS || [];
    var Cart = window.XSUIT_Cart;
    var CONTACT = CFG.contact || {};
    var OFFERS = CFG.offers || {};
    var REVIEWS = Array.isArray(CFG.reviews) ? CFG.reviews : [];
    var LOOKBOOK = Array.isArray(CFG.lookbook) ? CFG.lookbook : [];
    var TIMES = Array.isArray(CFG.deliveryTimes) ? CFG.deliveryTimes : [];
    var WA_NUM = String(CONTACT.whatsapp || "").replace(/\D/g, "");
    var EXCHANGE = Number(OFFERS.exchangeDays) || 0;
    var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var fmt = function (n) { return Number(n).toLocaleString("en-US"); };
    var cur = CFG.currency || "ج.م";
    var esc = function (v) { return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) { return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]; }); };
    var CHECK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 13 4 4L19 7"/></svg>';
    var WA_SVG = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12.04 2C6.6 2 2.2 6.4 2.2 11.84c0 1.74.46 3.44 1.32 4.94L2 22l5.34-1.4a9.9 9.9 0 0 0 4.7 1.2c5.44 0 9.84-4.4 9.84-9.84S17.48 2 12.04 2Zm5.7 13.9c-.24.68-1.4 1.32-1.94 1.36-.54.06-1.02.1-1.98-.24-1.16-.4-3.9-1.6-5.3-4.06-.5-.88-.76-1.6-.76-2.24 0-.9.46-1.36.64-1.56.18-.2.4-.24.54-.24h.38c.14 0 .3-.02.46.36.16.4.56 1.4.6 1.5.06.1.08.22.02.34-.06.14-.14.24-.26.38l-.3.34c-.1.1-.2.22-.1.42.1.2.44.78.94 1.26.64.62 1.18.82 1.38.92.2.1.32.08.44-.04.12-.14.5-.6.64-.8.14-.2.26-.16.44-.1.18.06 1.16.56 1.36.66.2.1.34.14.38.24.04.1.04.58-.2 1.26Z"/></svg>';
    var waHref = function (t) { return "https://wa.me/" + WA_NUM + "?text=" + encodeURIComponent(t || "أهلاً X-SUIT، عايز أسأل على المقاس"); };
    var product = function (id) { for (var i = 0; i < PRODUCTS.length; i++) if (PRODUCTS[i].id === id) return PRODUCTS[i]; return null; };
    var colorOf = function (p, id) { if (!p) return null; for (var i = 0; i < p.colors.length; i++) if (p.colors[i].id === id) return p.colors[i]; return p.colors[0]; };

    /* ---------- 1) مانيفست + شريط تحميل الصفحات ---------- */
    if (!document.querySelector('link[rel="manifest"]')) {
      var ml = document.createElement("link");
      ml.rel = "manifest"; ml.href = "manifest.json";
      document.head.appendChild(ml);
    }
    var bar = document.createElement("div");
    bar.className = "topbar";
    document.body.appendChild(bar);
    document.addEventListener("click", function (e) {
      var a = e.target.closest && e.target.closest('a[href$=".html"], a[href$="/"]');
      if (!a || a.target === "_blank" || e.metaKey || e.ctrlKey) return;
      bar.classList.add("on");
    }, true);

    /* ---------- 2) سطر الضمانات تحت زرار الطلب ---------- */
    (function trustTrio() {
      var addBtn = document.getElementById("addBtn");
      if (!addBtn || !addBtn.parentElement || document.querySelector(".trust-trio")) return;
      var rows = [CHECK + " الدفع كاش عند الاستلام — مفيش مقدم",
                  CHECK + " الشحن " + fmt(CFG.shippingFlat || 0) + " " + cur + " للطلب — مهما كان عدد القطع"];
      if (EXCHANGE) rows.push(CHECK + " المقاس مش مظبوط؟ استبدال خلال " + EXCHANGE + " يوم بحالته");
      var html = '<div class="trust-trio" aria-label="ضمانات الطلب">' + rows.map(function (r) { return "<span>" + r + "</span>"; }).join("") + "</div>";
      var strip = "";
      if (Array.isArray(OFFERS.bundles) && OFFERS.bundles.length) {
        strip = '<div class="bundle-strip">' + OFFERS.bundles.map(function (b) {
          return "<span>اطلب " + b.qty + " ووفّر " + fmt(b.save) + " " + cur + "</span>";
        }).join("") + "</div>";
      }
      addBtn.parentElement.insertAdjacentHTML("afterend", html + strip + '<div data-delivery-table></div>');
    })();

    /* ---------- 3) جدول مواعيد التوصيل (بيظهر لو المواعيد متسجلة) ---------- */
    (function delivery() {
      if (!TIMES.length) return;
      var rows = TIMES.map(function (r) {
        return "<tr><td>" + esc(r.area) + "</td><td>" + esc(r.time) + "</td><td>" + esc(r.cost) + "</td></tr>";
      }).join("");
      var html = '<div class="delivery-table"><table><thead><tr><th>المنطقة</th><th>وقت التوصيل</th><th>الشحن</th></tr></thead><tbody>' + rows + "</tbody></table></div>";
      var hosts = document.querySelectorAll("[data-delivery-table]");
      for (var i = 0; i < hosts.length; i++) hosts[i].innerHTML = html;
      if (!hosts.length && /shipping-returns/.test(location.pathname)) {
        var h2s = document.querySelectorAll("h2");
        for (var j = 0; j < h2s.length; j++) {
          if (h2s[j].textContent.trim() === "التوصيل" && h2s[j].nextElementSibling) {
            h2s[j].nextElementSibling.insertAdjacentHTML("afterend", html);
            break;
          }
        }
      }
    })();

    /* ---------- 4) تواصل الفوتر + لينك تتبّع الطلب ---------- */
    (function footer() {
      var col = document.querySelector(".foot-col");
      if (col && !col.querySelector('a[href="track.html"]')) {
        var a = document.createElement("a");
        a.href = "track.html"; a.textContent = "تتبّع طلبك";
        var anchor = col.querySelector('a[href="shipping-returns.html"]');
        if (anchor) col.insertBefore(a, anchor.nextSibling); else col.appendChild(a);
      }
      var brand = document.querySelector(".foot-brand");
      if (!brand || brand.querySelector(".foot-contact")) return;
      if (!WA_NUM && !CONTACT.phone && !CONTACT.hours) return;
      var bits = [];
      if (WA_NUM) bits.push('<a class="fc-wa" href="' + waHref() + '" target="_blank" rel="noopener">' + WA_SVG + " واتساب</a>");
      if (CONTACT.phone) bits.push('<a class="fc-tel" href="tel:' + String(CONTACT.phone).replace(/[^\d+]/g, "") + '">' + esc(CONTACT.phone) + "</a>");
      if (CONTACT.hours) bits.push("<span>" + esc(CONTACT.hours) + "</span>");
      brand.insertAdjacentHTML("beforeend", '<div class="foot-contact">' + bits.join("") + "</div>");
    })();

    /* ---------- 5) زرار واتساب عائم (لو الرقم متسجل) ---------- */
    (function waFloat() {
      if (!WA_NUM || document.querySelector(".wa-float")) return;
      var a = document.createElement("a");
      a.className = "wa-float";
      a.href = waHref("أهلاً X-SUIT 👋 عندي سؤال على المقاس");
      a.target = "_blank"; a.rel = "noopener";
      a.setAttribute("aria-label", "كلّمنا واتساب");
      a.innerHTML = WA_SVG + "<span>كلّمنا واتساب</span>";
      document.body.appendChild(a);
      var show = function () {
        var d = document.documentElement;
        var p = d.scrollTop / Math.max(1, d.scrollHeight - d.clientHeight);
        a.classList.toggle("on", p > 0.25);
      };
      window.addEventListener("scroll", show, { passive: true });
      show();
    })();

    /* ---------- 6) صورة تانية عند الهوفر (2988) + هيكل التحميل ---------- */
    var MEDIA = ".card-media,.gal-main,.media-frame,.rack-hang,.bundle-media,.lookbook-grid figure";
    function sweepImages() {
      var imgs = document.querySelectorAll("img");
      for (var i = 0; i < imgs.length; i++) {
        if (imgs[i].complete && imgs[i].naturalWidth) {
          var box = imgs[i].closest(MEDIA);
          if (box) box.classList.add("is-loaded");
        }
      }
    }
    document.addEventListener("load", function (e) {
      var im = e.target;
      if (!im || im.tagName !== "IMG") return;
      var box = im.closest(MEDIA);
      if (box) box.classList.add("is-loaded");
    }, true);
    function addHoverImage() {
      var img = document.querySelector('.card-media img[src*="p2988-card"]');
      if (!img || !img.parentElement || img.parentElement.querySelector(".card-alt")) return;
      var alt = document.createElement("img");
      alt.className = "card-alt";
      alt.src = "assets/img/p2988.webp";
      alt.alt = "";
      alt.setAttribute("aria-hidden", "true");
      alt.loading = "lazy";
      alt.width = 620; alt.height = 710;
      img.parentElement.appendChild(alt);
    }
    sweepImages(); addHoverImage();
    if (window.MutationObserver) {
      var mo = new MutationObserver(function () { addHoverImage(); sweepImages(); });
      mo.observe(document.body, { childList: true, subtree: true });
      setTimeout(function () { mo.disconnect(); addHoverImage(); }, 6000);
    }

    /* ---------- 7) درج السلة الجانبي ---------- */
    var dEl = null, dScrim = null, dBody = null, dSum = null, dFoot = null, dLast = null, dOpen = false;
    function shipNote(sub) {
      var over = Number(OFFERS.freeShippingOver) || 0;
      if (!over) return "";
      var left = over - sub;
      if (left <= 0) return '<div class="ship-bar full">' + CHECK + " الشحن مجاني على الطلب ده</div>";
      return '<div class="ship-bar">باقي <b>' + fmt(left) + " " + cur + "</b> وتاخد شحن مجاني</div>";
    }
    function buildDrawer() {
      if (dEl) return;
      dScrim = document.createElement("div");
      dScrim.className = "cart-scrim";
      dScrim.addEventListener("click", closeDrawer);
      dEl = document.createElement("aside");
      dEl.className = "cart-drawer"; dEl.id = "cartDrawer";
      dEl.setAttribute("role", "dialog"); dEl.setAttribute("aria-modal", "true");
      dEl.setAttribute("aria-label", "السلة"); dEl.setAttribute("aria-hidden", "true");
      dEl.innerHTML =
        '<div class="cd-head"><h2>السلة</h2><button class="cd-close" type="button" aria-label="اقفل السلة"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg></button></div>' +
        '<div class="cd-body" id="cdBody"></div>' +
        '<div class="cd-foot"><div class="cd-sum"><span>الإجمالي قبل الشحن</span><b id="cdSum">0</b></div>' +
        '<a class="btn btn-primary cd-checkout" href="checkout.html">كمّل الطلب</a>' +
        '<a class="cd-view" href="cart.html">اعرض السلة كلها</a></div>';
      document.body.append(dScrim, dEl);
      dBody = document.getElementById("cdBody");
      dSum = document.getElementById("cdSum");
      dFoot = dEl.querySelector(".cd-foot");
      dEl.querySelector(".cd-close").addEventListener("click", closeDrawer);
      dBody.addEventListener("click", function (e) {
        if (!Cart) return;
        var items = Cart.get();
        var rm = e.target.closest("[data-cd-rm]");
        var mi = e.target.closest("[data-cd-minus]");
        var pl = e.target.closest("[data-cd-plus]");
        if (rm) { Cart.remove(+rm.dataset.cdRm); renderDrawer(); return; }
        if (mi) { var i = +mi.dataset.cdMinus; Cart.setQty(i, (items[i] ? items[i].qty : 1) - 1); renderDrawer(); return; }
        if (pl) { var k = +pl.dataset.cdPlus; Cart.setQty(k, (items[k] ? items[k].qty : 0) + 1); renderDrawer(); return; }
      });
    }
    function renderDrawer() {
      if (!dEl || !Cart) return;
      var items = Cart.get();
      if (!items.length) {
        dBody.innerHTML = '<div class="cd-empty"><p>السلة فاضية لسه.</p><a class="btn btn-ghost" href="index.html#collection">شوف القطع</a></div>';
        dFoot.hidden = true;
        return;
      }
      dFoot.hidden = false;
      dBody.innerHTML = items.map(function (it, i) {
        var p = product(it.pid);
        if (!p) return "";
        var c = colorOf(p, it.color);
        return '<div class="cd-item"><a class="cd-thumb" href="' + (p.page || "product.html") + '"><img src="' + (c.thumb || c.card || c.img) + '.webp" alt="' + esc(p.name) + '" width="64" height="80"></a>' +
          '<div class="cd-info"><a class="cd-name" href="' + (p.page || "product.html") + '">' + esc(p.name) + "</a>" +
          '<span class="cd-meta">' + esc(c.name) + " · مقاس " + esc(it.size) + "</span>" +
          '<div class="cd-line"><span class="cd-price">' + fmt(p.price * it.qty) + " <small>" + cur + "</small></span>" +
          '<span class="cd-qty"><button type="button" data-cd-minus="' + i + '" aria-label="أقل">−</button><b>' + it.qty + '</b><button type="button" data-cd-plus="' + i + '" aria-label="أكتر">+</button></span>' +
          '<button type="button" class="cd-rm" data-cd-rm="' + i + '">حذف</button></div></div></div>';
      }).join("");
      dSum.innerHTML = fmt(Cart.subtotal()) + " <small>" + cur + "</small>";
      var old = dFoot.querySelector(".ship-bar");
      if (old) old.remove();
      var note = shipNote(Cart.subtotal());
      if (note) dFoot.insertAdjacentHTML("afterbegin", note);
    }
    function openDrawer() {
      if (!Cart) return;
      buildDrawer(); renderDrawer();
      dLast = document.activeElement;
      dEl.classList.add("open"); dScrim.classList.add("on");
      dEl.setAttribute("aria-hidden", "false");
      document.body.classList.add("cart-open");
      dOpen = true;
      var b = dEl.querySelector(".cd-close"); if (b) b.focus({ preventScroll: true });
    }
    function closeDrawer() {
      if (!dEl || !dOpen) return;
      dEl.classList.remove("open"); dScrim.classList.remove("on");
      dEl.setAttribute("aria-hidden", "true");
      document.body.classList.remove("cart-open");
      dOpen = false;
      if (dLast && dLast.focus) dLast.focus({ preventScroll: true });
    }
    window.XSUIT_drawer = { open: openDrawer, close: closeDrawer };
    document.addEventListener("keydown", function (e) {
      if (!dOpen) return;
      if (e.key === "Escape") { closeDrawer(); return; }
      if (e.key === "Tab" && dEl) {
        var f = Array.prototype.filter.call(dEl.querySelectorAll("a[href],button:not([disabled])"), function (x) { return x.offsetParent !== null; });
        if (!f.length) return;
        var first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });
    document.addEventListener("cart:change", function () { if (dOpen) renderDrawer(); });

    /* ---------- 8) زرار الإضافة: نبضة + سبينر + فتح الدرج ---------- */
    document.addEventListener("click", function (e) {
      var b = e.target.closest && e.target.closest("#addBtn, #stickyAdd, [data-qs-add], [data-add-color]");
      if (!b) return;
      if (b.id === "addBtn" || b.id === "stickyAdd") {
        if (b.hasAttribute("disabled") || b.dataset.state === "loading") return;
        b.classList.add("is-adding");
        setTimeout(function () { b.classList.remove("is-adding"); b.classList.add("is-done"); }, 380);
        setTimeout(function () { b.classList.remove("is-done"); }, 1900);
      }
      setTimeout(function () { if (Cart && Cart.count() > 0) openDrawer(); }, 520);
    }, true);

    /* ---------- 9) الكلمة تضيء مع السكرول (صفحة الحكاية) ---------- */
    (function wordGlow() {
      if (reduce || !/about/.test(location.pathname)) return;
      var ps = document.querySelectorAll("main p");
      var target = null;
      for (var i = 0; i < ps.length; i++) if (ps[i].textContent.indexOf("بدأنا من حاجة بسيطة") > -1) { target = ps[i]; break; }
      if (!target) return;
      var words = target.textContent.trim().split(/\s+/);
      target.innerHTML = words.map(function (w) { return '<span class="w">' + esc(w) + "</span>"; }).join(" ");
      var io = new IntersectionObserver(function (es) {
        es.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add("on"); io.unobserve(en.target); } });
      }, { rootMargin: "0px 0px -18% 0px", threshold: 0.1 });
      var ws = target.querySelectorAll(".w");
      for (var j = 0; j < ws.length; j++) io.observe(ws[j]);
    })();

    /* ---------- 10) علامة النجاح في صفحة الشكر ---------- */
    (function successMark() {
      if (!document.querySelector('[data-page="thanks"]')) return;
      var anchor = document.querySelector(".order-no");
      if (!anchor || !anchor.parentNode || document.querySelector("[data-success-mark]")) return;
      var host = document.createElement("div");
      host.setAttribute("data-success-mark", "");
      host.style.cssText = "display:flex;justify-content:center;margin:6px 0 16px";
      anchor.parentNode.insertBefore(host, anchor);
      host.innerHTML = '<svg class="ok-mark" viewBox="0 0 52 52" aria-hidden="true"><circle cx="26" cy="26" r="23"/><path d="m15 27 7.5 7.5L37 20"/></svg>';
    })();

    /* ---------- 11) مراجعات + لوك بوك (بيظهروا بس لو فيه بيانات) ---------- */
    function addSection(cls, html) {
      var main = document.querySelector("main") || document.body;
      var sec = document.createElement("section");
      sec.className = "sec " + cls;
      sec.innerHTML = html;
      main.appendChild(sec);
    }
    if (REVIEWS.length && !document.querySelector(".reviews-sec")) {
      var avg = REVIEWS.reduce(function (s, r) { return s + (Number(r.stars) || 5); }, 0) / REVIEWS.length;
      addSection("reviews-sec",
        '<div class="wrap"><div class="sec-head"><span class="eyebrow">كلام العملاء</span><h2 class="h2">ناس لبسته وقالت إيه</h2>' +
        '<p class="sec-sub">' + avg.toFixed(1) + " من 5 — " + fmt(REVIEWS.length) + " تقييم</p></div><div class=\"reviews-grid\">" +
        REVIEWS.map(function (r) {
          return '<article class="review-card"><div class="rv-stars">★★★★★</div><p>' + esc(r.text) + "</p><span>" +
            esc(r.name) + (r.city ? " — " + esc(r.city) : "") + (r.size ? " · مقاس " + esc(r.size) : "") +
            (r.weight ? " · " + esc(r.weight) + " كجم" : "") + "</span></article>";
        }).join("") + "</div></div>");
    }
    if (LOOKBOOK.length && !document.querySelector(".lookbook-sec")) {
      addSection("lookbook-sec",
        '<div class="wrap"><div class="sec-head"><span class="eyebrow">على الطبيعة</span><h2 class="h2">صور من عندكم</h2></div><div class="lookbook-grid">' +
        LOOKBOOK.map(function (x) {
          return '<figure><img src="' + esc(x.img) + '" alt="' + esc(x.caption || "عميل بيلبس X-SUIT") + '" loading="lazy" width="400" height="500"><figcaption>' + esc(x.caption || "") + "</figcaption></figure>";
        }).join("") + "</div></div>");
    }

    /* ---------- 12) اطلب على واتساب من صفحة المنتج (لو الرقم متسجل) ---------- */
    (function waOrder() {
      if (!WA_NUM) return;
      var addBtn = document.getElementById("addBtn");
      if (!addBtn || !addBtn.parentElement || document.querySelector(".wa-order")) return;
      var a = document.createElement("a");
      a.className = "btn btn-ghost wa-order";
      a.target = "_blank"; a.rel = "noopener";
      a.href = waHref("أهلاً X-SUIT، عايز أطلب");
      a.innerHTML = WA_SVG + " اطلب على واتساب";
      a.addEventListener("pointerdown", function () {
        var pid = document.body.dataset.product;
        var p = product(pid);
        var sizeEl = document.querySelector(".size-btn.on b");
        var colorEl = document.getElementById("colorName");
        a.href = waHref("عايز أطلب من X-SUIT:\n• " + (p ? p.name : "") + " — " + (colorEl ? colorEl.textContent : "") + " — مقاس " + (sizeEl ? sizeEl.textContent : "لسه محتار"));
      });
      addBtn.parentElement.insertAdjacentElement("afterend", a);
    })();



    /* ---------- 15) ظهور شريط الثقة بتتابع (٤٢٠ms، تأخير ٦٠ms) ---------- */
    (function trustReveal() {
      var t = document.querySelector(".xs-trust");
      if (!t || reduce || !("IntersectionObserver" in window)) return;
      var io = new IntersectionObserver(function (es) {
        es.forEach(function (e) { if (e.isIntersecting) { t.classList.add("in"); io.disconnect(); } });
      }, { threshold: 0.15 });
      io.observe(t);
    })();

    /* ---------- 14) تصحيح روابط الأنكور القديمة بعد اختصار الرئيسية ---------- */
    document.addEventListener("click", function (e) {
      var a = e.target.closest && e.target.closest('a[href*="index.html#"]');
      if (!a) return;
      var id = (a.getAttribute("href") || "").split("#")[1];
      if (!id) return;
      var here = /index\.html$|\/$/.test(location.pathname);
      if (id === "faq") { e.preventDefault(); location.href = here ? "faq.html" : "index.html".replace("index.html", "faq.html"); return; }
      if (id === "collections") {
        e.preventDefault();
        if (here) { var t = document.getElementById("collection"); if (t) t.scrollIntoView({ behavior: reduce ? "auto" : "smooth" }); }
        else location.href = "products.html";
      }
    }, true);

    /* ---------- 13) تتبع الأحداث (مقفول لحد ما المعرّفات تتحط) ---------- */
    var A = CFG.analytics || {};
    if (A.ga4 || A.meta || A.tiktok) {
      window.XSUIT_track = function (name, data) {
        if (A.ga4 && typeof window.gtag === "function") window.gtag("event", name, data || {});
        if (A.meta && typeof window.fbq === "function") window.fbq("track", name, data || {});
      };
    }
  });
})();
