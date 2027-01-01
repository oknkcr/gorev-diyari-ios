/* ---- 25. Dünya canavarı. Haftada bir dev, canı bütün oyuncularda ortak. Sunucu: oyun_savas (sunucu/03-savas.sql), tür "dev" ve "vur".
   Günde 2 vuruş hakkı vardır, o gün biten her gerçek görev 1 hak daha verir (en çok 3). Devi tek dövüşte kimse deviremez:
   dövüş en çok DNR tur sürer ya da sen düşünce biter, verdiğin hasar ortak candan düşülür.
   data.dun = {d: gün, n: bugünkü vuruş, w: hafta, tp: haftanın ilk vuruşundaki güç, cl: {ödül basamağı: 1}, kl: devrilme ödülü alındı, pv: sırası ödüllendirilen hafta, pd: sunucuya ulaşmayan vuruş} ---- */
var DNR=15,DNE=12,DNG=[
{n:"Uyku Devi Mahmur",e:"😴",w:"agi",el:"n",bg:0,pt:["smash","poison"],c:"#5a7ad0",t:"“Beş dakika daha...” diye diye bin yıldır uyuyor. Horultusu bütün diyarı uyutuyor.",b:10,x:[[0,128,4,40,12,38,"#3a4a9a"],[0,138,-4,30,10,30,"#3a4a9a"],[-6,146,-14,18,9,18,"#3a4a9a"],[-14,148,-28,11,11,11,"#ffffff"],[0,80,18.2,30,5,1,"#1a1a3a"]]},
{n:"Bildirim Ejderi Zırıltı",e:"🔔",w:"int",el:"f",bg:5,pt:["burn","smash"],c:"#c0304a",t:"Her pulu bir bildirim. Sen ona baktıkça büyüyor, sustukça küçülüyor.",b:5,x:[[-24,116,10,16,16,16,"#ffd54a",0,"#ffb300"],[24,116,-20,16,16,16,"#ffd54a",0,"#ffb300"],[0,96,-40,18,18,18,"#ffd54a",0,"#ffb300"],[14,136,84,11,11,4,"#ff2d3d",0,"#ff2d3d"]]},
{n:"Dağınıklık Devi Karmaş",e:"🧺",w:"str",el:"n",bg:2,pt:["shield","smash"],c:"#9a7a4a",t:"Yerine konmayan her eşya ona yapışır. Topladıkça dağılır, dağıldıkça zayıflar.",b:12,x:[[-26,92,16,18,14,18,"#c0392b"],[28,86,10,16,20,12,"#2e86de"],[0,40,20,24,16,12,"#27ae60"],[-20,58,18,14,22,6,"#ffd54a"],[22,112,-6,20,8,20,"#8e44ad"]]},
{n:"Erteleme Titanı Sonra",e:"⏳",w:"end",el:"f",bg:7,pt:["freeze","smash"],c:"#6a4ab0",t:"Göğsündeki saat hep “sonra”yı gösterir. Bugün vurulan her darbe onu bir dakika geri alır.",b:14,x:[[0,76,17.6,34,34,2,"#fff6e0",0,"#ffe9a0"],[0,82,19,3,14,1.4,"#2a1a3a"],[6,76,19,13,3,1.4,"#2a1a3a"],[-28,108,0,26,14,26,"#ffd54a"],[28,108,0,26,14,26,"#ffd54a"]]},
{n:"Kaygı Gölgesi Evham",e:"🌫️",w:"int",el:"i",bg:4,pt:["poison","freeze","smash"],c:"#2f5a7a",t:"Henüz olmamış kötü şeyleri fısıldar. Yaklaşan herkes görür ki içi boştur.",b:13,x:[[0,130,2,34,8,30,"#8fe6ff",0,"#8fe6ff"],[-12,100,14,8,10,2,"#ffffff",0,"#bff2ff"],[12,100,14,8,10,2,"#ffffff",0,"#bff2ff"],[-46,92,-12,8,52,6,"#1a3a50"],[46,92,-12,8,52,6,"#1a3a50"]]}],
DNT=[[1,"w",60],[4,"i",150],[8,"g",350],[14,"d",700]];
function dnG(w){var G=DNG[w%DNG.length],M=MOD[G.b];if(!G.md)G.md={d:M.d+30,h:M.h+14,fl:M.fl,m:dyeM(M.m,G.c).concat(G.x)};return G}
function dnD(){var D=data.dun=data.dun||{},w=weekIx();if(D.d!==today()){D.d=today();D.n=0}if(D.w!==w){D.w=w;D.cl={};D.kl=0;D.tp=0}return D}
function dnQ(){var x=data.dc&&data.dc[today()];return Math.min(3,x?x.q:0)}
function dnL(){return Math.max(0,2+dnQ()-dnD().n)}
/* Ödül basamakları haftanın ilk vuruşundaki güce göre sabitlenir, böylece zayıf oyuncu da hepsine ulaşabilir */
function dnT(i){return Math.round((dnD().tp||heroPow())*DNE*DNT[i][0])}
function dnIt(G,w){return{id:"dng"+w%DNG.length,s:"mon",n:G.n,m:G.md.m}}
function svRpc(tur,b){return onRpc("oyun_savas",{tur:tur,b:b||{}})}
function dnSend(){var P0=dnD().pd;if(!P0||ON.dnS)return Promise.resolve();ON.dnS=1;return svRpc("vur",P0).then(function(r){ON.dnS=0;delete data.dun.pd;save();ON.at={};onDraw();if(r.dead)toast("🎉 Dev devrildi! Ödülün seni bekliyor")},function(e){ON.dnS=0;if(e){delete data.dun.pd;save();onTell(e)}onDraw()})}
function dnGo(){var D=dnD();if(avNo())return;if(!dnL()){toast("💥 Bugünkü vuruşların bitti. Bir görev bitirince 1 hak kazanırsın");return}if(D.pd){toast("📡 Son vuruşun henüz ulaşmadı, yeniden deneniyor");dnSend();return}var R=ON.c.dun;if(!R||R.dead)return;var w=R.week,G=dnG(w);D.n++;if(!D.tp)D.tp=heroPow();
avBtl({B:G,f:.7,hp:40,pt:G.pt,back:"dun",x:{dun:R,ttl:"💥 Vuruşun sayıldı",wk:w,lim:DNR,psz:1.6,md:Object.assign({},G.md,{d:G.md.d*1.5})},win:dnWin})}
function dnDmg(b){var m=b.mons[0];return m?Math.max(0,Math.round((100-m.hp)*m.max/100)):0}
function dnWin(b){var d=dnDmg(b),l=lvlInfo(data.xp).l,g=30+l*4,x=20+l*2;dnD().pd={id:onId(),week:b.wk,dmg:d};data.gold+=g;data.xp+=x;inc("gold",g);inc("xp",x);inc("dun");recSet("dun",d);b.out.push("💥 "+d+" hasar verdin","🪙 +"+g+" altın","⭐ +"+x+" XP");b.outR.push({e:"💥",t:d+" hasar",r:3},{e:"🪙",t:g+" altın",r:1},{e:"⭐",t:x+" XP",r:1});addLog("💥 "+b.M.n+": "+d+" hasar");save();dnSend()}
/* Dövüşün kuralları: düşünce ya da süre dolunca vuruş biter, yakma ve zehir devin büyük canına göre küçülür */
var hurtHero25=hurtHero;hurtHero=function(d,n){var b=battle;if(!b||!b.dun||b.undy||b.hp-Math.round(d)>0)return hurtHero25(d,n);popHero("-"+Math.round(d),"");b.hp=0;b.fh=n;dnEnd(b,n)};
function dnEnd(b,n){pryOff();b.act=null;b.end=n;b.win=true;battleWin(b);hpSet(false)}
var dotTick25=dotTick;dotTick=function(A,n){var b=battle;if(b&&b.dun)b.mons.forEach(function(m){if(m.burn)m.burn.d=Math.min(m.burn.d,9*m.hm);if(m.poi)m.poi.d=Math.min(m.poi.d,9*m.hm);if(m.kan)m.kan.d=Math.min(m.kan.d,9*m.hm)});dotTick25(A,n)};
var battleTick25=battleTick;battleTick=function(n){var b=battle;if(b&&b.dun&&!b.end&&!b.act&&!b.q.length&&b.rn>=b.lim)dnEnd(b,n);battleTick25(n)};
var hpSet25=hpSet;hpSet=function(i){hpSet25(i);var b=battle;if(!b||!b.dun||!b.mons.length)return;var d=dnDmg(b),h=Math.max(0,b.dun.hp-d);$("bhM").textContent="💥 "+d;["bfM","bgM"].forEach(function(k){$(k).style.width=h/b.dun.mx*100+"%"});if($("bfx"))$("bfx").children[1].textContent="Tur "+Math.min(b.lim,Math.max(1,b.rn))+"/"+b.lim};
var showRes25=showRes;showRes=function(){var b=battle;showRes25();var h=$("bres").querySelector("h2");if(b&&h&&b.win&&b.ttl)h.textContent=b.ttl;if(b&&h&&!b.win&&b.los){h.textContent=b.los[0];var l=$("bres").querySelectorAll("li");if(l[0])l[0].textContent=b.los[1]}};
/* Sunucuya bağlı savaş ekranları da bilgi gelince yeniden çizilir */
var SVT=["dun","arn"],onDraw25=onDraw;onDraw=function(){onDraw25();if(SVT.indexOf(tab)>=0&&onOpen(tab)&&!battle)ekKeep()};

