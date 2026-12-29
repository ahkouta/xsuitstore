/* X-SUIT — تعديلات مبادئ Apple اللي محتاجة JS صغير
   1) لون شريط المتصفح على الموبايل يطابق الثيم الفاتح
   2) وقف الشيمر أول ما الصورة تحمّل فعلاً */
(function () {
  "use strict";

  var LIGHT = "#f7f6f2";
  var meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute("content", LIGHT);

  function settle(root) {
    var boxes = (root || document).querySelectorAll(".card-media,.gal-main,.rack-hang");
    for (var i = 0; i < boxes.length; i++) {
      (function (box) {
        var img = box.querySelector("img");
        if (!img) { box.classList.add("is-loaded"); return; }
        if (img.complete && img.naturalWidth) { box.classList.add("is-loaded"); return; }
        img.addEventListener("load", function () { box.classList.add("is-loaded"); }, { once: true });
        img.addEventListener("error", function () { box.classList.add("is-loaded"); }, { once: true });
      })(boxes[i]);
    }
  }

  function run() { settle(); setTimeout(settle, 1200); setTimeout(settle, 3000); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", run);
  else run();
  window.addEventListener("load", function () { settle(); });
})();
