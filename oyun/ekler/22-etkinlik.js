/* ---- 22. Bugün yapabileceklerin. Aramanın altındaki 🔔 tek düğme; basınca alt alta liste açılır, yapılan satır kapanır, hepsi bitince ödül verir.
   data.etk = {d: gün, lr: gün başındaki labirent odası, bos: bugün patrona çıkıldı, n: {tamamlanan: 1 duyuruldu, 2 listede kapandı}, cl: ödül alındı}
   on: bugünün listesinde mi, ok: bugün yapıldı mı, s: alt yazı. Yeni bir günlük etkinlik buraya eklenir ---- */
function etkD(){var D=data.etk;if(!D||D.d!==today())D=data.etk={d:today(),lr:C("labr"),bos:0,n:{},cl:0};return D}
function etkBl(c){return data.work?"Kahramanın işten dönünce":data.en<c?"Enerjin dolunca":""}
function etkY(){return true}
var ETK=[
{v:"day",e:"📅",t:"Günlük hediyeni al",b:"Al",hot:1,on:etkY,ok:function(){return !dlState().can},s:function(){return dlState().next+". günün hediyesi"}},
{v:"whl",e:"🎡",t:"Şans çarkını çevir",b:"Çevir",hot:1,on:etkY,ok:function(){return data.wh===today()},s:function(){return"Günde bir kez ücretsiz"}},
{v:"zd",e:"💀",t:"Zindanda bir savaş kazan",b:"Git",on:etkY,ok:function(){return C("win")>gynD().w},s:function(){return etkBl(2)||"Kat "+dgD().cur}},
{v:"bos",e:"👑",t:"Haftalık patronla savaş",b:"Git",on:function(){return data.bw!==weekIx()},ok:function(){return !!etkD().bos},s:function(){return etkBl(3)||curBoss().n}},
{v:"lab",e:"🌀",t:"Labirentte bir oda aç",b:"Git",on:function(){return EK.dot.lab()},ok:function(){return C("labr")>etkD().lr},s:function(){return labT()+" meşalen var"}},
{v:"job",e:"⛏️",t:"Kahramanını işe gönder",b:"Git",on:etkY,ok:function(){return !!gynD().j},s:function(){return"Sen yokken malzeme toplar"}},
{v:"fsh",e:"🎣",t:"Balık tut",b:"Git",on:etkY,ok:function(){return !!data.fsh&&data.fsh.d===today()&&data.fsh.n>0},s:function(){return fshL()+" hakkın var"}},
{v:"top",e:"🎾",t:"Yoldaşınla top oyna",b:"Oyna",on:function(){return !!data.eq.pet},ok:function(){return !!data.pld&&data.pld.d===today()&&data.pld.n>0},s:function(){return"Yoldaşın XP kazanır"},f:function(){petPlay()}}];
function etkL(){return ETK.map(function(q){return{q:q,k:q.ok()}}).filter(function(x){return x.k||x.q.on()})}
/* Listedekiyle aynı işi söyleyen bildirimler tekrarlanmaz */
function etkN(){return notes().filter(function(x){return!ETK.some(function(q){return q.v===x.id})})}
/* Patrona çıkmak yeter, yenmek gerekmez */
var startBattle22=startBattle;startBattle=function(ix){var r=startBattle22(ix);if(ix>=100&&battle){etkD().bos=1;save()}return r};
var etkB=null,etkK="";
function etkTick(){if(!etkB){etkB=el("button","etk");etkB.type="button";etkB.id="etk";etkB.setAttribute("aria-label","Bugün yapabileceklerin");etkB.appendChild(document.createTextNode("🔔"));etkB.appendChild(el("b"));etkB.onclick=etkAc;($("arab")||$("gear")).after(etkB)}
var no=!data.named||data.tut===1||TUT||battle;if(etkB.hidden!==!!no)etkB.hidden=!!no;if(no)return;
var L=etkL(),D=etkD(),dn=L.filter(function(x){return x.k}).length,nw=L.filter(function(x){return x.k&&!D.n[x.q.v]}),rdy=dn===L.length&&!D.cl,n=L.length-dn+etkN().length+(rdy?1:0),k=n+"|"+rdy;
if(nw.length){nw.forEach(function(x){D.n[x.q.v]=1});save();if(rdy)toast("🎉 Bugünün listesi bitti, 🔔 içinden ödülünü al")}
if(k===etkK)return;etkK=k;var b=etkB.lastChild;b.textContent=n||"";b.className=rdy?"ok":""}
function etkRow(c,e,t,s,b,f){var r=el("button","etkr"+(c?" "+c:"")),d=el("div");r.type="button";r.appendChild(el("i",null,e));d.appendChild(el("b",null,t));if(s)d.appendChild(el("small",null,s));r.appendChild(d);r.appendChild(el("em",null,b));if(f)r.onclick=f;return r}
function etkAc(){if($("etko"))return;bubOpen(false);var o=el("div","etko"),p=el("div","etkp"),h=el("div","etkh"),h1=el("div"),ds=el("div","yds"),l=el("div","etkl"),L=etkL(),D=etkD(),dn=L.filter(function(x){return x.k}).length,bye=[];o.id="etko";
function cl(){if(!o.id)return;o.removeAttribute("id");o.classList.add("out");setTimeout(function(){o.remove()},160)}
o.onclick=function(e){if(e.target===o)cl()};
h1.appendChild(el("span",null,"Bugün yapabileceklerin"));h1.appendChild(el("span",null,dn+" / "+L.length));h.appendChild(h1);L.forEach(function(x,i){ds.appendChild(el("i",i<dn?"d":null))});h.appendChild(ds);p.appendChild(h);
etkN().forEach(function(x){l.appendChild(etkRow("hot",x.e,x.t,"",x.b,function(){cl();ntGo(x)}))});
L.forEach(function(x){var q=x.q;if(x.k){if(D.n[q.v]===2)return;D.n[q.v]=2;var r=etkRow("ok",q.e,q.t,"","✓");l.appendChild(r);bye.push(r)}else l.appendChild(etkRow(q.hot?"hot":"",q.e,q.t,q.s(),q.b,function(){cl();if(q.f)q.f();else openPanel(q.v)}))});
p.appendChild(l);var all=dn===L.length;
p.appendChild(D.cl?etkRow("etkw no","🎉","Bugünün hepsi tamam","Liste gece yenilenir","✓"):etkRow("etkw"+(all?" hot":" no"),"🧰",all?"Hepsini bitirdin!":"Hepsini bitirince ödül","Demir sandık · 150 altın · 2 enerji",all?"Al":dn+" / "+L.length,all?function(){cl();etkOd()}:null));
o.appendChild(p);document.body.appendChild(o);if(bye.length){save();setTimeout(function(){bye.forEach(function(r){r.classList.add("bye")})},750)}}
function etkOd(){var D=etkD();if(D.cl||!etkL().every(function(x){return x.k}))return;D.cl=1;var R=giveThing({g:150,bx:"i",e:2});inc("etk");addLog("Bugün yapabileceklerinin hepsini bitirdin");save();draw();goalLast=0;rwShow("🎉 Bugünün hepsi tamam!",R)}
ntDraw=function(){};
var navDots22=navDots;navDots=function(){navDots22();etkTick()};