function dnNum(n){return Math.round(n).toLocaleString("tr-TR")}
EK.view.dun=function(v){var D=dnD();v.appendChild(phead("🌍","Dünya canavarı","Her pazartesi yeni bir dev gelir. Canı bütün oyuncularda ortaktır, herkes birlikte vurur. Günde 2 vuruş hakkın var, bitirdiğin her gerçek görev 1 hak daha verir (günde en çok 3). Verdiğin hasara göre sandık, dev devrilirse hepinize ek ödül. Hafta bitince sıralamana göre bir ödül daha gelir. Vuruş enerji harcamaz.","💥 "+dnL(),"hak"));if(onGate(v))return;
if(D.pd)dnSend();onAsk("dun","dev",{},"oyun_savas");if(onWait(v,"dun"))return;var R=ON.c.dun,G=dnG(R.week),me=R.me||{dmg:0,n:0},c=el("div","dnc"),p=preview(dnIt(G,R.week));c.style.setProperty("--dc",G.c);c.appendChild(el("small",null,ELM[G.el].e+" "+ELM[G.el].n+" · Zayıf noktası: "+ST[G.w].e+" "+ST[G.w].n));c.appendChild(el("b",null,G.e+" "+G.n));p.classList.add("dnp");if(R.dead)p.classList.add("ko");c.appendChild(p);c.appendChild(el("p",null,G.t));
c.appendChild(ekBar(R.hp/R.mx,"linear-gradient(90deg,#ff3d3d,#ff9a3d)"));c.appendChild(el("i",null,R.dead?"🎉 Dev devrildi, pazartesi yenisi gelecek":"❤️ "+dnNum(R.hp)+" / "+dnNum(R.mx)+" · "+R.all+" kahraman vurdu"));v.appendChild(c);
if(!R.dead){v.appendChild(ekBtn(dnL()?"p big":"big",dnL()?"💥 Vur · "+dnL()+" hak":"Bugünkü vuruşların bitti","dnv",null,!dnL()||!!D.pd));v.appendChild(el("p","muted dnh",D.pd?"📡 Son vuruşun gönderiliyor":dnQ()<3?"Bir gerçek görev bitir, 1 vuruş hakkı daha kazan.":"Bugünkü görev haklarının hepsini aldın."))}
if(R.prev&&R.prev.n&&D.pv!==R.prev.week){var k=R.prev.rank,bx=k===1?"u":k<=3?"d":k<=10?"g":"i";v.appendChild(dnRow("🏅","Geçen hafta "+k+". oldun",dnNum(R.prev.dmg)+" hasar",ekBtn("p","🎁 Al","dnp",bx)))}
if(R.dead&&me.n)v.appendChild(dnRow("🎉","Devi birlikte devirdiniz","Altın sandık · 300 altın",D.kl?el("em",null,"✓"):ekBtn("p","🎁 Al","dnk")));
v.appendChild(el("div","sec2","Verdiğin hasar: "+dnNum(me.dmg)+(me.rank?" · "+me.rank+". sıra":"")));DNT.forEach(function(q,i){var t=dnT(i),ok=me.dmg>=t,r=dnRow(BOX[q[1]].e,BOX[q[1]].n+" + "+q[2]+" altın",dnNum(Math.min(me.dmg,t))+" / "+dnNum(t),D.cl[i]?el("em",null,"✓"):ok?ekBtn("p","🎁 Al","dnt",i):el("em",null,"🔒"));r.children[1].appendChild(ekBar(me.dmg/t,G.c));v.appendChild(r)});
v.appendChild(el("div","sec2","En çok vuranlar"));if(!R.top.length)v.appendChild(el("div","qempty","Bu hafta henüz kimse vurmadı. İlk sen vur."));svTop(v,R.top.map(function(q){return[q,dnNum(q.dmg)+" 💥"]}))};
function dnRow(e,t,s,b){var r=vlRow(e,t,s,b);r.classList.add("dnr");return r}
function svTop(v,L,f){var me=onD().id;L.forEach(function(x,i){var q=x[0],b=el("button","onk"+(q.id===me?" me":"")),t=el("span");b.type="button";b.appendChild(el("em",null,["🥇","🥈","🥉"][i]||i+1));b.appendChild(yzId(q.id,42));t.appendChild(el("b",null,q.name));t.appendChild(yzTtlId(q.id));t.appendChild(el("small",null,"Seviye "+q.lv));b.appendChild(t);b.appendChild(el("i",null,x[1]));b.onclick=function(){if(f)f(q);else if(q.id!==me)onWho(q.id)};v.appendChild(b)})}
EK.act.dnv=function(){dnGo();return true};
function dnGive(t,o,r){var L=giveThing(o);save();drawHero();ekKeep();rwShow(t,L,null,r)}
EK.act.dnt=function(i){i=+i;var D=dnD(),R=ON.c.dun;if(D.cl[i]||!R||!R.me||R.me.dmg<dnT(i))return true;D.cl[i]=1;dnGive("💥 Hasar ödülü",{g:DNT[i][2],bx:DNT[i][1]},i);return true};
EK.act.dnk=function(){var D=dnD(),R=ON.c.dun;if(D.kl||!R||!R.dead||!R.me)return true;D.kl=1;inc("dunk");addLog("🎉 "+dnG(R.week).n+" devrildi");dnGive("🎉 Dev devrildi!",{g:300,bx:"g",e:2},3);return true};
EK.act.dnp=function(bx){var D=dnD(),R=ON.c.dun;if(!R||!R.prev||D.pv===R.prev.week)return true;D.pv=R.prev.week;if(R.prev.rank<=3)inc("dun3");dnGive("🏅 Haftanın sırası: "+R.prev.rank,{g:200,bx:bx},bx==="u"?4:2);return true};
/* Kırmızı nokta: yalnızca alınacak ödül varsa */
EK.dot.dun=function(){var R=ON.c.dun,D=dnD();if(!R||!R.me&&!R.prev)return false;return !!(R.me&&R.week===D.w&&(DNT.some(function(q,i){return !D.cl[i]&&R.me.dmg>=dnT(i)})||R.dead&&!D.kl)||R.prev&&R.prev.n&&D.pv!==R.prev.week)};
if(ONS.u){SEC.adv.filter(function(q){return q[2].indexOf("bos")>=0})[0][2].unshift("dun");EK.menu.adv.push({v:"dun",e:"🌍",n:"Dünya canavarı"});
ETK.splice(5,0,{v:"dun",e:"🌍",t:"Dünya canavarına vur",b:"Git",on:function(){return !!onD().ok&&!(ON.c.dun&&ON.c.dun.dead)},ok:function(){return dnD().n>0},s:function(){return etkBl(0)||dnL()+" vuruş hakkın var"}});
[[1,"Ortak düşman",100],[20,"Dev avcısı",800],[100,"Devlerin kâbusu",3000]].forEach(function(q){ekAch("dun_"+q[0],"Zindan","🌍",q[1],"Dünya canavarına "+q[0]+" kez vur",function(){return C("dun")},q[0],q[2])});ekAch("dunk_5","Zindan","🎉","Birlikten kuvvet","5 dünya canavarı devrilirken orada ol",function(){return C("dunk")},5,1500);
LES.dun={e:"🌍",n:"Dünya canavarı",d:"Haftanın devine herkesle birlikte vur",s:[{on:"tab:dun",at:vq(".dnc"),h:"Bu dev herkesin",p:["Canı bütün oyuncularda ortak. Her vuruşta dayanabildiğin kadar dayan, verdiğin hasar ortak candan düşer.","Bitirdiğin her gerçek görev bir vuruş hakkı daha verir."]}]};
ARAK.dun="dev boss patron ortak hafta hasar"}
