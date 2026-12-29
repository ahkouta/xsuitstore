/* ============================================================
   X-SUIT STORE — إعدادات المتجر
   كل حاجة محتاجة تتغير في المستقبل بتتغير من هنا وبس.
   ============================================================ */
window.XSUIT_CONFIG = {
  storeName: "X-SUIT STORE",
  currency: "ج.م",
  shippingFlat: 80,

  /* قاعدة البيانات (Supabase) — الطلبات بتتخزن هنا بشكل دائم.
     url: رابط المشروع (https://xxxx.supabase.co)
     anonKey: المفتاح العام (anon public) — آمن إنه يبان في الكود
     لو الاتنين فاضيين، الموقع بيرجع لتسجيل Netlify Forms. */
  db: {
    url: "https://dlzyiwwvbtugtvjcpalx.supabase.co",
    anonKey: "sb_publishable_82em_BsgDWEEvB6pL7UgVQ_xxqYafkP",
    table: "orders"
  },

  /* تسجيل الطلبات:
     mode: "netlify"   → Netlify Forms (بيتسجل في لوحة Netlify + إشعار على الإيميل)
           "appsScript"→ Google Sheet عن طريق Apps Script (حط الرابط في appsScriptUrl)
           "off"       → مفيش تسجيل (الطلب بيتسجل على الجهاز بس)
     الإيميل اللي بيوصله إشعار كل طلب: notifyEmail */
  forms: {
    mode: "off",
    appsScriptUrl: "",
    notifyEmail: "xsuitstore.official@gmail.com"
  },

  /* لو الداتابيز مش موصولة: الطلب بيتحفظ على المتصفح وبيتبعت للمتجر بالإيميل بضغطة.
     email: إيميل المتجر اللي بيوصله إشعار الطلبات */
  orders: {
    email: "xsuitstore.official@gmail.com"
  },

  /* لينك صفحة انستجرام (أيقونة في الهيدر والفوتر) */
  instagram: "https://www.instagram.com/xsuitstore/",
  instagramHandle: "@xsuitstore",
  facebook: "https://www.facebook.com/xsuitstore/",
  facebookHandle: "facebook.com/xsuitstore"

,
  /* ================= بيانات التواصل والإضافات (٢٩ ديسمبر) =================
     أي قيمة فاضية = العنصر المرتبط بيها مش بيظهر خالص على الموقع. */
  contact: {
    whatsapp: "",            // دولي بدون + وبدون مسافات، مثال: 201012345678
    phone: "",               // مثال: 01012345678
    hours: ""                // مثال: من 10 ص لـ 10 م — الجمعة إجازة
  },
  offers: {
    exchangeDays: 0,         // 0 = سطر الاستبدال مش بيظهر
    bundles: [],             // [{ qty: 2, save: 100 }, { qty: 3, save: 220 }]
    freeShippingOver: 0,     // 0 = مقفول
    coupon: ""
  },
  deliveryTimes: [],         // [{ area, time, cost }] — فاضي = الجدول مخفي
  reviews: [],               // [{ stars, name, city, size, weight, text }]
  lookbook: [],              // [{ img, caption }]
  analytics: { ga4: "", meta: "", tiktok: "" }
};


/* ===== تحميل طبقة الحركة والثقة (P1/P2) =====
   ملفات مستقلة، فمفيش أي تعديل على app.js أو style.css. */
(function () {
  var l = document.createElement("link");
  l.rel = "stylesheet";
  l.href = "assets/css/xsuit-p1.css";
  document.head.appendChild(l);
  var s = document.createElement("script");
  s.src = "assets/js/xsuit-p1.js";
  s.defer = true;
  document.head.appendChild(s);

  /* طبقة مبادئ Apple: تباين، فوكس، أهداف لمس، حد أدنى للخط، ضبط حركة */
  var l2 = document.createElement("link");
  l2.rel = "stylesheet";
  l2.href = "assets/css/xsuit-apple.css";
  document.head.appendChild(l2);
  var s2 = document.createElement("script");
  s2.src = "assets/js/xsuit-apple.js";
  s2.defer = true;
  document.head.appendChild(s2);

  /* مكتبات الحركة: Motion + Anime.js (محلية، CSP بيسمح بـ'self' بس)
     بتحمّل بالترتيب، لأن السكريبتات المضافة بالجافاسكريبت بتتجاهل defer. */
  var q = ["assets/vendor/motion.js",
           "assets/js/xsuit-hero3d.js",
           "assets/vendor/anime.iife.min.js",
           "assets/js/xsuit-motion-libs.js",
           "assets/js/xsuit-charts.js"];
  (function next() {
    if (!q.length) return;
    var el = document.createElement("script");
    el.src = q.shift();
    el.onload = next;
    el.onerror = next;
    document.head.appendChild(el);
  })();
})();
