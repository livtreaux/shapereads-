/* ambient.js: crossfading background music (Welcome page <-> Forest Library) with a mute toggle. */
(function(){
"use strict";

var DIR="";                      /* "" = mp3s are next to index.html. If they are in an audio folder, use "audio/" */
var FILES={welcome:"welcome- ambient.mp3",forest:"forest- ambient.mp3"};
var VOLUME=.3;
var CROSS_MS=1800;
var OUT_MS=1000;
var PLAY_ON=["forest"];
var KEY="shapereads.ambientMute";

var noop=function(){};
var AC=window.AudioContext||window.webkitAudioContext,ctx=null;
try{ctx=AC?new AC():null}catch(e){ctx=null}
var T={},timer=0,blocked=false,muted=!!store.get(KEY,false);

function make(name,preload){
 var el=new Audio(),t={name:name,el:el,g:null,v:0,from:0,to:0,t0:0,dur:0,target:0};
 el.loop=true;el.preload=preload;el.src=encodeURI(DIR+FILES[name]);
 if(ctx){try{var s=ctx.createMediaElementSource(el),g=ctx.createGain();g.gain.value=0;s.connect(g);g.connect(ctx.destination);t.g=g}catch(e){t.g=null}}
 if(!t.g)el.volume=0;
 el.addEventListener("error",function(){console.warn("ambient: could not load "+el.src)});
 T[name]=t;return t;
}
make("welcome","auto");make("forest","metadata");
if(!T.welcome.g&&!T.forest.g)ctx=null;
T.welcome.el.addEventListener("canplaythrough",function(){T.forest.el.preload="auto"},{once:true});

function gated(){return blocked||(ctx&&ctx.state!=="running")}
function wake(){if(ctx&&ctx.state!=="running"){var p=ctx.resume();if(p&&p.catch)p.catch(noop)}}
function apply(t,v){t.v=v;if(t.g)t.g.gain.value=v;else t.el.volume=Math.max(0,Math.min(1,v))}

function fadeTo(t,to,ms){t.from=t.v;t.to=to;t.t0=performance.now();t.dur=Math.max(1,ms);if(!timer)timer=setInterval(tick,50)}
function tick(){
 var now=performance.now(),busy=false;
 Object.keys(T).forEach(function(n){
  var t=T[n];if(!t.dur)return;
  if(t.to>0&&gated()){t.t0=now;busy=true;return}
  var k=Math.min(1,(now-t.t0)/t.dur);
  if(k<1){apply(t,t.to>t.from?t.from+(t.to-t.from)*Math.sin(k*Math.PI/2):t.to+(t.from-t.to)*Math.cos(k*Math.PI/2));busy=true;return}
  apply(t,t.to);t.dur=0;if(t.to===0)t.el.pause();
 });
 if(!busy){clearInterval(timer);timer=0}
}

function play(t){
 if(!t.el.paused)return;
 var p=t.el.play();
 if(p&&p.catch)p.catch(function(){blocked=true});
}

function videoPlaying(){var v=$("vid");return !!v&&!v.paused&&!v.ended}
function wanted(){
 if(muted||document.hidden)return null;
 if(!$("app").classList.contains("in"))return videoPlaying()?null:"welcome";
 return PLAY_ON.some(function(id){var e=$(id);return e&&!e.hidden})?"forest":null;
}
function sync(ms){
 var w=wanted();
 Object.keys(T).forEach(function(n){
  var t=T[n];
  if(n===w){if(t.target!==VOLUME){t.target=VOLUME;fadeTo(t,VOLUME,ms||CROSS_MS)}play(t)}
  else if(t.target!==0){t.target=0;fadeTo(t,0,ms||(w?CROSS_MS:OUT_MS))}
 });
}

function unlock(){wake();if(blocked){blocked=false;sync()}}
["pointerup","touchend","click","keydown"].forEach(function(ev){document.addEventListener(ev,unlock,{capture:true,passive:true})});

document.addEventListener("visibilitychange",function(){
 if(document.hidden){Object.keys(T).forEach(function(n){var t=T[n];t.dur=0;t.target=0;apply(t,0);t.el.pause()})}
 else{wake();sync()}
});

if("MutationObserver" in window){
 var mo=new MutationObserver(function(){sync()});
 mo.observe($("app"),{attributes:true,attributeFilter:["class"]});
 PLAY_ON.forEach(function(id){var e=$(id);if(e)mo.observe(e,{attributes:true,attributeFilter:["hidden"]})});
}

var vid=$("vid");
if(vid)["play","pause","ended"].forEach(function(ev){vid.addEventListener(ev,function(){sync(ev==="play"?500:CROSS_MS)})});

var btns=[].slice.call(document.querySelectorAll(".ambbtn"));
function paint(){btns.forEach(function(b){b.setAttribute("aria-pressed",String(!muted));b.title=muted?"Turn ambient sound on":"Turn ambient sound off"})}
btns.forEach(function(b){b.addEventListener("click",function(){muted=!muted;store.set(KEY,muted);paint();unlock();sync(400)})});
paint();

sync();
})();
