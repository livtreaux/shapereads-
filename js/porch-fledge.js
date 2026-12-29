/* porch-fledge.js: animates the Fledge painted into the Little Women porch.
   Same technique as fledge-anim.js / forest-fledge.js: one WebGL draw call that bends and
   lids the original artwork (blink, head sway, wing wave, jaw). No cut-outs, no new art.
   Hooks it reads (set by index.html):
     #greetAv.speaking  greeting is being spoken
     #owl --open        0..1 mouth level written by the existing lipLoop
   Runs only while .lwporch is displayed, i.e. #room.lw:not(.reading).
   All coordinates are pixels of treehouse-welcome-littlewomen.jpg (1344x756). */
(function () {
  var porch = document.querySelector("#room .lwporch");
  var av = document.getElementById("greetAv");
  var owl = document.getElementById("owl");
  if (!porch || !av || !("IntersectionObserver" in window)) return;

  /* the patch of the picture the canvas covers. reader.css positions .pfl with these
     same numbers, so change both together. */
  var IW = 1344, IH = 756, RX = 285, RY = 275, RW = 335, RH = 285;

  /* outlines in picture pixels, x,y pairs. Only what is inside them moves, so the railing
     and window behind Fledge stay straight. */
  var HEAD = [304,291,318,299,347,309,377,299,407,291,427,275,433,292,460,297,487,291,504,276,507,301,511,314,503,321,515,337,529,357,532,367,526,385,527,399,517,423,507,445,493,453,467,463,430,467,380,464,347,453,323,431,309,410,316,397,309,383,323,370,319,344,306,323];
  function outlines() {
    var c = document.createElement("canvas"); c.width = RW; c.height = RH;
    var x = c.getContext("2d");
    x.fillStyle = "#000"; x.fillRect(0, 0, RW, RH);
    x.globalCompositeOperation = "lighter"; x.lineJoin = "round";
    [[HEAD, "0,255,0", 8]].forEach(function (o) {
      var one = document.createElement("canvas"); one.width = RW; one.height = RH;
      var g = one.getContext("2d");
      g.beginPath();
      for (var i = 0; i < o[0].length; i += 2) g.lineTo(o[0][i] - RX, o[0][i + 1] - RY);
      g.closePath(); g.lineJoin = "round";
      g.fillStyle = g.strokeStyle = "rgb(" + o[1] + ")";
      /* feather: wide and faint first, then narrower and solid. o[2] = fully weighted margin */
      var m = o[2];
      [[m + 36, .12], [m + 30, .15], [m + 24, .2], [m + 18, .25], [m + 12, .35], [m + 6, .5], [m, 1]].forEach(function (l) {
        g.globalAlpha = l[1]; g.lineWidth = l[0]; g.stroke();
      });
      g.globalAlpha = 1; g.fill();
      x.drawImage(one, 0, 0);
    });
    return c;
  }

  var VS = "attribute vec2 a;varying vec2 v;void main(){v=vec2(a.x*.5+.5,.5-a.y*.5);gl_Position=vec4(a,0.,1.);}";
  var FS = [
    "precision highp float;",
    "varying vec2 v;uniform sampler2D T,M,W,P;",
    "uniform float uBlink,uJaw,uHeadA,uWingA,uWingW,uWingP;",
    "vec2 rot(vec2 d,float a){float c=cos(a),s=sin(a);return vec2(c*d.x-s*d.y,s*d.x+c*d.y);}",
    "void lid(inout vec3 col,vec2 p,vec2 c,vec2 r,vec3 skin){",
    " vec2 u=(p-c)/r;",
    " float m=1.-smoothstep(.94,1.12,length(u));",
    " float cl=mix(-1.15,.55+.32*(1.-u.x*u.x),uBlink);",
    " float in1=max(m*(1.-smoothstep(cl-.04,cl+.04,u.y)),m*smoothstep(.8,.95,uBlink));",
    " float ln=m*(1.-smoothstep(0.,.14,abs(u.y-cl)))*step(.02,uBlink);",
    " col=mix(col,skin*mix(.9,1.,smoothstep(-1.,.4,u.y)),in1);",
    " col=mix(col,vec3(.30,.20,.10),ln*.9);",
    "}",
    "vec2 uv(vec2 p){return (p-vec2(" + RX + ".," + RY + ".))/vec2(" + RW + ".," + RH + ".);}",
    "void main(){",
    " vec2 p=vec2(" + RX + ".," + RY + ".)+v*vec2(" + RW + ".," + RH + ".);",
    " /* head: tilts about the neck, fading out into the chest */",
    " vec2 hp=vec2(443.,457.);",
    " float wh=texture2D(M,uv(p)).g*(1.-smoothstep(420.,478.,p.y));",
    " vec2 h=hp+rot(p-hp,-uHeadA*wh);",
    " /* jaw: the lower mandible moves; + opens further, - closes */",
    " float wj=(1.-smoothstep(.5,1.,length((h-vec2(440.,428.))/vec2(22.,20.))))*smoothstep(411.,429.,h.y);",
    " vec3 col=texture2D(T,(h-vec2(0.,uJaw*wj))/vec2(" + IW + ".," + IH + ".)).rgb;",
    " /* wing: a rigid cut-out turning about the shoulder. Lift it off (patch behind), turn it, lay it back.",
    "    Nothing outside the cut-out is ever moved. */",
    " vec2 wp=vec2(507.,477.);vec2 wd=h-wp;float wr=length(wd);",
    " float wa=(uWingA+uWingW*sin(uWingP-wr*.009))*smoothstep(12.,60.,wr);",
    " vec2 q=wp+rot(wd,-wa);",
    " /* the patch fades in only as the wing actually moves, so at rest this is the original art */",
    " col=mix(col,texture2D(P,uv(h)).rgb,texture2D(W,uv(h)).b*smoothstep(0.,1.5,abs(wa)*wr));",
    " col=mix(col,texture2D(T,q/vec2(" + IW + ".," + IH + ".)).rgb,texture2D(W,uv(q)).r);",
    " lid(col,h,vec2(393.8,383.8),vec2(24.,24.),vec3(.95,.875,.74));",
    " lid(col,h,vec2(481.7,371.8),vec2(20.5,21.5),vec3(.94,.865,.73));",
    " gl_FragColor=vec4(col,1.);",
    "}"
  ].join("\n");

  var cv = document.createElement("canvas");
  cv.className = "pfl";
  cv.setAttribute("aria-hidden", "true");
  var gl = cv.getContext("webgl", { alpha: false, antialias: false });
  if (!gl) return;

  function sh(type, src) {
    var o = gl.createShader(type);
    gl.shaderSource(o, src); gl.compileShader(o);
    if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o));
    return o;
  }

  var U = {}, img = null, matte = null, plate = null, pending = 3, ready = false, dead = false, raf = 0, onScreen = false, st;
  var reduce = matchMedia("(prefers-reduced-motion: reduce)");
  var D = Math.PI / 180;
  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
  function ss(a, b, x) { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }
  function lerp(a, b, k) { return a + (b - a) * k; }

  /* loaded on the first visit to the porch, so no other page pays for it */
  function load() {
    if (img || dead) return;
    function get(src) {
      var i = new Image();
      i.onload = function () { if (!--pending) boot(); };
      i.src = src;
      return i;
    }
    img = get("assets/treehouse-welcome-littlewomen.jpg?v=3");
    matte = get("assets/porch-wing-matte.png?v=1");
    plate = get("assets/porch-wing-plate.jpg?v=1");
  }

  function boot() {
    try {
      var prog = gl.createProgram();
      gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS));
      gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS));
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error("link");
      gl.useProgram(prog);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
      var loc = gl.getAttribLocation(prog, "a");
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
      ["uBlink", "uJaw", "uHeadA", "uWingA", "uWingW", "uWingP"]
        .forEach(function (n) { U[n] = gl.getUniformLocation(prog, n); });
      [img, outlines(), matte, plate].forEach(function (source, unit) {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, source);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      });
      ["M", "W", "P"].forEach(function (n, i) { gl.uniform1i(gl.getUniformLocation(prog, n), i + 1); });
    } catch (e) { dead = true; return; }   /* static porch stays as it is */
    porch.appendChild(cv);
    ready = true;
    if ("ResizeObserver" in window) new ResizeObserver(size).observe(cv);
    size();
    update();
  }

  function size() {
    var r = Math.min(window.devicePixelRatio || 1, 2);
    var w = Math.round(cv.clientWidth * r) || RW * 2, h = Math.round(cv.clientHeight * r) || RH * 2;
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; if (ready) draw(0, 0, 0, 0, 0, 0); }
  }

  function draw(blink, jaw, head, wingA, wingW, wingP) {
    gl.viewport(0, 0, cv.width, cv.height);
    gl.uniform1f(U.uBlink, blink);
    gl.uniform1f(U.uJaw, jaw);
    gl.uniform1f(U.uHeadA, head);
    gl.uniform1f(U.uWingA, wingA);
    gl.uniform1f(U.uWingW, wingW);
    gl.uniform1f(U.uWingP, wingP);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  /* ---------- motion (same timings as the other two Fledges) ---------- */
  function fresh(t) {
    return { t0: t, last: t, speech: 0, open: 0, blinkAt: t + 1.6, blinkStart: -9, blinkDur: .26,
             waveStart: -9, nextWave: t + .9 };
  }
  function nextBlink(t) {
    var gap = 2.4 + Math.random() * 4.1;
    if (Math.random() < .12) gap = 7 + Math.random() * 3;
    st.blinkAt = t + gap;
  }

  function frame(ms) {
    var t = ms / 1000;
    if (!st) st = fresh(t);
    var dt = clamp(t - st.last, 0, .05); st.last = t;
    var tt = t - st.t0;

    var talking = av.classList.contains("speaking");
    st.speech = lerp(st.speech, talking ? 1 : 0, 1 - Math.exp(-dt * (talking ? 8 : 5)));
    var openT = owl ? clamp(parseFloat(owl.style.getPropertyValue("--open")) || 0, 0, 1) : 0;
    st.open = lerp(st.open, openT, 1 - Math.exp(-dt * 30));
    /* the painted beak is already open, so speech swings around that pose and settles back to it */
    var jaw = st.speech * (st.open - .4) * 10;

    if (t >= st.blinkAt) {
      st.blinkStart = t; st.blinkDur = .24 + Math.random() * .06;
      if (Math.random() < .14) st.blinkAt = t + st.blinkDur + .09; else nextBlink(t);
    }
    var blink = 0, bu = t - st.blinkStart;
    if (bu >= 0 && bu < st.blinkDur) {
      var c = st.blinkDur * .38;
      blink = bu < c ? ss(0, 1, bu / c) : 1 - ss(0, 1, (bu - c) / (st.blinkDur - c));
    }

    if (t >= st.nextWave) { st.waveStart = t; st.nextWave = t + 9 + Math.random() * 7; }
    var wv = (t - st.waveStart) / 2.5, wvOn = wv >= 0 && wv < 1;
    var wEnv = wvOn ? ss(0, .16, wv) * (1 - ss(.78, 1, wv)) : 0;

    var idle = (0.9 * Math.sin(tt * 2 * Math.PI / 9.3) + 0.5 * Math.sin(tt * 2 * Math.PI / 5.7 + 1.3)) * D;
    var talkA = st.speech * 1.4 * Math.sin(tt * 2 * Math.PI / 2.7) * D;
    var nod = wvOn ? Math.sin(wv * Math.PI) * 1.1 * Math.sin(wv * Math.PI * 2) * D : 0;

    var wingA = -1.5 * D * wEnv + (-.5 * D) * Math.sin(tt * 2 * Math.PI / 6.1);
    var wingW = 2.6 * D * wEnv * (1 - .6 * st.speech) + .8 * D * (.5 + .5 * Math.sin(tt * 2 * Math.PI / 8.3));
    var wingP = wvOn ? wv * 2.5 * 2 * Math.PI * .95 : tt * 2 * Math.PI / 4.1;

    draw(blink, jaw, idle + talkA + nod, wingA, wingW, wingP);
    raf = requestAnimationFrame(frame);
  }

  /* run while the porch is visible; otherwise rest on the untouched picture and forget state,
     so the hello wave plays again next visit */
  function update() {
    var run = ready && onScreen && !document.hidden && !reduce.matches;
    cv.style.display = reduce.matches ? "none" : "";
    if (run && !raf) raf = requestAnimationFrame(frame);
    if (!run && raf) { cancelAnimationFrame(raf); raf = 0; st = null; draw(0, 0, 0, 0, 0, 0); }
  }
  new IntersectionObserver(function (es) {
    onScreen = es[es.length - 1].isIntersecting;
    if (onScreen && !reduce.matches) load();
    update();
  }).observe(porch);
  document.addEventListener("visibilitychange", update);
  if (reduce.addEventListener) reduce.addEventListener("change", function () { if (onScreen && !reduce.matches) load(); update(); });
  cv.addEventListener("webglcontextlost", function (e) { e.preventDefault(); ready = false; dead = true; cancelAnimationFrame(raf); raf = 0; cv.remove(); });
})();
