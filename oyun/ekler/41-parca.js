/* ---- 41. Patron parçası kırma. Patronların üç parçası vardır: üst (boynuz, taç), yan (kanat, kol) ve zırh. Savaşta sağdaki düğmeden hedef seçilir.
   Hedef seçiliyken vuruşun tamamı parçaya, PRL kadarı cana işler. Yakma, zehir ve kanama parçaya işlemez.
   Kırılınca: üst = canavar %15 zayıf vurur, yan = özel hamlelerinin yarısı boşa gider, zırh = %15 fazla hasar alır.
   Her kırılan parça savaş kazanılınca özel malzeme bırakır (dünya canavarında yarı ihtimalle). Malzemeler uyanan silaha gider (42-uyanan.js).
   m.pc = [{k, n: ad, hp, mx, br: kırıldı}], m.pq = hedeflenen parçanın sırası. Malzeme kimlikleri sunucuda da listelidir, değişmez ---- */
var PRL=.7,PRH=46,PRM={u:"pboy",y:"pkan",z:"pzir"},PRE={u:"🦏",y:"🪽",z:"🛡️"},PRD={u:"zayıf vuruyor",y:"özel hamleleri aksıyor",z:"daha çok hasar alıyor"},PRC={u:"#ffcf5a",y:"#8fd8ff",z:"#ff9a6a"},
PRI={pboy:["Patron boynuzu","🦏",3,"#e8d9a8","#ffcf5a","k"],pkan:["Patron kanadı","🪽",3,"#5a7ab0","#8fd8ff","f"],pzir:["Patron zırhı","🛡️",3,"#8a5a4a","#ff9a6a","p"]},
/* MOD sırasıyla parça adları */
PRN=["Kulak|Sopa|Deri zırh","Kulak|Pençe|Post","Kafatası|Kalkan|Göğüs zırhı","Kafa|Kol|Göbek zırhı","Taç|Asa|Cübbe","Boynuz|Kanat|Pul zırhı","Tepe|Yan|Çekirdek","Kulak|Kanat|Kürk","Göz|Bacak|Kabuk","Şapka|Kol|Gövde","Taş baş|Taş kol|Göğüs taşı","Buz taç|Buz kol|Buz zırh","Boynuz|Balta|Göğüs zırhı","Boynuz|Kanat|Karanlık zırh","Alev taç|Alev yumruk|Lav zırhı","Kafatası|Kemik kanat|Kaburga"];
for(var prk in PRI){MAT[prk]=[PRI[prk][0],PRI[prk][1]];MTR[prk]=PRI[prk][2];ONV[prk]=180}
var tpQ41=tpQ;tpQ=function(k){var q=PRI[k];return q?[k,q[0],q[1],q[2],q[3],q[4],q[5]]:tpQ41(k)};
var matSrc41=matSrc;matSrc=function(m){return PRI[m]?"👑 Patronun parçasını kırınca düşer":matSrc41(m)};
function prOk(m,b){return !!(m&&(m.pt||m.gd)&&!b.arn&&!b.lgw&&!TUT&&m.gob===undefined)}
/* Modelin hangi küpleri hangi parçadır: en üsttekiler, en yandakiler, en büyük gövde küpü */
function prPick(L){var H=0,X=0,V=0,vi=0,sum=0,o={u:[],y:[],z:[]};L.forEach(function(q,i){var v=q[3]*q[4]*q[5];sum+=v;H=Math.max(H,q[1]+q[4]/2);X=Math.max(X,Math.abs(q[0])+q[3]/2);if(v>V){V=v;vi=i}});o.z=[vi];
L.forEach(function(q,i){if(i===vi||q[3]*q[4]*q[5]>sum*.14)return;if(q[1]-q[4]/2>H*.84)o.u.push(i);else if(Math.abs(q[0])+q[3]/2>X*.74&&Math.abs(q[0])>X*.3)o.y.push(i)});
if(!o.u.length){var t=-1,bi=-1;L.forEach(function(q,i){if(i!==vi&&q[1]+q[4]/2>t){t=q[1]+q[4]/2;bi=i}});if(bi>=0)o.u=[bi]}return o}
/* Haftanın patronları modellerini başka canavardan alır, parça adları kendilerinindir */
var PRB=["Taç|Taş kol|Taş gövde","Taç|Lav kanadı|Lav pulu","Taç|Kıskaç|Kalın deri","Taç|Asa|Gece cübbesi"];
function prNm(b,m){if(b.boss&&PRB[BOSS.indexOf(b.M)])return PRB[BOSS.indexOf(b.M)].split("|");var i=b.boss?b.M.base:b.dun?dnG(b.wk).b:m.ix;return(PRN[i]||"Boynuz|Kanat|Zırh").split("|")}
function prNew(b){var m=b.mons[0];if(!m||b.mons.length>1||!prOk(m,b)||m.pc)return;var N=prNm(b,m),h=PRH*m.hm*(b.dun?1.6:1);m.pi=prPick(m.md.m);if(b.boss||m.gd&&b.FI&&b.FI.boss&&b.ix!==62){var nL=m.md.m.length;m.pi.u=[nL-4,nL-3,nL-2,nL-1]}m.pc=["u","y","z"].map(function(k,i){return{k:k,n:N[i],hp:h,mx:h,br:0}});m.pq=null}
var spawnWave41=spawnWave;spawnWave=function(n){spawnWave41(n);prBar()};
/* Savaş kuralları */
var hitMon41=hitMon;hitMon=function(m,d,now,cr,col){var b=battle,P=m.pc&&m.pc[m.pq];if(!m.pc||FX.dot||m.dead)return hitMon41(m,d,now,cr,col);if(m.pc[2].br)d*=1.15;if(P&&!P.br){P.hp-=d;d*=PRL}hitMon41(m,d,now,cr,col);if(P&&!P.br){if(P.hp<=0)prBrk(b,m,P);else prBar()}};
var monAct41=monAct;monAct=function(m,now,par){var b=battle,P=m.pc,c,o;if(!P||m.dead)return monAct41(m,now,par);
if(P[1].br&&m.pt&&(m.tn+1)%3===0&&!(m.stun>0)&&!m.off&&Math.random()<.5){m.tn++;popMon(m,PRE.y+" Hamlesi boşa gitti",false,PRC.y);hpSet(false);return}
c=b.CS;o=c.dr;if(P[0].br)c.dr=1-(1-o)*.85;try{return monAct41(m,now,par)}finally{c.dr=o}};
function prBrk(b,m,P){P.br=1;P.hp=0;m.pq=null;(b.prb=b.prb||[]).push(P.k);inc("prb");sfx("anvil");popHero("💥 "+P.n+" kırıldı","km");setTimeout(function(){if(battle===b&&!b.end)popMon(m,PRE[P.k]+" "+PRD[P.k],false,PRC[P.k])},450);
if(fxOn()){var t=performance.now(),C0=fxMon(m,P.k==="u"?.92:.55);fxShard(t,C0,22,460,fxMC(m).concat([glRGB(PRC[P.k])]),{fl:fxMon(m,0)[1],s:1.5});fxRing(t,420,C0,14,120,PRC[P.k],1);fxFlare(t,C0,120,PRC[P.k],260);fxShake(11,420);fxStop(110);fxZoom(.07,460);fxHot(420);fxBuzz([30,30,40])}
prHide(m,P.k);if(C("prb")<4)toast("💥 "+P.n+" kırıldı. Savaşı kazanınca "+MAT[PRM[P.k]][0]+" düşer");prBar()}
/* Kırılan parça modelden kopar, zırh kararır */
function prHide(m,k){var L=m.g._n?m.g._n.c:null;m.pi[k].forEach(function(i){var n=L?L[i]:m.g.children[i];if(!n)return;if(L){if(k==="z"){n.raw=null;n.col=[.16,.12,.14,1];n.g=null}else n.hid=true}else if(k==="z")n.style.filter="brightness(.35)";else n.style.visibility="hidden"})}
var battleWin41=battleWin;battleWin=function(b){var L=b.prb;b.prb=null;battleWin41(b);if(!L)return;L.forEach(function(k){if(b.dun&&Math.random()<.5)return;var c=tpAdd(PRM[k],1);b.out.push(MAT[PRM[k]][1]+" +1 "+MAT[PRM[k]][0]);b.outR.push(c)});save()};
/* Hedef düğmeleri */
function prBar(){var o=$("prb"),b=battle,m=b&&b.mons[0];if(b&&!b.end)prNew(b);if(!m||!m.pc||m.dead||b.end){if(o)o.remove();return}
if(!o||o.m!==m){if(o)o.remove();o=el("div","prb");o.id="prb";o.m=m;m.pc.forEach(function(P,i){var x=el("button"),t=el("span");x.type="button";x.style.setProperty("--pc",PRC[P.k]);x.appendChild(el("i",null,PRE[P.k]));t.appendChild(el("b",null,P.n));t.appendChild(el("u")).appendChild(el("s"));x.appendChild(t);x.onclick=function(e){e.stopPropagation();prAim(m,i)};o.appendChild(x)});o.addEventListener("pointerdown",function(e){e.stopPropagation()});$("bhud").appendChild(o)}
m.pc.forEach(function(P,i){var x=o.children[i],on=m.pq===i;x.className=(P.br?"br":"")+(on?" on":"");x.disabled=!!P.br;x.setAttribute("aria-pressed",on);x.setAttribute("aria-label",P.n+(P.br?" kırıldı":" hedefle"));x.querySelector("s").style.width=Math.max(0,P.hp/P.mx*100)+"%"})}
function prAim(m,i){var b=battle;if(!b||b.end||m.pc[i].br)return;m.pq=m.pq===i?null:i;sfx("tap");fxBuzz(8);if(m.pq!==null&&C("pra")<3){inc("pra");toast("🎯 "+m.pc[i].n+" hedefte. Vuruşların cana %30 az işler, parça kırılınca patron zayıflar")}prBar()}
var battleTick41=battleTick;battleTick=function(n){battleTick41(n);var b=battle;if($("prb")&&(!b||b.end||!b.mons[0]||b.mons[0].dead))prBar()};
var endBattle41=endBattle;endBattle=function(a){if($("prb"))$("prb").remove();return endBattle41(a)};
/* Patron ekranında kısa anlatım */
var drawBoss41=drawBoss;drawBoss=function(v){drawBoss41(v);info("Savaşta sağdaki düğmelerden patronun bir parçasını hedefleyebilirsin. Üst parça kırılınca patron %15 zayıf vurur, yan parça kırılınca özel hamlelerinin yarısı boşa gider, zırhı kırılınca %15 fazla hasar alır. Kazanınca her kırık parça uyanan silahına gereken özel bir malzeme bırakır.")};
[[1,"Çatlak",80],[30,"Zırh kıran",800],[150,"Patron sökücü",3000]].forEach(function(q){ekAch("prb_"+q[0],"Zindan","💥",q[1],"Patronlardan "+q[0]+" parça kır",function(){return C("prb")},q[0],q[2])});
if(typeof ARAK==="object"&&ARAK)ARAK.bos=(ARAK.bos||"")+" parça boynuz kanat zırh kırma";
