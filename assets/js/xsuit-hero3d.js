/* X-SUIT — مشهد الهيرو ثلاثي الأبعاد (three.js)
   من عائلة "المواد المصنوعة يدويًا" في أطلس الستايلات: قماش عظمي بيتموّج
   ببطء مع إضاءة ذهبية دافئة — نفس لغة البراند.
   مفيش تحميل قبل أول رسم، ومفيش تشغيل لو المستخدم طالب تقليل الحركة أو
   Data Saver، والـDPR مقفول على 1.5، والمشهد بيقف لما يخرج من الشاشة. */
(function () {
  "use strict";
  var hero = document.querySelector(".hero");
  if (!hero) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  var conn = navigator.connection || {};
  if (conn.saveData || /2g/.test(conn.effectiveType || "")) return;

  var canvas, renderer, scene, camera, mesh, base;
  var raf = 0, visible = true, started = false;
  var pointer = { x: 0, y: 0, tx: 0, ty: 0 };

  function boot() {
    if (started || !window.THREE) return;
    started = true;
    var T = window.THREE;

    canvas = document.createElement("canvas");
    canvas.className = "hero3d";
    canvas.setAttribute("aria-hidden", "true");
    hero.insertBefore(canvas, hero.firstChild);

    try {
      renderer = new T.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true, powerPreference: "low-power" });
    } catch (e) {
      if (canvas.parentNode) canvas.parentNode.removeChild(canvas);
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));

    scene = new T.Scene();
    camera = new T.PerspectiveCamera(42, 1, 0.1, 40);
    camera.position.set(0, 0, 6.2);

    var geo = new T.PlaneGeometry(15, 10, 84, 60);
    base = geo.attributes.position.array.slice(0);

    mesh = new T.Mesh(geo, new T.MeshStandardMaterial({
      color: 0xdccfb4, roughness: 0.8, metalness: 0.04, side: T.DoubleSide
    }));
    mesh.rotation.x = -0.22;
    mesh.position.y = -0.1;
    scene.add(mesh);

    scene.add(new T.AmbientLight(0xfff6e6, 0.8));
    var key = new T.DirectionalLight(0xe6c98a, 1.15);
    key.position.set(2.6, 3.2, 3.4);
    scene.add(key);
    var rim = new T.DirectionalLight(0x8a6a2b, 1.2);
    rim.position.set(-3, -1.4, -2);
    scene.add(rim);

    resize();
    window.addEventListener("resize", resize, { passive: true });

    if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
      hero.addEventListener("pointermove", function (e) {
        var r = hero.getBoundingClientRect();
        pointer.tx = ((e.clientX - r.left) / r.width - 0.5) * 0.5;
        pointer.ty = ((e.clientY - r.top) / r.height - 0.5) * 0.35;
      }, { passive: true });
    }

    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (es) {
        visible = es[0].isIntersecting;
        if (visible && !raf) loop();
      }, { threshold: 0 }).observe(hero);
    }

    requestAnimationFrame(function () { canvas.classList.add("on"); });
    loop();
  }

  function resize() {
    if (!renderer) return;
    var r = hero.getBoundingClientRect();
    var w = Math.max(r.width, 320), h = Math.max(r.height, 320);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }

  function loop() {
    raf = 0;
    if (!visible || !renderer) return;
    raf = requestAnimationFrame(loop);
    var t = performance.now() / 1000;
    var pos = mesh.geometry.attributes.position;
    var arr = pos.array;
    for (var i = 0; i < arr.length; i += 3) {
      var x = base[i], y = base[i + 1];
      arr[i + 2] = Math.sin(x * 1.15 + t * 0.62) * 0.13 + Math.sin(y * 1.9 + t * 0.47) * 0.085;
    }
    pos.needsUpdate = true;
    mesh.geometry.computeVertexNormals();

    pointer.x += (pointer.tx - pointer.x) * 0.06;
    pointer.y += (pointer.ty - pointer.y) * 0.06;
    mesh.rotation.y = Math.sin(t * 0.12) * 0.12 + pointer.x;
    mesh.rotation.x = -0.22 + pointer.y * 0.6;
    camera.position.z = 6.2 + Math.sin(t * 0.22) * 0.1;

    renderer.render(scene, camera);
  }

  function later() {
    var s = document.createElement("script");
    s.src = "assets/vendor/three.min.js";
    s.onload = function () {
      if (window.requestIdleCallback) requestIdleCallback(boot, { timeout: 900 });
      else setTimeout(boot, 120);
    };
    document.head.appendChild(s);
  }
  if (document.readyState === "complete") setTimeout(later, 60);
  else window.addEventListener("load", function () { setTimeout(later, 60); });
})();
