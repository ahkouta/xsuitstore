/* X-SUIT — رسم بياني للطلبات في لوحة التحكم (Recharts، نفس المحرك اللي shadcn/ui Charts مبني عليه)
   بيتحمّل بس لو الصفحة فيها حاوية #admChart، فالصفحات العادية مش بتنزّل React ولا Recharts. */
(function () {
  "use strict";
  var box = document.getElementById("admChart");
  if (!box) return;

  var FILES = [
    "assets/vendor/react.production.min.js",
    "assets/vendor/react-dom.production.min.js",
    "assets/vendor/recharts.min.js"
  ];

  function load(src) {
    return new Promise(function (resolve, reject) {
      var s = document.createElement("script");
      s.src = src;
      s.onload = resolve;
      s.onerror = reject;
      document.head.appendChild(s);
    });
  }

  function dayKey(d) {
    var x = new Date(d);
    if (isNaN(x)) return null;
    return x.toISOString().slice(0, 10);
  }

  function lastSeven(orders) {
    var days = [];
    var now = new Date();
    for (var i = 6; i >= 0; i--) {
      var d = new Date(now.getTime() - i * 86400000);
      days.push({ key: dayKey(d), label: d.getDate() + "/" + (d.getMonth() + 1), orders: 0, total: 0 });
    }
    var map = {};
    days.forEach(function (d) { map[d.key] = d; });
    orders.forEach(function (o) {
      var k = dayKey(o.created_at || o.date || o.ts || "");
      if (!k || !map[k]) return;
      if (String(o.status || "") === "canceled") return;
      map[k].orders += 1;
      map[k].total += Number(o.total || 0);
    });
    return days;
  }

  function msg(text) {
    box.innerHTML = '<p class="adm-hint" style="margin:14px 0">' + text + "</p>";
  }

  load(FILES[0]).then(function () { return load(FILES[1]); }).then(function () { return load(FILES[2]); })
    .then(function () {
      var React = window.React, ReactDOM = window.ReactDOM, R = window.Recharts;
      if (!React || !ReactDOM || !R) { msg("مكتبة الرسم مش متاحة."); return; }
      var raw = [];
      try { raw = JSON.parse(localStorage.getItem("xsuit_orders_local_v1") || "[]"); } catch (e) { raw = []; }
      if (!raw.length) { msg("مفيش طلبات محفوظة على المتصفح، فمفيش رسم بياني. الرسم بيظهر لما تكون فيه طلبات."); return; }
      var data = lastSeven(raw);
      var el = React.createElement;
      var chart = el(R.ResponsiveContainer, { width: "100%", height: 240 },
        el(R.BarChart, { data: data, margin: { top: 8, right: 8, left: -18, bottom: 0 } },
          el(R.CartesianGrid, { vertical: false, stroke: "#e2ded4" }),
          el(R.XAxis, { dataKey: "label", tick: { fontSize: 12, fill: "#5d5b55" }, axisLine: false, tickLine: false }),
          el(R.YAxis, { allowDecimals: false, tick: { fontSize: 12, fill: "#5d5b55" }, axisLine: false, tickLine: false }),
          el(R.Tooltip, { formatter: function (v, n) { return [v, n === "orders" ? "طلبات" : "جنيه"]; } }),
          el(R.Bar, { dataKey: "orders", fill: "#8a6a2b", radius: [4, 4, 0, 0], maxBarSize: 46 })
        )
      );
      ReactDOM.render(chart, box);
      var box2 = document.getElementById("chartBox");
      if (box2) box2.hidden = false;
    })
    .catch(function () { msg("الرسم مش اتحمّل."); });
})();
