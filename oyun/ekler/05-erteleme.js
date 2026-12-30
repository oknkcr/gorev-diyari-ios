/* ---- 5. Erteleme canavarı. Seviye kayıttan hesaplanır, ayrıca saklanmaz: gecikilen ya da atlanan her gün +1.
   data.ert = {g0: özelliğin ilk açıldığı gün, bx: {görev: son sandık günü}}. q.got.em = bu bitişte verilen canavar ödülü ---- */
var ERM={str:{n:"Miskin Trol",m:0,c:"#a3543f",t:["Yarın kesin başlarız... değil mi?","Koltuk çok rahat.","Bir bölüm daha, sonra."]},int:{n:"Dikkat Yiyen",m:13,c:"#3f5fa8",t:["Şu bildirime bir bak hele!","Önce masanı toplasan mı?","Bir video, sadece bir tane."]},end:{n:"Kanepe Golemi",m:10,c:"#4f8a5a",t:["Kalkma, yorulursun.","Hava da biraz soğuk sanki.","Dinlenmek de iş sayılır."]},agi:{n:"Dağınık Cin",m:6,c:"#b8902f",t:["Nereye koymuştun onu?","Toplasan da yine dağılır.","Sonra hepsini birden yaparsın."]}},ERX=10;
function ertD(){return data.ert=data.ert||{g0:today(),bx:{}}}
function dayN(a,b){return Math.round((dayDate(b)-dayDate(a))/864e5)}
/* Görevin eklendiği gün. Eski görevlerde bu özelliğin ilk açıldığı gün sayılır */
function qBorn(q){var m=/^q(\d{13})/.exec(q.id),d=m?dkey(new Date(+m[1])):"",g=ertD().g0;return d>g||q.due&&d?d:g}
function ertLv(q){var td=today(),n=0,k,i;if(q.due){n=lateDays(q);if(n<0)return 0;return Math.min(ERX,n+1,dayN(qBorn(q),td)+1)}
var H=(q.h||[]).filter(function(x){return x<td}),last=H.length?H[H.length-1]:"",from=last||qBorn(q);if(from<ertD().g0)from=ertD().g0;var gap=Math.min(60,dayN(from,td));for(i=last?1:0;i<gap;i++){k=dayDate(from);k.setDate(k.getDate()+i);if(!q.wd||q.wd.indexOf(k.getDay())>=0)n++}
return Math.min(ERX,Math.max(0,n-1))}
function ertL(){return data.quests.filter(function(q){return !qDone(q)&&ertLv(q)>0}).map(function(q){return{q:q,L:ertLv(q)}}).sort(function(a,b){return b.L-a.L})}
/* Sandık aynı alışkanlıktan 14 günde bir çıkar, yoksa ertelemek kazançlı olurdu */
function ertRw(q,L){var g=Math.round((q.g||q.r)*(.4+.3*L)/5)*5,b=L>=ERX?"d":L>=6?"g":L>=3?"i":"",l=ertD().bx[q.id];if(b&&l&&l!==today()&&dayN(l,today())<14)b="";return{L:L,g:g,x:Math.round(g*.6),bx:b}}
function ertIt(q,L){var E=ERM[q.st],md=MOD[E.m],m=dyeM(md.m,E.c).slice(),h=md.h;
/* Tepesinde taşıdığı durmuş saat, büyüdükçe altın olur */
m.push([0,h+15,0,24,24,6,L>=6?"#ffd54a":"#d8cfc0",0,L>=6?"#ffb300":null],[0,h+15,3.6,18,18,1,"#fffaf0"],[0,h+18,4.6,2.4,9,1,"#2b2116"],[3,h+15,4.6,7,2.4,1,"#2b2116"]);
if(L>=6)[-1,1].forEach(function(s){m.push([s*md.d*.26,h-6,-4,7,26,7,"#2b2116"],[s*md.d*.26,h+9,-4,4,8,4,"#ff5a3d",0,"#ff5a3d"])});
return{id:"ert_"+q.st+(L>=6?"b":"a"),s:"mon",n:E.n,m:m}}
function ertPic(q,L,cls){var d=el("div","ertp"+(cls?" "+cls:"")),p=preview(ertIt(q,L));p.style.transform="scale("+(.55+.045*L).toFixed(2)+")";d.appendChild(p);return d}
EK.view.ert=function(v){var M=ertL(),n=C("ert");v.appendChild(phead("👹","Erteleme canavarları","Ertelediğin her görev bir canavara dönüşür ve her gün büyür. Görevi bitirince canavar düşer. Büyük canavar büyük ödül bırakır, ama en iyisi hiç doğmamasıdır.",String(n),"yenildi"));
if(!M.length){var e=el("div","erte");e.appendChild(el("span",null,"🕊️"));e.appendChild(el("b",null,"Diyar sakin"));e.appendChild(el("p",null,"Şu an ertelediğin bir görev yok. Son tarihi geçen ya da iki kez atlanan görevler burada canavara dönüşür."));v.appendChild(e);return}
M.forEach(function(o){var q=o.q,L=o.L,E=ERM[q.st],R=ertRw(q,L),c=el("div","ertc");c.style.setProperty("--ec",E.c);var top=el("div","ertt");top.appendChild(ertPic(q,L));var t=el("div");t.appendChild(el("small",null,"SEVİYE "+L+(L>=ERX?" · DAHA FAZLA BÜYÜYEMEZ":"")));t.appendChild(el("b",null,E.n));t.appendChild(el("em",null,"“"+E.t[(L+q.n.length)%E.t.length]+"”"));t.appendChild(ekBar(L/ERX,E.c));top.appendChild(t);c.appendChild(top);
var w=el("div","ertq");w.appendChild(el("b",null,ST[q.st].e+" "+q.n));w.appendChild(el("small",null,q.due?"Son tarih: "+fmtDue(q.due):(L+1)+" planlı gün atlandı"));c.appendChild(w);
var r=el("div","tags");r.appendChild(el("i","gd","🪙 "+R.g));r.appendChild(el("i","xp","+"+R.x+" XP"));if(R.bx)r.appendChild(el("i","rr",BOX[R.bx].e+" "+BOX[R.bx].n));c.appendChild(r);
var b=el("div","qwn");b.appendChild(ekBtn("","🎯 Odaklan","ertf",q.id));b.appendChild(ekBtn("p","⚔️ Yaptım, bitir","tog",q.id));c.appendChild(b);v.appendChild(c)})};
EK.act.ertf=function(v){focAsk(v);return true};
EK.menu.q=(EK.menu.q||[]).concat({v:"ert",e:"👹",n:"Erteleme"});
/* Görev ekranında kısa uyarı ve kartlarda canavar işareti */
ekOn("drawn",function(t,v){if(t!=="q")return;var M=ertL();if(!M.length)return;var b=el("button","ertw"),d=el("div"),A=v.querySelector(".qtl");b.type="button";b.dataset.a="tab";b.dataset.v="ert";b.appendChild(ertPic(M[0].q,M[0].L,"sm"));d.appendChild(el("b",null,M.length>1?M.length+" erteleme canavarı büyüyor":ERM[M[0].q.st].n+" büyüyor · Sv "+M[0].L));d.appendChild(el("small",null,"En büyüğü: "+M[0].q.n));b.appendChild(d);b.appendChild(el("em",null,"›"));if(A)A.after(b);else v.appendChild(b);
M.forEach(function(o){var c=v.querySelector('[data-id="'+o.q.id+'"]')||v.querySelector('.qlb[data-v="q:'+o.q.id+'"] .qlm');if(c&&!c.querySelector(".ertk"))c.appendChild(el("i","ertk","👹 Sv "+o.L))})});
ekOn("goal",function(L){var M=ertL()[0];if(M)L.push({e:"👹",t:ERM[M.q.st].n+" büyüyor: "+M.q.n,p:.8,go:"ert",w:.02*M.L})});
ekOn("done",function(q,got){if(!got)return;var L=ertLv(q);if(!L)return;var R=ertRw(q,L),D=ertD();data.gold+=R.g;data.xp+=R.x;inc("gold",R.g);inc("xp",R.x);inc("ert");data.days[today()]=(data.days[today()]||0)+R.x;if(R.bx){data.box=data.box||{};data.box[R.bx]=(data.box[R.bx]||0)+1;R.b0=D.bx[q.id]||"";D.bx[q.id]=today()}got.em=R;addLog("👹 "+ERM[q.st].n+" (Sv "+L+") yenildi: "+q.n);popQ.unshift(function(){ertWin(q,R)})});
/* Geri alma: canavar ödülü de döner. Harcandıysa geri alınamaz */
ekOn("undo",function(q){var g=q.got||{},R=g.em;if(!R)return;if(data.gold<R.g+(g.g||0)||data.en<(g.e||0)||R.bx&&!((data.box||{})[R.bx]>0)){toast("Canavar ödülünü harcadığın için geri alınamıyor");return false}data.gold-=R.g;data.xp=Math.max(0,data.xp-R.x);inc("gold",-R.g);inc("xp",-R.x);inc("ert",-1);data.days[q.d]=(data.days[q.d]||0)-R.x;if(R.bx){data.box[R.bx]--;if(R.b0)ertD().bx[q.id]=R.b0;else delete ertD().bx[q.id]}});
function ertWin(q,R){var E=ERM[q.st],o=el("div","rwo ertx");o.appendChild(el("h2",null,E.n+" karşında!"));o.appendChild(ertPic(q,R.L,"big"));o.appendChild(el("small","rwh","“"+q.n+"” bitti, artık tutunacak yeri yok"));document.body.appendChild(o);sfx("skill");[500,900,1300].forEach(function(t){setTimeout(function(){o.classList.remove("hit");void o.offsetWidth;o.classList.add("hit");sfx(t>1200?"crit":"hit");try{navigator.vibrate&&navigator.vibrate(20)}catch(e){}},t)});
setTimeout(function(){o.classList.add("dead")},1500);setTimeout(function(){o.remove();var L=[{e:"🪙",t:R.g+" altın",r:1},{e:"⭐",t:"+"+R.x+" XP",r:1}];if(R.bx)L.push({e:BOX[R.bx].e,t:BOX[R.bx].n,r:BOXK.indexOf(R.bx)+1});rwShow("👹 "+E.n+" yenildi!",L,null,R.L>=6?3:2)},2200)}
[[1,"Artık yarın yok",40],[10,"Canavar avcısı",150],[50,"Ertelemenin kâbusu",600]].forEach(function(q){ekAch("ert_"+q[0],"Görev","👹",q[1],q[0]+" erteleme canavarı yen",function(){return C("ert")},q[0],q[2])});
LES.ert={e:"👹",n:"Erteleme canavarları",d:"Ertelediğin görev büyür, bitirince düşer",s:[{on:"tab:ert",at:vq(".ertc"),h:"Ertelediğin görev burada",p:["Son tarihi geçen ya da üst üste atladığın görev bir canavara dönüşür. Her gün bir seviye büyür.","Gerçek görevi bitirince canavar düşer. 3. seviyeden sonra sandık da bırakır."]}]};
