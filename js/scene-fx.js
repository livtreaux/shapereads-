/* scene-fx.js: ambient effects for the home scene (fireflies, parallax, clouds, mist, birds, falling leaves).
   Needs $ from utils.js. Load AFTER the main inline script, at the end of <body>. */
(function(){
var RM=function(){return matchMedia("(prefers-reduced-motion: reduce)").matches};
(function(){
 var L=[[23.6,26],[27.7,20],[46,22],[73,21],[87,12.5],[95.6,23],[74,51],[96,57],[5,74],[64,81],[87,65]],box=$("lights");
 L.forEach(function(p,i){var e=document.createElement("i");e.className="lg";e.style.left=p[0]+"%";e.style.top=p[1]+"%";e.style.animationDelay="-"+(i*.9%4).toFixed(1)+"s";box.appendChild(e)});
 var sc=$("scene"),cam=$("cam"),tx=0,ty=0,cx=0,cy=0,raf=0;
 function loop(){cx+=(tx-cx)*.08;cy+=(ty-cy)*.08;cam.style.setProperty("--px",cx.toFixed(1)+"px");cam.style.setProperty("--py",cy.toFixed(1)+"px");raf=(Math.abs(tx-cx)>.1||Math.abs(ty-cy)>.1)?requestAnimationFrame(loop):0}
 sc.addEventListener("pointermove",function(e){if(RM()||e.pointerType==="touch")return;var r=sc.getBoundingClientRect();tx=-((e.clientX-r.left)/r.width-.5)*24;ty=-((e.clientY-r.top)/r.height-.5)*14;if(!raf)raf=requestAnimationFrame(loop)},{passive:true});
 sc.addEventListener("pointerleave",function(){tx=0;ty=0;if(!raf)raf=requestAnimationFrame(loop)});
 var cv=$("flies"),ctx=cv.getContext("2d"),W=0,H=0,M=[],run=false,fr=0;
 function size(){var r=sc.getBoundingClientRect(),d=Math.min(2,window.devicePixelRatio||1);W=r.width;H=r.height;cv.width=Math.max(1,Math.round(W*d));cv.height=Math.max(1,Math.round(H*d));ctx.setTransform(d,0,0,d,0,0)}
 function init(){M=[];var n=W<600?22:44;for(var i=0;i<n;i++)M.push({x:Math.random()*W,y:Math.random()*H,vx:(Math.random()-.5)*.25,vy:-.05-Math.random()*.2,r:1+Math.random()*1.8,p:Math.random()*6.28,g:Math.random()<.35})}
 function draw(t){ctx.clearRect(0,0,W,H);M.forEach(function(m){var a=.35+.45*Math.sin(t/900+m.p),c=m.g?"180,235,120":"255,214,120";ctx.fillStyle="rgba("+c+","+(a*.22)+")";ctx.beginPath();ctx.arc(m.x,m.y,m.r*4,0,6.283);ctx.fill();ctx.fillStyle="rgba("+c+","+a+")";ctx.beginPath();ctx.arc(m.x,m.y,m.r,0,6.283);ctx.fill()})}
 function step(t){M.forEach(function(m){m.x+=m.vx+Math.sin(t/1700+m.p)*.12;m.y+=m.vy;if(m.y<-10){m.y=H+10;m.x=Math.random()*W}if(m.x<-10)m.x=W+10;if(m.x>W+10)m.x=-10});draw(t);fr=requestAnimationFrame(step)}
 function start(){if(run||RM()||!sc.offsetParent)return;run=true;fr=requestAnimationFrame(step)}
 function stop(){run=false;cancelAnimationFrame(fr)}
 size();init();draw(0);
 if("ResizeObserver" in window)new ResizeObserver(function(){size();init();draw(0)}).observe(sc);
 if("IntersectionObserver" in window)new IntersectionObserver(function(es){es[0].isIntersecting?start():stop()},{threshold:.05}).observe(sc);
 document.addEventListener("visibilitychange",function(){document.hidden?stop():start()});
})();
(function(){
 var cam=$("cam"),base=cam.querySelector("img"),sc=$("scene"),anchor=base;
 function mk(mask,orig,dur,delay,a,r){var c=document.createElement("img");c.className="cl";c.alt="";c.setAttribute("aria-hidden","true");c.src=base.src;c.style.cssText="-webkit-mask-image:"+mask+";mask-image:"+mask+";transform-origin:"+orig+";animation-duration:"+dur+"s;animation-delay:-"+delay+"s;--a:"+a+"px;--r:"+r+"deg";return c}
 [mk("radial-gradient(ellipse 27% 24% at 17% 9%,#000 38%,transparent 100%)","17% 0%",6.4,1.2,3,.35),mk("radial-gradient(ellipse 26% 20% at 50% 6%,#000 38%,transparent 100%)","50% 0%",7.8,3.5,2.5,.3),mk("radial-gradient(ellipse 22% 26% at 86% 12%,#000 38%,transparent 100%)","86% 0%",9,5.2,3,.4)].forEach(function(c){anchor.after(c);anchor=c});
 ["a","b","c","d"].forEach(function(k){var m=document.createElement("div");m.className="mist "+k;m.setAttribute("aria-hidden","true");anchor.after(m);anchor=m});
 var BS='<svg viewBox="0 0 40 20" width="34" height="17" aria-hidden="true"><g class="bw"><path d="M20 10C14 2 6 2 1 5c6 0 11 2 19 5z" fill="#6b4a2e" stroke="#3f2a18" stroke-width="1" stroke-linejoin="round"/><path d="M20 10c6-8 14-8 19-5-6 0-11 2-19 5z" fill="#6b4a2e" stroke="#3f2a18" stroke-width="1" stroke-linejoin="round"/></g><ellipse cx="20" cy="11" rx="5.5" ry="3" fill="#7b5a3a" stroke="#3f2a18" stroke-width="1"/><path d="M25 10l5-1-4 3z" fill="#c9a24a"/></svg>';
 var LF=["#6f9a52","#b58a2a","#2d6a4f","#8fae5a"];
 function bird(off){
  if(!window.Element||!Element.prototype.animate)return;
  var b=document.createElement("div"),dir=Math.random()<.5?1:-1,h=10+Math.random()*16,top=12+Math.random()*16+(off||0),d=9000+Math.random()*3000;
  b.className="bird";b.style.top=top+"%";b.style.left="0";b.innerHTML=BS;if(dir<0)b.firstChild.style.transform="scaleX(-1)";cam.appendChild(b);
  var a=dir>0?-8:108,z=dir>0?108:-8;
  b.animate([{transform:"translate3d("+a+"vw,0,0)"},{transform:"translate3d("+(a+z)/2+"vw,-"+h+"px,0)"},{transform:"translate3d("+z+"vw,0,0)"}],{duration:d,easing:"linear"}).onfinish=function(){b.remove()};
 }
 function leaf(){
  if(!window.Element||!Element.prototype.animate)return;
  var l=document.createElement("div"),H=sc.clientHeight||400,dx=(Math.random()<.5?-1:1)*(4+Math.random()*7),d=9000+Math.random()*4000;
  l.className="leafy";l.style.left=(8+Math.random()*84)+"%";l.style.top=(6+Math.random()*10)+"%";
  l.innerHTML='<svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true"><path d="M1 11C1 5 5 1 11 1c0 6-4 10-10 10z" fill="'+LF[Math.floor(Math.random()*LF.length)]+'"/></svg>';cam.appendChild(l);
  l.animate([{transform:"translate3d(0,0,0) rotate(0deg)",opacity:0},{opacity:1,offset:.1},{transform:"translate3d("+dx*.4+"vw,"+H*.22+"px,0) rotate(160deg)",offset:.5},{transform:"translate3d("+dx+"vw,"+H*.5+"px,0) rotate(340deg)",opacity:0}],{duration:d,easing:"ease-in-out"}).onfinish=function(){l.remove()};
 }
 var vis=false,tb=Date.now()+5000,tl=Date.now()+2000;
 setInterval(function(){
  if(!vis||document.hidden||RM())return;var n=Date.now();
  if(n>tb){tb=n+11000+Math.random()*4000;bird(0);if(Math.random()<.3)setTimeout(function(){bird(4)},500)}
  if(n>tl){tl=n+5000+Math.random()*4000;leaf()}
 },1000);
 if("IntersectionObserver" in window)new IntersectionObserver(function(es){vis=es[0].isIntersecting},{threshold:.05}).observe(sc);
})();
})();
