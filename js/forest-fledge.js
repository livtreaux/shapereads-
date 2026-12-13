/* forest-fledge.js: animates the Fledge who is painted into the Forest Library scene.
   Same technique as fledge-anim.js (one WebGL draw call that bends the ORIGINAL artwork:
   blink, head tilt, wing wave), but it samples the SCENE picture itself, not the portrait,
   so every pixel is still the original scene art. Where the canvas sits, it paints the same
   pixels the <img> already shows, so the owl simply comes alive in place.

   - Needs no #owl and creates no ids, so it cannot collide with the Fledge chat view.
   - Classes used: .ffl (canvas). Deliberately not .gl (that is the SVG glow animation) and not .glv.
   - If WebGL is missing or the user prefers reduced motion, nothing is added and the static
     scene image stays exactly as it is.
   Load AFTER scene-fx.js, at the end of <body>. */
(function () {
  var cam = document.getElementById("cam");
  var sc = document.getElementById("scene");
  var base = cam && cam.querySelector("img");
  if (!cam || !sc || !base) return;
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  /* Where the portrait (560x560 owl art used in the chat view) lands inside the 1100px-wide
     scene image: uniform scale, small rotation, offset. Measured by feature-matching the two
     pictures; the glasses, eyes, beak and leaf line up to the pixel. Scaled by the image's real
     width, so it keeps working if the scene file is re-exported at a different size. */
  var REF_W = 1100, SC = 0.3382, ANG = 3.646 * Math.PI / 180, TX = 192.52, TY = 278.86;

  var VS = "attribute vec2 a;varying vec2 v;void main(){v=vec2(a.x*.5+.5,.5-a.y*.5);gl_Position=vec4(a,0.,1.);}";

  /* p0 / p / h are in the 560x560 PORTRAIT space the original shader was tuned in;
     uMi maps scene pixels -> portrait space, uM maps back for the texture lookup.
     With every animation uniform at 0 the output is exactly the scene pixel. */
  var FS = [
    "precision highp float;",
    "varying vec2 v;uniform sampler2D T;",
    "uniform vec2 uO,uT,uImg;uniform float uSz;uniform mat2 uM,uMi;",
    "uniform float uBlink,uHeadA,uHeadX,uHeadY,uWingA,uWingW,uWingP,uWingL,uHopY,uHappy;",
    "vec2 rot(vec2 d,float a){float c=cos(a),s=sin(a);return vec2(c*d.x-s*d.y,s*d.x+c*d.y);}",
    "float eyeMask(vec2 q,vec2 c,vec2 r){return 1.-smoothstep(.92,1.04,length((q-c)/r));}",
    "void main(){",
    " vec2 p0=uMi*(uO+v*uSz-uT);",
    " float fd=1.-smoothstep(225.,275.,length(p0-vec2(280.)));",
    " vec2 p=p0;p.y+=uHopY*fd;",
    " vec2 wp=vec2(398.,410.);vec2 wd=p-wp;float wr=length(wd);",
    " vec2 we=(p-vec2(462.,368.))/vec2(74.,108.);",
    " float ww=(1.-smoothstep(.5,1.,length(we)))*smoothstep(25.,120.,wr);",
    " float wa=uWingA+uWingW*sin(uWingP-wr*uWingL);",
    " vec2 q=wp+rot(wd,-wa*ww);",
    " vec2 hp=vec2(268.,352.);",
    " vec2 he=(q-vec2(266.,205.))/vec2(196.,226.);",
    " float wh=(1.-smoothstep(.8,1.04,length(he)))*(1.-smoothstep(305.,405.,q.y));",
    " vec2 h=hp+rot(q-hp-vec2(uHeadX,uHeadY)*wh,-uHeadA*wh);",
    " vec4 col=texture2D(T,(uM*h+uT)/uImg);",
    " vec2 l=h;",
    " vec2 ec=vec2(226.,252.);vec2 er=vec2(38.,35.);",
    " vec2 fc=vec2(357.,236.);vec2 fr=vec2(33.,36.);",
    " float m1=eyeMask(l,ec,er),m2=eyeMask(l,fc,fr);",
    " float bl=uBlink;float hp2=smoothstep(.15,.9,uHappy);",
    " vec2 u1=(l-ec)/er,u2=(l-fc)/fr;",
    " float cl1=mix(-1.12,.55+.32*(1.-u1.x*u1.x),bl);",
    " float cl2=mix(-1.12,.55+.32*(1.-u2.x*u2.x),bl);",
    " float in1=max(m1*(1.-smoothstep(cl1-.03,cl1+.03,u1.y)),m1*max(hp2,smoothstep(.8,.95,bl)));",
    " float in2=max(m2*(1.-smoothstep(cl2-.03,cl2+.03,u2.y)),m2*max(hp2,smoothstep(.8,.95,bl)));",
    " float ln1=m1*((1.-smoothstep(.0,.13,abs(u1.y-cl1)))*step(.02,bl)*(1.-hp2)+(1.-smoothstep(.0,.1,abs(u1.y-(-.2+.75*u1.x*u1.x))))*hp2);",
    " float ln2=m2*((1.-smoothstep(.0,.13,abs(u2.y-cl2)))*step(.02,bl)*(1.-hp2)+(1.-smoothstep(.0,.1,abs(u2.y-(-.2+.75*u2.x*u2.x))))*hp2);",
    " vec3 sk=vec3(.975,.93,.82);",
    " vec3 lid1=sk*mix(.9,1.,smoothstep(-1.,.4,u1.y));",
    " vec3 lid2=sk*mix(.9,1.,smoothstep(-1.,.4,u2.y));",
    " col.rgb=mix(col.rgb,lid1,in1);col.rgb=mix(col.rgb,lid2,in2);",
    " col.rgb=mix(col.rgb,vec3(.30,.20,.10),max(ln1,ln2)*.9);",
    " gl_FragColor=vec4(col.rgb,1.);",
    "}"
  ].join("\n");

  var cv, gl, prog, tex, U = {}, ready = false, raf = 0, running = false, onScreen = false, hotspot = null;

  function sh(type, src) {
    var o = gl.createShader(type);
    gl.shaderSource(o, src); gl.compileShader(o);
    if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o));
    return o;
  }

  function boot() {
    var nw = base.naturalWidth, nh = base.naturalHeight;
    if (!nw || !nh) return;
    var k = nw / REF_W, s = SC * k, tx = TX * k, ty = TY * k;
    var ca = Math.cos(ANG), sa = Math.sin(ANG), side = 560 * s;
    var cx = tx + s * (ca * 280 - sa * 280), cy = ty + s * (sa * 280 + ca * 280);
    var ox = cx - side / 2, oy = cy - side / 2;

    cv = document.createElement("canvas");
    cv.className = "ffl";
    cv.setAttribute("aria-hidden", "true");
    cv.width = cv.height = Math.min(640, Math.round(side * 3));
    cv.style.left = (ox / nw * 100) + "%";
    cv.style.top = (oy / nh * 100) + "%";
    cv.style.width = (side / nw * 100) + "%";
    cv.style.height = (side / nh * 100) + "%";
    gl = cv.getContext("webgl", { alpha: false, antialias: false, premultipliedAlpha: false });
    if (!gl) return;
    try {
      prog = gl.createProgram();
      gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS));
      gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS));
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error("link");
    } catch (e) { return; }
    gl.useProgram(prog);
    var buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    var loc = gl.getAttribLocation(prog, "a");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    ["uO", "uT", "uImg", "uSz", "uM", "uMi", "uBlink", "uHeadA", "uHeadX", "uHeadY", "uWingA", "uWingW", "uWingP", "uWingL", "uHopY", "uHappy"]
      .forEach(function (n) { U[n] = gl.getUniformLocation(prog, n); });
    /* column-major mat2s: M = s*R(ANG), Mi = inverse */
    gl.uniformMatrix2fv(U.uM, false, new Float32Array([s * ca, s * sa, -s * sa, s * ca]));
    gl.uniformMatrix2fv(U.uMi, false, new Float32Array([ca / s, -sa / s, sa / s, ca / s]));
    gl.uniform2f(U.uO, ox, oy);
    gl.uniform2f(U.uT, tx, ty);
    gl.uniform2f(U.uImg, nw, nh);
    gl.uniform1f(U.uSz, side);

    tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    try { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, base); } catch (e) { return; }
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.viewport(0, 0, cv.width, cv.height);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);        /* first frame = the untouched scene pixels */

    base.after(cv);                                /* above the picture, below clouds, mist and hotspots */
    ready = true;
    cv.addEventListener("webglcontextlost", function (e) { e.preventDefault(); stop(); cv.remove(); ready = false; });

    hotspot = cam.querySelector(".hsf");
    if (hotspot) {
      hotspot.addEventListener("pointerenter", function () { greet(); });
      hotspot.addEventListener("focus", function () { greet(); });
      hotspot.addEventListener("click", function () { st.hopStart = now(); st.happyUntil = now() + 1.2; });
    }
    sc.addEventListener("pointermove", function (e) {
      if (e.pointerType === "touch") return;
      var r = cv.getBoundingClientRect();
      st.fx = clamp((e.clientX - (r.left + r.width / 2)) / (sc.clientWidth * .5), -1, 1);
      st.fy = clamp((e.clientY - (r.top + r.height / 2)) / (sc.clientHeight * .5), -1, 1);
    }, { passive: true });
    sc.addEventListener("pointerleave", function () { st.fx = 0; st.fy = 0; });
    start();
  }

  /* ---------- motion ---------- */
  var D = Math.PI / 180;
  function now() { return performance.now() / 1000; }
  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
  function ss(a, b, x) { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }
  function lerp(a, b, k) { return a + (b - a) * k; }

  var st = {
    t0: 0, last: 0, happy: 0, happyUntil: 0, fx: 0, fy: 0, flx: 0, fly: 0,
    blinkAt: 0, blinkStart: -9, blinkDur: .26, waveStart: -9, nextWave: 0, hopStart: -9
  };
  function nextBlink(t) {
    var gap = 2.4 + Math.random() * 4.1;
    if (Math.random() < .12) gap = 7 + Math.random() * 3;
    st.blinkAt = t + gap;
  }
  function greet() { var t = now(); if (t - st.waveStart > 3.2) { st.waveStart = t; st.nextWave = t + 10 + Math.random() * 6; } }

  function frame(ms) {
    var t = ms / 1000;
    if (!st.t0) { st.t0 = t; nextBlink(t); st.nextWave = t + 3; }
    var dt = Math.min(.05, t - (st.last || t)); st.last = t;
    var tt = t - st.t0;

    if (t >= st.nextWave) { st.waveStart = t; st.nextWave = t + 9 + Math.random() * 7; }   /* friendly wave every ~10 s */
    st.happy = lerp(st.happy, t < st.happyUntil ? 1 : 0, 1 - Math.exp(-dt * (t < st.happyUntil ? 14 : 6)));
    st.flx = lerp(st.flx, st.fx, 1 - Math.exp(-dt * 5));
    st.fly = lerp(st.fly, st.fy, 1 - Math.exp(-dt * 5));

    /* blink: irregular, quick close / slower open, occasional double */
    if (t >= st.blinkAt) {
      st.blinkStart = t; st.blinkDur = .24 + Math.random() * .06;
      if (Math.random() < .14) st.blinkAt = t + st.blinkDur + .09; else nextBlink(t);
    }
    var blink = 0, bu = t - st.blinkStart;
    if (bu >= 0 && bu < st.blinkDur) {
      var c = st.blinkDur * .38;
      blink = bu < c ? ss(0, 1, bu / c) : 1 - ss(0, 1, (bu - c) / (st.blinkDur - c));
    }

    /* head: slow idle sway + gentle follow of the pointer (kept small: the owl is small on screen) */
    var idleA = (0.9 * Math.sin(tt * 2 * Math.PI / 9.3) + 0.5 * Math.sin(tt * 2 * Math.PI / 5.7 + 1.3)) * D;
    var wv = (t - st.waveStart) / 2.5, wvOn = wv >= 0 && wv < 1;
    var nodA = wvOn ? Math.sin(wv * Math.PI) * 1.1 * Math.sin(wv * Math.PI * 2) * D : 0;
    var headA = idleA + st.flx * 2.2 * D + nodA;
    var headX = st.flx * 2.4;
    var headY = st.fly * 1.6;

    /* wing: hello wave, plus a barely-there idle sway */
    var wEnv = wvOn ? ss(0, .16, wv) * (1 - ss(.78, 1, wv)) : 0;
    var wingBase = -3.2 * D * wEnv * (1 - .45 * st.happy) + (-.5 * D) * Math.sin(tt * 2 * Math.PI / 6.1);
    var wingAmp = 5.5 * D * wEnv * (1 - .88 * st.happy) + .8 * D * (.5 + .5 * Math.sin(tt * 2 * Math.PI / 8.3));
    var wingPh = wvOn ? wv * 2.5 * 2 * Math.PI * .95 : tt * 2 * Math.PI / 4.1;

    var hu = (t - st.hopStart) / .7, hopY = hu >= 0 && hu < 1 ? -4.5 * Math.sin(hu * Math.PI) : 0;

    gl.uniform1f(U.uBlink, blink);
    gl.uniform1f(U.uHeadA, headA);
    gl.uniform1f(U.uHeadX, headX);
    gl.uniform1f(U.uHeadY, headY);
    gl.uniform1f(U.uWingA, wingBase);
    gl.uniform1f(U.uWingW, wingAmp);
    gl.uniform1f(U.uWingP, wingPh);
    gl.uniform1f(U.uWingL, lerp(.006, .0012, st.happy));
    gl.uniform1f(U.uHopY, -hopY);
    gl.uniform1f(U.uHappy, st.happy);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    raf = running ? requestAnimationFrame(frame) : 0;
  }

  /* run only while the scene is on screen and the tab is visible */
  function start() { if (!running && ready && onScreen && !document.hidden) { running = true; st.last = 0; raf = requestAnimationFrame(frame); } }
  function stop() { running = false; if (raf) cancelAnimationFrame(raf); raf = 0; }
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (es) { onScreen = es[0].isIntersecting; onScreen ? start() : stop(); }, { threshold: .05 }).observe(sc);
  } else { onScreen = true; }
  document.addEventListener("visibilitychange", function () { document.hidden ? stop() : start(); });

  if (base.complete && base.naturalWidth) boot(); else base.addEventListener("load", boot, { once: true });
  window.__forestFledge = { st: st, wave: greet, hop: function () { st.hopStart = now(); } };   /* console debugging */
})();
