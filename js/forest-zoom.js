/* forest-zoom.js: zoom in / out / reset (+ drag, pinch, ctrl-wheel, keyboard) for the Forest Library scene.
   Moves only #pan (a wrapper added around #zoomer), so it never fights the existing
   "step inside" animation, which still runs on #zoomer.
   Load AFTER scene-fx.js, at the end of <body>. */
(function () {
  var sc = document.getElementById("scene");
  var pan = document.getElementById("pan");
  var ctl = document.getElementById("zoomctl");
  var forest = document.getElementById("forest");
  if (!sc || !pan || !ctl) return;

  var MIN = 1, MAX = 4, STEP = 1.5, z = 1, tx = 0, ty = 0;
  var bIn = ctl.querySelector('[data-z="in"]'), bOut = ctl.querySelector('[data-z="out"]'),
      bReset = ctl.querySelector('[data-z="reset"]'), read = ctl.querySelector(".zr");

  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
  function apply() {
    var w = sc.clientWidth, h = sc.clientHeight;
    tx = clamp(tx, w - w * z, 0); ty = clamp(ty, h - h * z, 0);      /* the picture never pulls away from the frame */
    if (z <= 1.001) { z = 1; tx = 0; ty = 0; }
    pan.style.setProperty("--zs", z.toFixed(3));
    pan.style.setProperty("--tx", tx.toFixed(1) + "px");
    pan.style.setProperty("--ty", ty.toFixed(1) + "px");
    sc.classList.toggle("zoomed", z > 1);
    read.textContent = Math.round(z * 100) + "%";
    bIn.disabled = z >= MAX - .001; bOut.disabled = z <= 1; bReset.disabled = z <= 1;
  }
  /* zoom about a point (cx, cy) given in scene coordinates, so that point stays under the cursor */
  function zoomAt(nz, cx, cy) {
    nz = clamp(nz, MIN, MAX);
    var k = nz / z; tx = cx - (cx - tx) * k; ty = cy - (cy - ty) * k; z = nz; apply();
  }
  /* the scene can be larger than the visible stage (cover fit), so zoom about the centre of what is actually on screen */
  function stageRect() { return (sc.parentNode || sc).getBoundingClientRect(); }
  function zoomBy(f) {
    var r = sc.getBoundingClientRect(), v = stageRect();
    zoomAt(z * f, clamp(v.left + v.width / 2 - r.left, 0, r.width), clamp(v.top + v.height / 2 - r.top, 0, r.height));
  }
  function reset() { z = 1; tx = 0; ty = 0; apply(); }
  function local(e) { var r = sc.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }

  ctl.addEventListener("click", function (e) {
    var b = e.target.closest("button"); if (!b || b.disabled) return;
    var a = b.getAttribute("data-z");
    if (a === "in") zoomBy(STEP); else if (a === "out") zoomBy(1 / STEP); else reset();
  });
  ctl.addEventListener("pointerdown", function (e) { e.stopPropagation(); });   /* buttons must not start a drag */

  /* drag to pan (only when zoomed in) + two-finger pinch */
  var drag = null, moved = false, pts = {}, pinch = null;
  sc.addEventListener("pointerdown", function (e) {
    pts[e.pointerId] = { x: e.clientX, y: e.clientY }; moved = false;
    var ids = Object.keys(pts);
    if (ids.length === 2) {
      var a = pts[ids[0]], b = pts[ids[1]];
      pinch = { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, z: z }; drag = null;
    } else if (ids.length === 1) {
      drag = { x: e.clientX, y: e.clientY, tx: tx, ty: ty };
    }
  });
  sc.addEventListener("pointermove", function (e) {
    if (!pts[e.pointerId]) return;
    pts[e.pointerId] = { x: e.clientX, y: e.clientY };
    var ids = Object.keys(pts);
    if (pinch && ids.length === 2) {
      var a = pts[ids[0]], b = pts[ids[1]], r = sc.getBoundingClientRect();
      moved = true; pan.classList.add("dragging");
      zoomAt(pinch.z * (Math.hypot(a.x - b.x, a.y - b.y) / pinch.d), (a.x + b.x) / 2 - r.left, (a.y + b.y) / 2 - r.top);
    } else if (drag && z > 1) {
      var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (!moved && Math.hypot(dx, dy) > 6) { moved = true; pan.classList.add("dragging"); try { sc.setPointerCapture(e.pointerId); } catch (x) {} }
      if (moved) { tx = drag.tx + dx; ty = drag.ty + dy; apply(); }
    }
  });
  function up(e) {
    delete pts[e.pointerId];
    if (Object.keys(pts).length < 2) pinch = null;
    if (!Object.keys(pts).length) { drag = null; pan.classList.remove("dragging"); }
  }
  sc.addEventListener("pointerup", up);
  sc.addEventListener("pointercancel", up);
  /* a drag must never count as a click on a treehouse / Fledge */
  sc.addEventListener("click", function (e) { if (moved) { e.stopPropagation(); e.preventDefault(); moved = false; } }, true);

  /* ctrl/cmd + wheel (and trackpad pinch) zooms; plain wheel / two-finger scroll pans once zoomed */
  sc.addEventListener("wheel", function (e) {
    if (e.ctrlKey || e.metaKey) {
      e.preventDefault(); var p = local(e); zoomAt(z * Math.exp(-e.deltaY * .01), p.x, p.y);
    } else if (z > 1) {
      e.preventDefault(); tx -= e.deltaX; ty -= e.deltaY; apply();
    }
  }, { passive: false });

  /* keyboard: + - 0, arrows pan while zoomed */
  sc.addEventListener("keydown", function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    var k = e.key, n = 60;
    if (k === "+" || k === "=") { zoomBy(STEP); e.preventDefault(); }
    else if (k === "-" || k === "_") { zoomBy(1 / STEP); e.preventDefault(); }
    else if (k === "0") { reset(); e.preventDefault(); }
    else if (z > 1 && /^Arrow/.test(k) && e.target === sc) {
      if (k === "ArrowLeft") tx += n; else if (k === "ArrowRight") tx -= n; else if (k === "ArrowUp") ty += n; else ty -= n;
      apply(); e.preventDefault();
    }
  });
  /* tabbing to a treehouse that is off-screen while zoomed: slide it into view */
  sc.addEventListener("focusin", function (e) {
    var el = e.target; if (z <= 1 || !el.classList || !el.classList.contains("hs")) return;
    var r = el.getBoundingClientRect(), s = stageRect(), m = 24;
    if (r.left < s.left + m) tx += s.left + m - r.left; else if (r.right > s.right - m) tx -= r.right - (s.right - m);
    if (r.top < s.top + m) ty += s.top + m - r.top; else if (r.bottom > s.bottom - m) ty -= r.bottom - (s.bottom - m);
    apply();
  });

  if ("ResizeObserver" in window) new ResizeObserver(apply).observe(sc);
  /* leaving the Forest Library (entering a treehouse, Fledge chat, catalog...) returns to the full one-page view */
  if (forest && "MutationObserver" in window) {
    new MutationObserver(function () { if (forest.hidden) reset(); }).observe(forest, { attributes: true, attributeFilter: ["hidden"] });
  }
  apply();
  window.__forestZoom = { zoomIn: function () { zoomBy(STEP); }, zoomOut: function () { zoomBy(1 / STEP); }, reset: reset };
})();
