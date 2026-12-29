/* X-SUIT — تشغيل مكتبات الحركة (Motion + Anime.js)
   بيشتغل بعد ما الملفين يتحمّلوا من assets/vendor/.
   لو أي مكتبة مش موجودة، أو المستخدم طالب تقليل الحركة، مفيش أي حاجة بتتنفّذ
   والموقع بيرجع لحركة CSS العادية. */
(function () {
  "use strict";
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduce) return;

  var root = document.documentElement;
  var Motion = window.Motion || null;
  var anime = window.anime || null;
  var hasMotion = Motion && typeof Motion.animate === "function";
  var hasAnime = anime && typeof anime.animate === "function";
  if (!hasMotion && !hasAnime) return;
  if (hasMotion) root.classList.add("motion-on");

  /* ---------- 1) Motion: كشف ناعم بالسكرول بدل الـCSS ---------- */
  if (hasMotion) {
    var revealTargets = document.querySelectorAll(".reveal:not(.in), .rack-item, .card");
    var seen = new WeakSet();
    if ("IntersectionObserver" in window) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting || seen.has(entry.target)) return;
          seen.add(entry.target);
          Motion.animate(entry.target, { opacity: [0, 1], y: [18, 0] }, {
            duration: 0.55, delay: 0.04, easing: [0.22, 1, 0.36, 1]
          });
          io.unobserve(entry.target);
        });
      }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
      revealTargets.forEach(function (el) {
        if (el.getBoundingClientRect().top < window.innerHeight * 0.9) { seen.add(el); return; }
        el.style.opacity = "0";
        io.observe(el);
      });
    }
    /* ---------- 2) Motion: رفع الكارت بنابض عند الهوفر ---------- */
    if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
      document.querySelectorAll(".card, .rack-item").forEach(function (card) {
        card.addEventListener("pointerenter", function () {
          Motion.animate(card, { y: -6 }, { type: "spring", stiffness: 320, damping: 26 });
        });
        card.addEventListener("pointerleave", function () {
          Motion.animate(card, { y: 0 }, { type: "spring", stiffness: 300, damping: 28 });
        });
      });
    }
  }

  /* ---------- 3) Anime.js: دخول الهيرو كخط زمني ---------- */
  if (hasAnime) {
    var hero = document.querySelector(".hero");
    if (hero) {
      var parts = hero.querySelectorAll(".hero-title, .hero-sub, .hero .btn, .hero-product");
      if (parts.length && anime.createTimeline) {
        root.classList.add("anime-on");
        var tl = anime.createTimeline({ defaults: { duration: 620, easing: "out(3)" } });
        tl.add(parts[0], { opacity: [0, 1], translateY: [22, 0] }, 0);
        for (var i = 1; i < parts.length; i++) {
          tl.add(parts[i], { opacity: [0, 1], translateY: [18, 0] }, 90 * i);
        }
      }
    }
  }

})();
