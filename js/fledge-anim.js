/* Fledge animation: warps the ONE existing owl illustration in a WebGL shader.
   No cut-out pieces, no overlays: every pixel you see is still the original artwork,
   just bent (head tilt, jaw, wing) or lidded (blink) inside a single draw call.
   Reads the same hooks the page already uses:
     #owl classes: talk, wide, wave, hop, ruffle, think, happy
     #owl --open (0..1, from lipLoop), --hr / --hx / --hy (pointer follow)
   If WebGL is missing, the plain <img class="obase osolo"> stays as the fallback. */
(function () {
  var owl = document.getElementById("owl");
  var img = owl && owl.querySelector(".obase");
  if (!owl || !img || typeof OWLSRC === "undefined") return;

  var cv = document.createElement("canvas");
  cv.className = "oglv";
  cv.width = cv.height = 560;
  cv.setAttribute("aria-hidden", "true");
  var gl = cv.getContext("webgl", { alpha: false, antialias: false, premultipliedAlpha: false });
  if (!gl) return;

  var VS = "attribute vec2 a;varying vec2 v;void main(){v=vec2(a.x*.5+.5,.5-a.y*.5);gl_Position=vec4(a,0.,1.);}";

  /* All coordinates below are in the 560x560 pixel space of the owl image (y points down). */
  var FS = [
    "precision highp float;",
    "varying vec2 v;uniform sampler2D T;",
    "uniform float uBlink,uOpen,uHeadA,uHeadX,uHeadY,uWingA,uWingW,uWingP,uWingL,uBreath,uHopY,uHappy;",
    "vec2 rot(vec2 d,float a){float c=cos(a),s=sin(a);return vec2(c*d.x-s*d.y,s*d.x+c*d.y);}",
    "float eyeMask(vec2 q,vec2 c,vec2 r){return 1.-smoothstep(.92,1.04,length((q-c)/r));}",
    "void main(){",
    " vec2 p=v*560.;",
    " /* whole-picture scale (matches the old 1.03 crop) + slow breath + hop */",
    " p=vec2(280.,448.)+(p-vec2(280.,448.))/(1.03+uBreath);p.y+=uHopY;",
    " /* WING: bends around the shoulder, tip trails the root so it ripples */",
    " vec2 wp=vec2(398.,410.);vec2 wd=p-wp;float wr=length(wd);",
    " vec2 we=(p-vec2(462.,368.))/vec2(74.,108.);",
    " float ww=(1.-smoothstep(.5,1.,length(we)))*smoothstep(25.,120.,wr);",
    " float wa=uWingA+uWingW*sin(uWingP-wr*uWingL);",
    " vec2 q=wp+rot(wd,-wa*ww);",
    " /* HEAD: tilts about the neck; weight fades into the chest so nothing slides */",
    " vec2 hp=vec2(268.,352.);",
    " vec2 he=(q-vec2(266.,205.))/vec2(196.,226.);",
    " float wh=(1.-smoothstep(.8,1.04,length(he)))*(1.-smoothstep(305.,405.,q.y));",
    " vec2 h=hp+rot(q-hp-vec2(uHeadX,uHeadY)*wh,-uHeadA*wh);",
    " /* JAW: lower mandible and mouth interior drop with --open (inside head space) */",
    " vec2 je=(h-vec2(299.,318.))/vec2(25.,22.);",
    " float wj=(1.-smoothstep(.45,1.,length(je)))*smoothstep(298.,326.,h.y);",
    " vec2 s=h-vec2(0.,uOpen*8.*wj);",
    " vec4 col=texture2D(T,s/560.);",
    " /* BLINK: lid slides down over the real eye, lid colour sampled from the lens skin */",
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
    " vec3 sk1=vec3(.975,.93,.82),sk2=vec3(.975,.93,.82);",
    " vec3 lid1=sk1*mix(.9,1.,smoothstep(-1.,.4,u1.y));",
    " vec3 lid2=sk2*mix(.9,1.,smoothstep(-1.,.4,u2.y));",
    " col.rgb=mix(col.rgb,lid1,in1);col.rgb=mix(col.rgb,lid2,in2);",
    " vec3 lash=vec3(.30,.20,.10);",
    " col.rgb=mix(col.rgb,lash,max(ln1,ln2)*.9);",
    " gl_FragColor=vec4(col.rgb,1.);",
    "}"
  ].join("\n");

  function sh(type, src) {
    var o = gl.createShader(type);
    gl.shaderSource(o, src); gl.compileShader(o);
    if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) { throw new Error(gl.getShaderInfoLog(o)); }
    return o;
  }
  var prog, U = {};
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
  ["uBlink", "uOpen", "uHeadA", "uHeadX", "uHeadY", "uWingA", "uWingW", "uWingP", "uWingL", "uBreath", "uHopY", "uHappy"]
    .forEach(function (n) { U[n] = gl.getUniformLocation(prog, n); });

  var tex = gl.createTexture(), ready = false;
  var src = new Image();
  src.onload = function () {
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, src);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    ready = true;
    owl.appendChild(cv);
    owl.classList.add("glv");          /* CSS hides the fallback <img> once this is set */
    start();
  };
  src.src = OWLSRC;

  /* ---------- motion ---------- */
  var D = Math.PI / 180;
  var RM = function () { return matchMedia("(prefers-reduced-motion: reduce)").matches; };
  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
  function ss(a, b, x) { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }
  function lerp(a, b, k) { return a + (b - a) * k; }
  function cssNum(n) { var s = owl.style.getPropertyValue(n); return s ? parseFloat(s) || 0 : 0; }

  var st = {
    t0: 0, last: 0, speech: 0, thinkK: 0, open: 0, happy: 0,
    blinkAt: 0, blinkStart: -9, blinkDouble: false, blinkDur: 0.26,
    waveStart: -9, hopStart: -9, ruffleStart: -9, had: {}
  };
  function nextBlink(now) {
    /* irregular: mostly 2.4-6.5s, rare quick double blink */
    var gap = 2.4 + Math.random() * 4.1;
    if (Math.random() < .12) gap = 7 + Math.random() * 3;
    st.blinkAt = now + gap;
  }
  function edge(cls, now, key) {
    var on = owl.classList.contains(cls);
    if (on && !st.had[cls]) st[key] = now;
    st.had[cls] = on;
    return on;
  }

  function frame(ms) {
    var now = ms / 1000;
    if (!st.t0) { st.t0 = now; nextBlink(now); }
    var dt = Math.min(.05, now - (st.last || now)); st.last = now;
    var rm = RM();
    var t = now - st.t0;

    var talking = owl.classList.contains("talk");
    var wide = owl.classList.contains("wide");
    var thinking = owl.classList.contains("think");
    var happyOn = owl.classList.contains("happy");
    edge("wave", now, "waveStart"); edge("hop", now, "hopStart"); edge("ruffle", now, "ruffleStart");

    /* easing toward targets so classes never snap the pose */
    st.speech = lerp(st.speech, talking ? 1 : 0, 1 - Math.exp(-dt * 4));
    st.thinkK = lerp(st.thinkK, thinking ? 1 : 0, 1 - Math.exp(-dt * 5));
    st.happy = lerp(st.happy, happyOn ? 1 : 0, 1 - Math.exp(-dt * (happyOn ? 14 : 6)));
    var openT = clamp(cssNum("--open"), 0, 1);
    st.open = lerp(st.open, openT, 1 - Math.exp(-dt * 30));   /* keeps jaw smooth even if --open steps */

    /* ---- blink: irregular gaps, quick close / slower open, rare double blink ---- */
    if (now >= st.blinkAt) {
      st.blinkStart = now;
      st.blinkDur = .24 + Math.random() * .06;
      if (Math.random() < .14) st.blinkAt = now + st.blinkDur + .09;        /* double blink */
      else nextBlink(now);
    }
    var blink = 0, bu = now - st.blinkStart;
    if (bu >= 0 && bu < st.blinkDur) {
      var cl = st.blinkDur * .38;
      blink = bu < cl ? ss(0, 1, bu / cl) : 1 - ss(0, 1, (bu - cl) / (st.blinkDur - cl));
    }

    /* ---- head: idle sway + talking bob + think tilt + pointer follow + pet shake ---- */
    var calm = rm ? 0 : 1;
    var idleA = calm * (0.9 * Math.sin(t * 2 * Math.PI / 9.3) + 0.5 * Math.sin(t * 2 * Math.PI / 5.7 + 1.3)) * D;
    var talkPh = t * 2 * Math.PI / 2.7;
    var talkA = calm * st.speech * (1.7 * Math.sin(talkPh) + 0.6 * Math.sin(talkPh * 1.9 + .8)) * D;
    var talkX = calm * st.speech * 2.2 * Math.sin(talkPh - Math.PI / 2);          /* arc, lags the tilt */
    var talkY = calm * st.speech * (-.8 * Math.sin(talkPh * 2) ) + st.open * 1.1 * (talking ? 1 : 0); /* small dip with the beak */
    var thinkA = -4.2 * D * st.thinkK * calm;
    var followA = clamp(cssNum("--hr"), -4, 4) * .5 * D * calm;
    var followX = clamp(cssNum("--hx"), -4, 4) * .5 * calm;
    var followY = clamp(cssNum("--hy"), -3, 3) * .6 * calm;
    var ru = (now - st.ruffleStart) / .95, ruE = ru >= 0 && ru < 1 ? Math.sin(ru * Math.PI) : 0;
    var ruA = calm * ruE * 2.6 * Math.sin(ru * 2 * Math.PI * 2.2) * D;
    var wv = (now - st.waveStart) / 2.5, wvOn = wv >= 0 && wv < 1;
    var nodA = wvOn ? calm * Math.sin(wv * Math.PI) * 1.1 * Math.sin(wv * Math.PI * 2) * D : 0;
    var headA = idleA + talkA + thinkA + followA + ruA + nodA;
    var headX = talkX + followX;
    var headY = talkY + followY + st.thinkK * 2.2 * calm;

    /* ---- wing: gentle hello wave, plus a barely-there idle sway ----
       Idle is untouched. While talking the raised wing gets quieter with almost no tip ripple;
       while petted (happy) it settles nearly still. Both ease in/out via st.speech / st.happy,
       so there is no snap when the state changes. */
    var wEnv = wvOn ? ss(0, .16, wv) * (1 - ss(.78, 1, wv)) : 0;
    var quiet = Math.max(st.speech, st.happy);                        /* 0 idle .. 1 talking/petted */
    var waveMul = (1 - .72 * st.speech) * (1 - .88 * st.happy);        /* scales the wave swing */
    var raiseMul = 1 - .45 * st.happy;                                 /* petted: wing eases down a touch */
    var ruffleMul = 1 - .85 * st.happy;
    var wingLag = lerp(.006, .0012, quiet);                            /* less phase lag = less tip bend */
    var wingBase = calm * (-3.2 * D * wEnv * raiseMul + (-.5 * D) * Math.sin(t * 2 * Math.PI / 6.1));
    var wingAmp = calm * (5.5 * D * wEnv * waveMul + .8 * D * (.5 + .5 * Math.sin(t * 2 * Math.PI / 8.3)) + ruE * 3 * D * ruffleMul);
    var wingPh = wvOn ? wv * 2.5 * 2 * Math.PI * .95 : t * 2 * Math.PI / 4.1;   /* ~1 swing/s, unhurried */
    if (!wvOn && ruE) wingPh = ru * 2 * Math.PI * 1.6;

    /* ---- body: breath + hop ---- */
    var breath = calm * .0035 * (.5 + .5 * Math.sin(t * 2 * Math.PI / 5.4));
    var hu = (now - st.hopStart) / .7, hopY = calm * (hu >= 0 && hu < 1 ? -3.2 * Math.sin(hu * Math.PI) : 0);

    if (ready) {
      gl.viewport(0, 0, cv.width, cv.height);
      gl.uniform1f(U.uBlink, blink);
      gl.uniform1f(U.uOpen, st.open);
      gl.uniform1f(U.uHeadA, headA);
      gl.uniform1f(U.uHeadX, headX);
      gl.uniform1f(U.uHeadY, headY);
      gl.uniform1f(U.uWingA, wingBase);
      gl.uniform1f(U.uWingW, wingAmp);
      gl.uniform1f(U.uWingP, wingPh);
      gl.uniform1f(U.uWingL, wingLag);
      gl.uniform1f(U.uBreath, breath);
      gl.uniform1f(U.uHopY, -hopY);
      gl.uniform1f(U.uHappy, st.happy);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    raf = running ? requestAnimationFrame(frame) : 0;
  }

  /* run only while Fledge is on screen and the tab is visible */
  var raf = 0, running = false, onScreen = true;
  function start() { if (!running && onScreen && !document.hidden && ready) { running = true; st.last = 0; raf = requestAnimationFrame(frame); } }
  function stop() { running = false; if (raf) cancelAnimationFrame(raf); raf = 0; }
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (es) { onScreen = es[0].isIntersecting; onScreen ? start() : stop(); }).observe(owl);
  }
  document.addEventListener("visibilitychange", function () { document.hidden ? stop() : start(); });
  window.__fledgeAnim = { st: st, frame: frame, cv: cv };   /* handy for debugging in the console */
})();
