# X-SUIT STORE — متجر صفحة واحدة + لوحة طلبات

موقع ستاتيك كامل (HTML/CSS/JS بدون build) لمتجر ملابس: كتالوج، صفحة منتج، سلة، إتمام طلب،
صفحة تأكيد برقم طلب، ولوحة إدارة محمية بكلمة سر فيها كل الطلبات وتصدير CSV.

## الملفات

```
index.html            الرئيسية (هيرو + المجموعة + المميزات + التفاصيل + المقاسات)
product.html          صفحة المنتج (صور بالألوان، مقاسات، كمية، إضافة للسلة)
cart.html             السلة (تعديل الكمية والمقاس والحذف)
checkout.html         الفورم + ملخص الطلب + تأكيد
thank-you.html        صفحة التأكيد برقم الطلب
admin.html            لوحة الطلبات (محمية بباسورد)
assets/css/style.css  كل التصميم والأنيميشن
assets/js/config.js   ⚙️ كل الإعدادات: الشحن، Supabase، لينكات السوشيال (انستجرام)
assets/js/data.js     المنتجات (أضف منتج جديد هنا)
assets/js/app.js      السلة + منطق الموقع والأنيميشن
assets/js/admin.js    منطق لوحة الطلبات
assets/fonts/         خطوط Tajawal + Bodoni Moda (self-hosted، بدون إنترنت)
assets/img/           صور المنتج واللوجو والكفر
assets/video/         فيديو الهيرو + فيديو التفاصيل (مضغوطين للويب)
setup/schema.sql      جدول الطلبات + سياسات الحماية (Supabase)
setup/apps-script-notify.gs  إشعار الإيميل مع كل طلب جديد
```

## تشغيل محلي

```bash
cd xsuitstore
python3 -m http.server 8000
# افتح http://localhost:8000
```

## اللي محتاج يتعمل (مرة واحدة)

### 1) قاعدة البيانات — Supabase (مجاني)
1. اعمل حساب على [supabase.com](https://supabase.com) ومشروع جديد (منطقة Frankfurt أقرب لمصر).
2. SQL Editor → New query → الصق كل `setup/schema.sql` → Run.
3. Settings → API: انسخ **Project URL** و **anon public key** وحطهم في `assets/js/config.js`:

```js
db: {
  url: "https://xxxxx.supabase.co",
  anonKey: "eyJhbGciOi...",
  table: "orders"
}
```

> الـ anon key مفتاح عام مصمم يبان في كود الموقع. **ممنوع** تحط `service_role key` في الواجهة.

4. Authentication → Users → Add user:
   - Email: `xsuitstore.official@gmail.com`
   - Password: الباسورد اللي نادي يختاره (Auto Confirm = ON)
   ده اللي بيدخل بيه على `admin.html`.

### 2) إشعار الإيميل مع كل طلب
اتبع الخطوات المكتوبة فوق في `setup/apps-script-notify.gs`:
Google Apps Script (بإيميل المتجر) → Deploy كـ Web app → انسخ الرابط →
Supabase → Database → Webhooks → Create hook على جدول `orders` حدث `INSERT` → الصق الرابط.
كل طلب جديد هيوصل إيميل على `xsuitstore.official@gmail.com` فيه كل البيانات ورقم الطلب.

### 3) النشر — Netlify (مجاني)
- اسحب مجلد المشروع على [app.netlify.com/drop](https://app.netlify.com/drop) أو اربطه بـ Git.
- الدومين المجاني: `xsuitstore.netlify.app` (أو أي اسم متاح).
- ملحوظة: Netlify Forms مش مستخدمينه كأساسي (Supabase هو الأساس)، بس الفورم فيه `data-netlify="true"`
  كخطة بديلة لو قاعدة البيانات مش متصلة.

### 4) انستجرام
لينك صفحة المتجر في `assets/js/config.js`:
```js
instagram: "https://instagram.com/xsuitstore"
```
بيظهر كأيقونة في الهيدر والفوتر. مسار الطلب الوحيد هو الفورم — مفيش أزرار طلب على انستجرام.

## إضافة منتج جديد
في `assets/js/data.js` انسخ كائن المنتج وغيّر:
`id`, `name`, `price`, `colors` (لون + صورة), `gallery`, `sizes`, `features`.
الكتالوج وصفحة المنتج بيقروا من نفس الملف.

## الأمان
- `admin.html` مش متظبط في أي لينك في الموقع + `noindex`. الدخول عن طريق Supabase Auth (باسورد مش في الكود).
- RLS مفعّل: الزائر يقدر **يضيف** طلب بس، ومش يقدر يقرأ طلبات حد.
- القراءة والتعديل للمستخدم المسجل دخول بس.
- لو الباسورد اتنسي: Supabase → Authentication → Users → Reset password.

## ملاحظات تقنية
- السلة محفوظة في `localStorage` (مش بتضيع مع الريفريش).
- الأنيميشن بيتوقف تلقائيًا لو الجهاز مفعّل عليه "تقليل الحركة" (`prefers-reduced-motion`).
- الفيديوهات مضغوطة H.264 720×1280 (1.6–2.3 ميجا) وبتشتغل بس لما تبان في الشاشة.
