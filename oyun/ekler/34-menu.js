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
function bagMenu(id){var i=B(id);if(!i||document.querySelector(".bgmn"))return;var own=data.owned.indexOf(id)>=0,on=data.eq[i.s]===id,o=sheet("","",""),g=el("div","bgmg");o.classList.add("bgmn");o.bx.innerHTML="";o.bx.appendChild(bagTip(i));
function ad(e,t,c,f){var b=el("button",c);b.type="button";b.appendChild(el("i",null,e));b.appendChild(el("span",null,t));b.onclick=function(){f(b)};g.appendChild(b);return b}
if(own){ad(on?"↩":"✅",on?"Çıkar":"Tak","p",function(){o.cl();act("bsel",id)});
if(i.s==="pet")ad("🐾","Yoldaşlar","",function(){o.cl();openPanel("pet")});
else ad("⚒️","Demirci","",function(){o.cl();gmSel=null;act("tosm",id)});
if(on&&DYS.indexOf(i.s)>=0)ad("🎨","Boya","",function(){o.cl();dySl=i.s;bagOpen="dye";drawView()});
if(ONS.u&&onD().ok&&!on&&onCan(i))ad("⛺","Tezgâha koy","",function(){o.cl();if(ON.area)onPutS(onSnap(id));else{toast("Önce pazarda tezgâhını kur");openPanel("opz")}});
if(satOk(i)){var s=ad("🪙","Sat · "+satF(i),"",function(b){if(b._a){o.cl();satGo(i);return}b._a=1;b.classList.add("sor");b.lastChild.textContent="Onayla · "+satF(i);setTimeout(function(){b._a=0;b.classList.remove("sor");b.lastChild.textContent="Sat · "+satF(i)},3500)})}}
ad("✕","Kapat","",function(){o.cl()});o.bx.appendChild(g)}

/* Seçilen baloncuk büyüyüp dağılır */
function bubPop(b){if(lessMo())return;var r=b.getBoundingClientRect(),f=el("div","bubp");f.appendChild(el("i",null,b.firstChild.textContent));f.style.left=r.left+r.width/2+"px";f.style.top=r.top+r.height/2+"px";f.style.width=f.style.height=r.width+"px";document.body.appendChild(f);setTimeout(function(){f.remove()},420)}
$("bub").addEventListener("click",function(e){var b=e.target.closest("button");if(b&&(b.dataset.v&&SEC[b.dataset.v]&&SEC[b.dataset.v].length>1||b.dataset.t==="hrk"))bubPop(b)},true);
LES.i.s.push({v:5,on:"tab:i",at:vq(".bgi"),h:"Basılı tut",p:["Bir eşyaya basılı tutunca menüsü açılır: tak, demirciye götür, dükkâna sat ya da tezgâhına koy."]});
