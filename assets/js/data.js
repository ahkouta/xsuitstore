/* بيانات المنتجات — أي منتج جديد يتضاف هنا ككارت جديد في المصفوفة */
window.XSUIT_PRODUCTS = [
  {
    id: "3049",
    slug: "boxfit-wide-leg",
    name: "بوكس فيت وايد ليج",
    sub: "طقم بجاكيت وبنطلون — قصة وايد ليج",
    price: 885,
    /* السعر قبل الخصم — سيبها null لحد ما يكون فيه خصم حقيقي.
       لو حطيت رقم هنا، استيكر الخصم بيظهر لوحده على الكارت وفي صفحة المنتج. */
    compare: null,
    badge: "المجموعة الجديدة",
    material: "ميلتون سفنجي قطن لايت — معالجة ضد الوبر والانكماش",
    colors: [
      { id: "black",  name: "أسود",  hex: "#15161a", img: "assets/img/product-black", card: "assets/img/product-black-card" },
      { id: "navy",   name: "كحلي",  hex: "#1e2839", img: "assets/img/product-navy", card: "assets/img/product-navy-card" },
      { id: "olive",  name: "زيتي",  hex: "#4b503c", img: "assets/img/product-olive", card: "assets/img/product-olive-card" },
      { id: "silver", name: "فضي",   hex: "#c3c3c3", img: "assets/img/product-silver", card: "assets/img/product-silver-card" }
    ],
    gallery: [
      { img: "assets/img/product-black",       alt: "بوكس فيت وايد ليج أسود — قدام" },
      { img: "assets/img/product-navy",        alt: "بوكس فيت وايد ليج كحلي — قدام" },
      { img: "assets/img/product-olive",       alt: "بوكس فيت وايد ليج زيتي — قدام" },
      { img: "assets/img/product-silver",      alt: "بوكس فيت وايد ليج فضي — قدام" },
      { img: "assets/img/product-silver-real", alt: "بوكس فيت وايد ليج فضي — صورة على الطبيعة" }
    ],
    sizes: [
      { id: "L",   label: "L",   weight: "من 50 لـ 70 كجم" },
      { id: "XL",  label: "XL",  weight: "من 70 لـ 85 كجم" },
      { id: "XXL", label: "XXL", weight: "من 85 لـ 100 كجم" }
    ],
    features: [
      { t: "خامة ميلتون سفنجي", d: "قطن لايت، خفيف على الجسم، ومش بيثقل في الحركة." },
      { t: "ضد الوبر والانكماش", d: "بتفضل زي أول يوم بعد الغسيل. مفيش وبر ومفيش انكماش." },
      { t: "قصة وايد ليج", d: "واسعة من تحت والحركة مفتوحة. الفيت اللي بيمشي مع كل حاجة." },
      { t: "تفاصيل الخط الأبيض", d: "خط أبيض على الجاكيت والبنطلون، بيكسر اللون ويخلي الشكل حاد." }
    ]
  }
];

/* آراء العملاء — بتتحط هنا بس لما يكون فيه طلبات حقيقية.
   الشكل: { name: "اسم العميل", text: "رأيه", color: "أسود", size: "L", photo: "assets/img/..." }
   طالما المصفوفة فاضية، قسم الآراء مش بيظهر في الموقع. */
window.XSUIT_REVIEWS = [];
