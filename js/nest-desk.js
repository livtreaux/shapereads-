(function(){
var g=function(i){return document.getElementById(i)},V=g("nestView"),KEY="shapereads.nestpin",seal=g("dSave").onclick,busy=false,forgot=false;
var still=function(){return matchMedia("(prefers-reduced-motion: reduce)").matches};
var pin=function(){return localStorage.getItem(KEY)};
function say(t){g("pinMsg").textContent=t}
function close(){["diary","pinBox","chestPanel"].forEach(function(i){g(i).hidden=true});g("sealed").textContent="";busy=false;forgot=false}
function lock(){close();V.classList.remove("open");g("chestTip").textContent="Chest locked"}
function unroll(el,from){el.hidden=false;if(!still())el.animate([{transform:"translate("+from+",35vh) scale(.1,.05)"},{transform:"none",offset:.55,clipPath:"inset(0 0 75% 0)"},{transform:"none",clipPath:"inset(0)"}],{duration:750,easing:"ease-out"})}
g("hPaper").onclick=function(){if(busy)return;close();unroll(g("diary"),"-35vw");g("dText").focus({preventScroll:true})};
function showChest(){close();V.classList.add("open");g("chestTip").textContent="Chest open";unroll(g("chestPanel"),"30vw")}
function chest(){
 if(busy)return;
 if(V.classList.contains("open"))return showChest();
 close();var fresh=!pin();
 g("pinTitle").textContent=fresh?"Set a PIN for your chest":"Enter your PIN";
 g("pinReset").hidden=fresh;say("");g("pin").value="";g("pinBox").hidden=false;g("pin").focus()}
g("hChest").onclick=g("hKey").onclick=chest;
function unlock(){var v=g("pin").value;
 if(!/^\d{4}$/.test(v))return say("Use exactly 4 digits.");
 if(!pin())localStorage.setItem(KEY,v);else if(v!==pin()){g("pin").value="";return say("That PIN didn’t match. Try again.")}
 showChest()}
g("pinGo").onclick=unlock;g("pin").onkeydown=function(e){if(e.key==="Enter")unlock()};
g("pinReset").onclick=function(){if(!forgot){forgot=true;return say("Press again to remove the PIN. Your entries stay.")}localStorage.removeItem(KEY);chest()};
g("pinChange").onclick=function(){localStorage.removeItem(KEY);lock();chest()};
g("lockIt").onclick=lock;g("dClose").onclick=g("pinClose").onclick=close;
V.addEventListener("keydown",function(e){if(e.key==="Escape"&&!busy)close()});
g("dSave").onclick=function(){
 if(busy)return;var s=g("sealed"),d=g("diary");
 if(!g("dText").value.trim()){g("dText").placeholder="Write a few words first.";g("dText").focus();return}
 seal.call(this);busy=true;s.textContent="Sealed to the Nest ✅";
 setTimeout(function(){if(!busy)return;s.textContent="";if(still())return close();
  d.animate([{clipPath:"inset(0)"},{clipPath:"inset(0 100% 0 0)"}],{duration:600,easing:"ease-in",fill:"forwards"}).onfinish=function(){
   this.cancel();d.hidden=true;
   var v=V.getBoundingClientRect(),c=g("hChest").getBoundingClientRect(),x=d.parentNode.offsetWidth*.25,y=v.height/2,tx=c.left-v.left+c.width/2,ty=c.top-v.top+c.height/2;
   var f=document.createElement("div");f.className="fly";V.appendChild(f);
   var at=function(a,b,r,k){return{left:a+"px",top:b+"px",transform:"rotate("+r+"deg) scale("+k+")"}};
   f.animate([at(x,y,0,1),at(x,y,0,1.15),at((x+tx)/2,Math.min(y,ty)-120,200,.9),at(tx,ty,380,.25)],{duration:1200,easing:"ease-in-out"}).onfinish=function(){f.remove();busy=false}}
 },1000)};
g("nestBack").onclick=function(){g("roomBack").click()};
[["nbBook","pbBook"],["nbPerch","askQ"],["nbChat","pbChat"]].forEach(function(p){g(p[0]).onclick=function(){
 if(!g("roomTitle").textContent)return g("roomBack").click();
 g(p[1]).click()}});
new MutationObserver(function(){if(V.hidden)lock()}).observe(V,{attributes:true,attributeFilter:["hidden"]});
lock();
})();
