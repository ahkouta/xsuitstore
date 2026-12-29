/* X-SUIT STORE — صفحة تتبّع الطلب
   بتقرأ الطلبات المحفوظة على نفس الجهاز (xsuit_orders_local_v1) ومش بتدّعي حالة مش معروفة. */
(function () {
  function init() {
    var form = document.getElementById('trackForm');
    if (!form) return;
    var err = document.getElementById('trackError'),
        res = document.getElementById('trackResult'),
        miss = document.getElementById('trackMiss'),
        head = document.getElementById('trackHead'),
        steps = document.getElementById('trackSteps');

    function orders() {
      try {
        var raw = JSON.parse(localStorage.getItem('xsuit_orders_local_v1') || '[]');
        return Array.isArray(raw) ? raw : [];
      } catch (e) { return []; }
    }
    function norm(s) { return String(s || '').replace(/[^0-9a-zA-Z]/g, '').toLowerCase(); }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (err) err.hidden = true;
      if (res) res.hidden = true;
      if (miss) miss.hidden = true;
      var id = norm(document.getElementById('trackId').value),
          tail = String(document.getElementById('trackPhone').value || '').replace(/\D/g, '');
      if (!id || tail.length !== 4) {
        if (err) { err.textContent = 'اكتب رقم الأوردر وآخر 4 أرقام من الموبايل.'; err.hidden = false; }
        return;
      }
      var hit = orders().filter(function (o) {
        return norm(o.id) === id && String(o.phone || '').slice(-4) === tail;
      })[0];
      if (!hit) { if (miss) miss.hidden = false; return; }
      var d = new Date(hit.date);
      var when = isNaN(d) ? '' : d.toLocaleDateString('ar-EG', { day: 'numeric', month: 'long' });
      if (head) head.textContent = 'أوردر ' + hit.id + ' — اتسجل' + (when ? ' في ' + when : '') + '.';
      if (steps) {
        steps.innerHTML =
          '<li class="done"><b>الأوردر اتسجل</b><span>وصلنا طلبك، ومحفوظ عندنا.</span></li>' +
          '<li><b>بنأكد عليك في مكالمة</b><span>بنكلمك على رقمك نأكد العنوان والمقاس.</span></li>' +
          '<li><b>في الطريق</b><span>بنحدد معاك الميعاد في المكالمة.</span></li>' +
          '<li><b>تم التسليم</b><span>بتدفع كاش عند الاستلام.</span></li>';
      }
      if (res) res.hidden = false;
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
