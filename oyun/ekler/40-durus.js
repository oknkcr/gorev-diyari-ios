/* ---- 40. Savaş duruşu ve yetenek kombosu.
   Duruş: saldırı, denge, savunma. Seçim bir sonraki turun başında geçerli olur (drRoll), böylece aynı turda vururken saldırıya,
   darbe alırken savunmaya geçilemez. Her savaş dengede başlar, bu yüzden ekrandaki kazanma şansı (simFight) değişmez.
   Kombo: iki farklı yetenek en çok KMW tur arayla kullanılınca sıralarına göre ek bir vuruş gelir. Üst üste kombo zincir olur, her halka %40 güç katar.
   Yetenek türleri: V tek hedefe vuruş, A alan, D destek. data.kmb = {denenen kombo: 1} ---- */
var DUR={sal:{n:"Saldırı",e:"⚔️",c:"#ff6a4a",v:1.25,a:1.25,p:210,d:"%25 fazla vurursun, %25 fazla hasar alırsın"},den:{n:"Denge",e:"⚖️",c:"#ffd54a",v:1,a:1,p:260,d:"Vuruşun ve aldığın hasar değişmez"},sav:{n:"Savunma",e:"🛡️",c:"#5fb0ff",v:.75,a:.7,p:360,d:"%30 az hasar alırsın, savuşturmak kolaylaşır, %25 az vurursun"}};
function duK(){var b=battle;return DUR[b&&b.du]||DUR.den}
/* Çubuk yetenek düğmelerinin üstünde durur. b.dn: seçilen ama henüz başlamamış duruş */
function duBar(){var o=$("dur"),b=battle;if(!b||b.end){if(o)o.remove();return}if(!o){o=el("div","dur");o.id="dur";o.setAttribute("role","group");o.setAttribute("aria-label","Savaş duruşu");Object.keys(DUR).forEach(function(k){var q=DUR[k],x=el("button");x.type="button";x.dataset.du=k;x.style.setProperty("--dc",q.c);x.appendChild(el("i",null,q.e));x.appendChild(el("span",null,q.n));x.setAttribute("aria-label",q.n+". "+q.d);o.appendChild(x)});
o.addEventListener("pointerdown",function(e){e.stopPropagation()});o.addEventListener("click",function(e){var x=e.target.closest("[data-du]");if(x)duSet(x.dataset.du)});document.body.appendChild(o)}
[].forEach.call(o.children,function(x){var k=x.dataset.du,on=(b.du||"den")===k;x.className=(on?"on":"")+(b.dn===k&&!on?" nx":"");x.setAttribute("aria-pressed",on)})}
function duSet(k){var b=battle;if(!b||b.end||!DUR[k])return;b.dn=k===(b.du||"den")?null:k;sfx("tap");fxBuzz(8);duBar();if(C("dur")<3)toast(DUR[k].e+" "+DUR[k].d)}
function duGo(b){if(!b.dn)return;b.du=b.dn;b.dn=null;inc("dur");PRW=duK().p;popHero(duK().e+" "+duK().n,"sk");if(fxOn()){fxGring(performance.now(),620,[0,0],20,92,duK().c,1,9,1.6);fxHot(300)}duBar()}
var drRoll40=drRoll;drRoll=function(b){if(b===battle)duGo(b);return drRoll40(b)};
var heroHitBase40=heroHitBase;heroHitBase=function(t){return heroHitBase40(t)*duK().v};
var monAct40=monAct;monAct=function(m,now,par){var b=battle,c=b.CS,o=c.dr;c.dr=1-(1-o)*duK().a;try{return monAct40(m,now,par)}finally{c.dr=o}};

