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
    url: "",
    anonKey: "",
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
    notifyEmail: "xsuitstore.eg@gmail.com"
  },

  /* لو الداتابيز مش موصولة: الطلب بيتحفظ على المتصفح وبيتبعت للمتجر بضغطة.
     whatsapp: رقم المتجر بصيغة دولية بدون + (مثال 201234567890) — سيبه فاضي لو مش عايزه
     email: إيميل المتجر اللي بيوصله إشعار الطلبات */
  orders: {
    whatsapp: "201150985510",
    email: "xsuitstore.eg@gmail.com"
  },

  /* لينك صفحة انستجرام (أيقونة في الهيدر والفوتر) */
  instagram: "https://instagram.com/xsuitstore",
  instagramHandle: "@xsuitstore",
  facebook: "https://facebook.com/xsuitstore",
  facebookHandle: "facebook.com/xsuitstore"
};
