/* X-SUIT — إضافات صفحات المقاسات والتشيك أوت (ملف مستقل) */
(function () {
  function ready(f) { if (document.readyState !== "loading") f(); else document.addEventListener("DOMContentLoaded", f); }
  ready(function () {
    /* صفحة المقاسات: ملاحظة الطول الاختيارية */
    var h = document.getElementById("hInput"), note = document.getElementById("hNote"), r = document.getElementById("wRange");
    if (h && note && r) {
      var sizeOf = function (w) { return w < 70 ? "L" : (w < 85 ? "XL" : "XXL"); };
      var upd = function () {
        var w = Number(r.value) || 0, hv = Number(h.value) || 0;
        var msg = "المقاس عندنا بيتحدد بالوزن. الطول بيساعد بس لو وزنك على الحد بالظبط.";
        if (hv) {
          if (hv >= 185 && w >= 68 && w < 75) msg = "طولك " + hv + " سم ووزنك على الحد — خد XL، الطول بيفرق هنا.";
          else if (hv < 170 && w >= 80 && w < 85) msg = "طولك " + hv + " سم — خد XL برضه، المقاس بالوزن مش بالطول.";
          else msg = "وزنك " + w + " كجم وطولك " + hv + " سم — مقاسك " + sizeOf(w) + ".";
        }
        note.textContent = msg;
      };
      r.addEventListener("input", upd);
      h.addEventListener("input", upd);
      upd();
    }
    /* التشيك أوت: أقرب علامة مميزة بتتضاف للعنوان */
    var form = document.getElementById("checkForm"), lm = document.getElementById("landmark"), ad = document.getElementById("address");
    if (form && lm && ad) {
      form.addEventListener("submit", function () {
        var v = lm.value.trim();
        if (v && ad.value.indexOf("أقرب علامة") < 0) ad.value = ad.value.trim() + " — أقرب علامة: " + v;
      }, true);
    }
  });
})();
