/* ---- 34. Ayar ekranları, çantada basılı tutunca açılan işlem menüsü ve baloncuk animasyonu ---- */
/* Performans ayarları kalktı: güç tasarrufu ve ekran kartıyla çizim hep açık */
delete data.eco;delete data.gl;delete data.pm;
EK.view.bld=function(v){v.appendChild(phead("🔔","Bildirim","","",""));remSec(v)};
EK.view.dil=function(v){v.appendChild(phead("🌐","Dil","","",""))};
/* native/native.js yüklenince hesap satırını koyar */
EK.view.hes=function(v){v.appendChild(phead("👤","Hesap","","",""))};

/* Dükkân çantadaki eşyayı değerinin %40'ına alır. Yoldaş, başarım ve efsane eşyaları satılmaz */
function satF(i){return Math.max(5,Math.round(mkVal(i)*.4))}
function satOk(i){return i.s!=="pet"&&!i.ach&&!i.leg&&!i.sz}
function satGo(i){if(data.owned.indexOf(i.id)<0)return;var g=satF(i),n=bagName(i),on=data.eq[i.s]===i.id,t;
data.owned=data.owned.filter(function(x){return x!==i.id});if(on)data.eq[i.s]="";if(data.up)delete data.up[i.id];if(data.afx)delete data.afx[i.id];snDrop(i.id);t=gemBack(i.id);bagUn=null;
data.gold+=g;inc("gold",g);inc("sat");addLog("Dükkân: "+n+" satıldı (+"+g+" altın)");save();sfx("coin");var y=bagScr();draw();bagScr(y);toast("🪙 "+n+" satıldı: +"+g+" altın"+(t?" · taşları çantanda":""))}
function bagMenu(id){var i=B(id);if(!i||document.querySelector(".bgmn"))return;var own=data.owned.indexOf(id)>=0,on=data.eq[i.s]===id,o=sheet("","",""),g=el("div","bgmg");o.classList.add("bgmn");o.bx.innerHTML="";o.bx.style.setProperty("--rc",RAR[i.r][1]);var X=el("button","bgmx","✕"),G=el("div","bgst"+(i.r>1?" ry":"")),T=bagTip(i),pw=T.querySelector(".bgv"),u=i.s==="pet"?0:upLv(id);X.type="button";X.setAttribute("aria-label","Kapat");X.onclick=o.cl;G.appendChild(preview(i));if(u)G.appendChild(el("em",null,"+"+u));if(pw)pw.classList.add("pw");bagBar(T);
if(i.s!=="pet"){var gr=T.querySelector(".bgm");if(gr)socks(id).forEach(function(x){if(!x)gr.insertBefore(el("i","bgso"),gr.lastChild)})}
var sc=el("div","bgsc");sc.appendChild(G);sc.appendChild(T);o.bx.appendChild(sc);o.bx.appendChild(X);
function ad(e,t,c,f){var b=el("button",c);b.type="button";b.appendChild(el("i",null,e));b.appendChild(el("span",null,t));b.onclick=function(){f(b)};g.appendChild(b);return b}
if(own){ad(on?"↩":"✅",on?"Çıkar":"Tak","p",function(){o.cl();act("bsel",id)});
if(i.s==="pet")ad("🐾","Yoldaşlar","",function(){o.cl();openPanel("pet")});
else ad("⚒️","Demirci","",function(){o.cl();gmSel=null;act("tosm",id)});
if(on&&DYS.indexOf(i.s)>=0)ad("🎨","Boya","",function(){o.cl();dySl=i.s;bagOpen="dye";drawView()});
if(ONS.u&&onD().ok&&!on&&onCan(i))ad("⛺","Tezgâha koy","",function(){o.cl();if(ON.area)onPutS(onSnap(id));else{toast("Önce pazarda tezgâhını kur");openPanel("opz")}});
if(satOk(i)){var s=ad("🪙","Sat · "+satF(i),"",function(b){if(b._a){o.cl();satGo(i);return}b._a=1;b.classList.add("sor");b.lastChild.textContent="Onayla · "+satF(i);setTimeout(function(){b._a=0;b.classList.remove("sor");b.lastChild.textContent="Sat · "+satF(i)},3500)})}}
o.bx.appendChild(g)}
/* Özellik satırlarına çubuk: açık renk eşyanın değeri, çizgi takılı olanın değeri */
function bagBar(d){var R=[].map.call(d.querySelectorAll(".bgt>div"),function(r){var b=r.querySelector("b"),n=(b.textContent.match(/\d+/g)||[0]).map(Number),c=/→/.test(b.textContent);return{r:r,p:/%/.test(b.textContent),a:c?n[1]:n[0],o:c?n[0]:n[0]}}),M={};R.forEach(function(x){M[x.p]=Math.max(M[x.p]||1,x.a,x.o)});R.forEach(function(x){var t=el("i","bgbr"+(x.a<x.o?" dn":""));t.style.setProperty("--w",Math.round(x.a/M[x.p]*100)+"%");t.style.setProperty("--o",Math.round(x.o/M[x.p]*100)+"%");x.r.appendChild(t);var b=x.r.querySelector("b").firstChild;if(b&&/→/.test(b.nodeValue))b.nodeValue=b.nodeValue.split("→")[1].replace(/^ /,"")})}

/* Seçilen baloncuk büyüyüp dağılır */
function bubPop(b){if(lessMo())return;var r=b.getBoundingClientRect(),f=el("div","bubp");f.appendChild(el("i",null,b.firstChild.textContent));f.style.left=r.left+r.width/2+"px";f.style.top=r.top+r.height/2+"px";f.style.width=f.style.height=r.width+"px";document.body.appendChild(f);setTimeout(function(){f.remove()},420)}
$("bub").addEventListener("click",function(e){var b=e.target.closest("button");if(b&&(b.dataset.v&&SEC[b.dataset.v]&&SEC[b.dataset.v].length>1||b.dataset.t==="hrk"))bubPop(b)},true);
LES.i.s.push({v:5,on:"tab:i",at:vq(".bgi"),h:"Basılı tut",p:["Bir eşyaya basılı tutunca menüsü açılır: tak, demirciye götür, dükkâna sat ya da tezgâhına koy."]});
