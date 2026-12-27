/* X-SUIT STORE — حاسبة المقاس بالوزن (صفحة المقاسات)
   ملف خارجي عشان سياسة الأمان في الموقع بتمنع السكربتات المضمّنة. */
(function () {
  function init() {
    var r = document.getElementById('wRange');
    if (!r) return;
    var out = document.getElementById('wVal'),
        res = document.getElementById('wSize'),
        note = document.getElementById('wNote');

    function sizeOf(w) {
      if (w < 70) return 'L';
      if (w < 85) return 'XL';
      return 'XXL';
    }

    function update() {
      var w = Number(r.value);
      out.textContent = w + ' كجم';
      res.textContent = sizeOf(w);
      var n = '';
      if (w < 50) n = 'وزنك أقل من أول مقاس عندنا، وأقرب مقاس ليك هو L.';
      else if (w > 100) n = 'وزنك فوق آخر مقاس عندنا، وأقرب مقاس ليك هو XXL.';
      else if (w === 70 || w === 85) n = 'وزنك على الحد بالظبط، خد الأكبر.';
      note.textContent = n;
    }

    r.addEventListener('input', update);
    update();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
