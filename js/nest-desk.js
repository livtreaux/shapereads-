(function(){
var g=function(i){return document.getElementById(i)},V=g("nestView"),KEY="shapereads.nestpin",seal=g("dSave").onclick,busy=false,forgot=false,run=0,roll=null,wipe=null;
["assets/nest-desk-closed.jpg?v=1","assets/nest-desk.jpg?v=1"].forEach(function(s){new Image().src=s});
var SEAL='<svg viewBox="0 0 72 72" aria-hidden="true" stroke="#45121a" stroke-width="1.5" stroke-linejoin="round"><path fill="#8c1f30" d="M32 34L18 66l9-4 5 8 9-34zM40 34l15 30-10-3-4 9-9-34z"/><path fill="#9e2638" d="M17 24q19 5 38 0v13q-19 6-38 0z"/><path fill="none" stroke="#e08a8f" d="M20 28q16 4 32 0"/><path fill="#7a1826" d="M36 17c7-1 8 4 12 6s2 8 3 11-4 5-6 9-8 2-12 3-6-4-10-6-1-8-2-12 5-4 7-8 5-2 8-3z"/><circle cx="36" cy="31" r="8" fill="none" stroke="#c4636b"/><path fill="none" stroke="#e3a0a0" d="M36 36v-11m0 4l-4-3m4 7l4-4"/></svg>';
function tidy(){run++;V.classList.remove("catching");if(roll)roll.remove();if(wipe)wipe.cancel();roll=wipe=null}
function tip(t){g("chestTip").textContent=t;g("hChest").setAttribute("aria-label",t)}
var still=function(){return matchMedia("(prefers-reduced-motion: reduce)").matches};
var pin=function(){return localStorage.getItem(KEY)};
function say(t){g("pinMsg").textContent=t}
function close(){tidy();["diary","pinBox","chestPanel"].forEach(function(i){g(i).hidden=true});g("sealed").textContent="";busy=false;forgot=false}
function lock(){close();V.classList.remove("open");tip("Chest locked")}
function unroll(el,from){el.hidden=false;if(!still())el.animate([{transform:"translate("+from+",35vh) scale(.1,.05)"},{transform:"none",offset:.55,clipPath:"inset(0 0 75% 0)"},{transform:"none",clipPath:"inset(0)"}],{duration:750,easing:"ease-out"})}
g("hPaper").onclick=function(){if(busy)return;close();unroll(g("diary"),"-35vw");g("dText").focus({preventScroll:true})};
function showChest(){close();V.classList.add("open");tip("Chest open");unroll(g("chestPanel"),"30vw")}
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
 var id=run;
 setTimeout(function(){if(id!==run)return;s.textContent="";if(still())return close();rollUp(d,id)},1000)};
function rollUp(d,id){
 var v=V.getBoundingClientRect(),p=d.getBoundingClientRect(),x=p.left-v.left,y=p.top-v.top,w=p.width,h=p.height;
 var el=roll=document.createElement("div");el.className="roll";el.innerHTML=SEAL;V.appendChild(el);
 var o={duration:1100,easing:"cubic-bezier(.45,.05,.4,1)",fill:"forwards"},at=function(cx,rw){return{left:cx-rw/2+"px",top:y+"px",width:rw+"px",height:h+"px"}};
 wipe=d.animate([{clipPath:"inset(-30px 0% -30px -30px)"},{clipPath:"inset(-30px 100% -30px -30px)"}],o);
 el.animate([at(x+w,14),at(x,38)],o).onfinish=function(){
  if(id!==run)return;d.hidden=true;wipe.cancel();wipe=null;
  el.querySelector("svg").animate([{opacity:0,transform:"scale(1.6)"},{opacity:1,transform:"scale(1)"}],{duration:350,easing:"ease-out",fill:"forwards"}).onfinish=function(){setTimeout(function(){fly(el,id)},250)}}}
function fly(el,id){
 if(id!==run)return;
 V.classList.add("catching");
 var a=el.getBoundingClientRect(),d=V.querySelector(".desk").getBoundingClientRect();
 var dx=d.left+d.width*.78-(a.left+a.width/2),dy=d.top+d.height*.653-(a.top+a.height/2),lift=Math.min(0,dy)-90,sx=d.width*.028/a.width,sy=d.width*.12/a.height,k=[];
 var pose=function(x,y,r,i,j){return"translate("+x+"px,"+y+"px) rotate("+r+"deg) scale("+i+","+j+")"};
 for(var i=0;i<=24;i++){var t=i/24,u=1-t,e=t*t;
  k.push({transform:pose(dx*t*(t+u*.7),2*u*t*lift+e*dy,102*t,1+(sx-1)*e,1+(sy-1)*e)})}
 el.animate(k,{duration:1100,easing:"ease-in-out",fill:"forwards"}).onfinish=function(){if(id!==run)return;
  el.animate([k[24],{transform:pose(dx,dy+d.height*.012,102,sx,sy)}],{duration:200,easing:"ease-out",fill:"forwards"}).onfinish=function(){if(id!==run)return;
   el.animate([{opacity:1},{opacity:0}],{delay:500,duration:250,fill:"forwards"}).onfinish=function(){if(id!==run)return;tidy();busy=false}}}}
g("nestBack").onclick=function(){g("roomBack").click()};
[["nbBook","pbBook"],["nbPerch","askQ"],["nbChat","pbChat"]].forEach(function(p){g(p[0]).onclick=function(){
 if(!g("roomTitle").textContent)return g("roomBack").click();
 g(p[1]).click()}});
new MutationObserver(function(){if(V.hidden)lock()}).observe(V,{attributes:true,attributeFilter:["hidden"]});
lock();
})();