/* ---- Kombo ---- */
var KMW=3,KMB={"V>V":["Çifte kesik",1.2,0,"Hedefe ek vuruş","shade"],"V>A":["Yıkım dalgası",.9,1,"Bütün düşmanlara ek vuruş","dark"],"V>D":["Kan yemini",.8,0,"Ek vuruş ve %10 can","judge"],"A>V":["Son darbe",1.6,0,"Hedefe çok güçlü ek vuruş","doom"],"A>A":["Fırtına gözü",.8,1,"Bütün düşmanlara ek vuruş","zap"],"A>D":["Çelik siper",.5,1,"Ek alan vuruşu ve 2 darbelik kalkan","ring"],"D>V":["Karşı hücum",1.2,0,"Ek vuruş, hedef 1 tur sersemler","rage"],"D>A":["Kutsal patlama",.7,1,"Ek alan vuruşu ve %8 can","ball"],"D>D":["Berrak an",.8,0,"Ek vuruş, beklemeler 1 tur kısalır","lance"]},
KMT={V:["⚔️","Vuruş"],A:["💥","Alan"],D:["💚","Destek"]};
function kmK(S){return S.f==="aoe"?"A":S.f==="dmg"||S.f==="dot"||S.f==="stun"?"V":"D"}
/* Bu yetenek şimdi kullanılırsa çıkacak kombo */
function kmNx(b,id){var L=b.km,S=SKL[id];return L&&S&&L.id!==id&&b.rn-L.rn<=KMW?L.k+">"+kmK(S):""}
var heroAct40=heroAct;heroAct=function(now){var b=battle,id=b.queued,S=id&&SKL[id],k;heroAct40(now);if(!S||b.queued===id||battle!==b)return;k=kmNx(b,id);b.km={id:id,k:kmK(S),rn:b.rn,n:k?(b.km.n||0)+1:0};if(k&&KMB[k])b.kq={t:now+430,k:k,n:b.km.n};skBar()};
function kmGo(b,now){var q=b.kq,K=KMB[q.k],A=alive(),t=A[0],g=K[1]*(1+.4*(q.n-1))*(1+b.CS.skill),L=K[2]?A:A.slice(0,1),h;b.kq=null;if(b.end)return;inc("kmb");data.kmb=data.kmb||{};data.kmb[q.k]=1;popHero("🔗 "+K[0]+(q.n>1?" · zincir ×"+q.n:""),"km");sfx("rare");
if(A.length&&fxOn()){h=performance.now();FX.spell={c:"#ffd54a",cut:!K[2]};try{FXS[K[4]](h+40,L,K[2]?"#ffb03d":"#ffd54a",120)}catch(e){}fxZoom(.05,380);fxHot(420)}
L.forEach(function(m){hitMon(m,heroHitBase(m)*g,now,false,"#ffd54a")});FX.spell=null;
if(q.k==="V>D"||q.k==="D>A"){h=Math.round(b.maxH*(q.k==="V>D"?.1:.08));b.hp=Math.min(b.maxH,b.hp+h);popHero("+"+h,"heal")}else if(q.k==="A>D")b.shield={n:2,red:.5};else if(q.k==="D>V"){if(t&&!t.dead&&t.gob===undefined)t.stun=Math.max(t.stun,1)}else if(q.k==="D>D")b.sk.forEach(function(x){if(x.cd>1)x.cd--});
hpSet(false);skBar()}
var battleTick40=battleTick;battleTick=function(now){var b=battle;if(b&&b.kq&&b.now&&now>=b.kq.t)kmGo(b,now);battleTick40(now);if(b&&b.end&&$("dur"))duBar()};
/* Kombo çıkaracak düğme parlar, üstünde kombonun adı yazar */
var skBar40=skBar;skBar=function(){skBar40();var b=battle,o=$("bsk");if(o&&b&&b.km)[].forEach.call(o.querySelectorAll("[data-sk]"),function(x){var k=kmNx(b,x.dataset.sk);if(!k||x.classList.contains("cd"))return;x.classList.add("kmr");x.appendChild(el("u",null,KMB[k][0]))});duBar()};
var endBattle40=endBattle;endBattle=function(a){if($("dur"))$("dur").remove();PRW=260;return endBattle40(a)};
/* Yetenek ekranında kombo listesi */
ekOn("drawn",function(t,v){if(t!=="sk")return;var D=data.kmb||{},K=Object.keys(KMB),n=K.filter(function(k){return D[k]}).length,g=el("div","kmg"),h=el("div","sec2","🔗 Kombolar · "+n+" / "+K.length);K.forEach(function(k){var q=KMB[k],p=k.split(">"),r=el("div","kmc"+(D[k]?" on":""));r.appendChild(el("small",null,KMT[p[0]][0]+" "+KMT[p[0]][1]+" → "+KMT[p[1]][0]+" "+KMT[p[1]][1]));r.appendChild(el("b",null,q[0]));r.appendChild(el("span",null,q[3]));g.appendChild(r)});
var S=[].filter.call(v.children,function(x){return x.className==="sec2"}),at=S[S.length-1];if(at){at.before(h);at.before(g)}else{v.appendChild(h);v.appendChild(g)}info("Kombo için iki farklı yeteneği en çok "+KMW+" tur arayla kullan. Savaşta kombo çıkaracak düğme parlar. Üst üste kombo yaparsan her halka %40 daha güçlü vurur.")});
[[1,"İlk bağ",60],[50,"Akıcı savaşçı",600],[300,"Kombo ustası",2500]].forEach(function(q){ekAch("kmb_"+q[0],"Zindan","🔗",q[1],"Savaşta "+q[0]+" kombo yap",function(){return C("kmb")},q[0],q[2])});
ekAch("kmb_all","Zindan","📜","Repertuvar","Dokuz kombonun hepsini en az bir kez yap",function(){return Object.keys(data.kmb||{}).length},9,1200);
if(typeof ARAK==="object"&&ARAK)ARAK.sk=(ARAK.sk||"")+" kombo zincir duruş";
