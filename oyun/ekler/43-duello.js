/* ---- 43. Görev düellosu ve birlikte oynamanın ortak parçaları. Sunucu: oyun_birlik (sunucu/07-birlik.sql) ----
   Düello, lonca (46) ve usta-çırak (47) tek cevapta gelir: ON.bl = {day, week, du: [düello], us: [bağ], ln: lonca ya da null}.
   Her istek son 9 günün ödüllü görev sayısını da yollar (data.dc). data.blp: internet kopunca yeniden denenecek istekler.
   Düello 7 gün sürer, iki oyuncunun aynı günleri sayılır. Ödül telefonda bir kez alınır: data.dl = {düello: 1} ---- */
Object.assign(ONE,{E_TWICE:"Bununla zaten bir bağın ya da isteğin var",E_DUELS:"Aynı anda en çok 3 düello olur",E_LEVEL:"Seviye şartı tutmuyor",E_GUILD:"Zaten bir loncadasın",E_TAKEN:"Bu ad alınmış, başka bir ad dene",E_FULL:"Bu lonca dolu",E_ROLE:"Buna yetkin yok",E_STOCK:"Depoda bu kadarı için yer ya da malzeme yok",E_TAKE:"Depodan günde en çok 20 malzeme alabilirsin",E_TODAY:"Bugünlük hakkın bitti"});
function blDays(){var d=new Date(),o={},i,k,c;for(i=0;i<9;i++){k=dkey(d);c=data.dc&&data.dc[k];if(!i||c)o[k]=Math.max(0,c?c.q:0);d.setDate(d.getDate()-1)}return o}
function blRpc(tur,b){b=Object.assign({d:blDays()},b||{});return onRpc("oyun_birlik",{tur:tur,b:b}).then(function(r){ON.dt=r.now-Date.now();ON.bl=r;ON.blAt=Date.now();ON.blE="";if(typeof lgSync==="function")lgSync(r);navDots();return r})}
/* Düğmeden gelen istek: sonuç ekrana yansır, hata söylenir */
function blDo(tur,b,ok){if(ON.blB)return;ON.blB=1;blRpc(tur,b).then(function(r){ON.blB=0;if(ok)ok(r);onDraw()},function(e){ON.blB=0;onTell(e);onDraw()})}
function blSoon(n){clearTimeout(ON.blT);ON.blT=setTimeout(function(){if(ONS.u&&onD().ok&&!document.hidden)blFlush().then(function(){return blRpc("durum")}).then(onDraw,function(){})},n)}
/* Yarım kalan istekler sırayla gider. Sunucu reddederse x.i malzemesi geri verilir */
function blPush(tur,b,i,end){data.blp=(data.blp||[]).concat({t:tur,b:b,i:i||null});save();return blFlush(end)}
function blFlush(end){var L=data.blp||[];if(!L.length||ON.blF)return Promise.resolve();ON.blF=1;var x=L[0];function nx(){ON.blF=0;data.blp=(data.blp||[]).filter(function(q){return q!==x});save()}return blRpc(x.t,x.b).then(function(r){nx();if(end)end(r);onDraw();return blFlush()},function(e){if(!e){ON.blF=0;toast("📡 Bağlantı koptu, işlem internet gelince tamamlanacak");return}nx();if(x.i){onAdd(x.i,1);save()}onTell(e);onDraw();return blFlush()})}
function blLeft(ms){var x=ms-Date.now()-(ON.dt||0);return x>172800000?Math.ceil(x/86400000)+" gün":left(x)}
/* Ekranların ortak başı: çevrim içi değilse ya da bilgi gelmediyse true */
function blWait(v){if(onGate(v))return true;if(Date.now()-(ON.blAt||0)>8000&&!ON.blQ){ON.blQ=1;ON.blAt=Date.now();blFlush().then(function(){return blRpc("durum")}).then(function(){ON.blQ=0;onDraw()},function(e){ON.blQ=0;ON.blE=e||"net";onDraw()})}if(ON.bl)return false;v.appendChild(el("div","qempty",ON.blE?"📡 Sunucuya ulaşılamadı. Birazdan yeniden dene.":"Yükleniyor…"));return true}
var arkSync43=arkSync;arkSync=function(r){arkSync43(r);if(Date.now()-(ON.blAt||0)>240000||(data.blp||[]).length)blSoon(500)};
ekOn("done",function(){if(ON.bl&&(ON.bl.du.length||ON.bl.ln||ON.bl.us.length))blSoon(4000)});
/* Lonca deposundan ve ustadan gelenler kendi başlığıyla açılır */
var onBox43=onBox;onBox=function(L){var D=onD(),ids=[],by={};L.forEach(function(q){if(q.why!=="usta"&&q.why!=="lonca")return;if(D.got.indexOf(q.id)<0){if(q.item&&!onIn(q.item))return;var k=q.why+"|"+(q.who||""),W=by[k]=by[k]||[];if(q.gold){data.gold+=q.gold;inc("gold",q.gold);W.push({e:"🪙",t:"+"+q.gold+" altın",r:1})}if(q.item){var I0=onIt(q.item.id);W.push({e:I0.e,t:onNm(q.item),r:I0.r})}D.got.push(q.id)}ids.push(q.id)});onBox43(L.filter(function(q){return q.why!=="usta"&&q.why!=="lonca"}));if(!ids.length)return;
for(var k in by){var p=k.split("|");addLog(p[0]==="usta"?"🎓 Ustan "+p[1]+" yardım yolladı":"🏰 Lonca deposundan malzeme geldi");pushRw(p[0]==="usta"?"🎓 Ustan "+p[1]+" yardım yolladı":"🏰 Depodan aldıkların",by[k],2)}D.got=D.got.slice(-400);save();drawHero();onRpc("oyun_yap",{op:onId(),tur:"got",b:{ids:ids}}).catch(function(){})};
/* Arkadaşlarından birini seçtirir. no: gösterilmeyecek kimlikler */
function blPick(ic,h,t,no,f){onRpc("oyun_dost",{tur:"liste",b:{}}).then(function(R){var L=R.list.filter(function(p){return no.indexOf(p.id)<0}),o=sheet(ic,h,L.length?t:R.list.length?"Uygun arkadaşın kalmadı.":"Önce bir arkadaş ekle."),g=el("div","onb arkl");L.forEach(function(p){g.appendChild(onB("big",(p.on?"🟢 ":"")+p.name+" · Sv "+p.lv,function(){o.cl();f(p)}))});if(!R.list.length)g.appendChild(onB("p big","➕ Arkadaş ekle",function(){o.cl();goTab("ark")}));g.appendChild(onB("big","Vazgeç",o.cl));o.bx.appendChild(g)},onTell)}

/* ---- Düello ---- */
var DLQ=5;
function dlRw(d){var ok=d.q>=DLQ;return d.res>0?ok?{g:300,bx:"g"}:{g:100}:d.res===0?ok?{g:200,bx:"i"}:{g:50}:ok?{g:120,bx:"w"}:null}
function dlRdy(){return ON.bl?ON.bl.du.filter(function(d){return d.st===2&&!(data.dl&&data.dl[d.id])&&dlRw(d)}):[]}
function dlAsk(){return ON.bl?ON.bl.du.filter(function(d){return d.st===0&&!d.mine}):[]}
function dlCard(d){var c=el("div","dlc"+(d.st===2?" end":"")),g=el("div","dlv"),mx=Math.max(1,d.q,d.oq);[[onD().id,"Sen",d.q,"#3f9a4a"],[d.o.id,d.o.name,d.oq,"#c4453a"]].forEach(function(q,i){var s=el("div");s.appendChild(yzId(q[0],58));s.appendChild(el("b",null,q[1]));s.appendChild(el("em",null,String(q[2])));s.appendChild(ekBar(q[2]/mx,q[3]));g.appendChild(s);if(!i)g.appendChild(el("i",null,"⚔️"))});c.appendChild(g);
c.appendChild(el("small",null,d.st===2?d.res>0?"🏆 Kazandın":d.res<0?d.o.name+" kazandı":"🤝 Berabere":d.ends<=Date.now()+(ON.dt||0)?"⏳ Son sayımlar bekleniyor":(d.q>d.oq?"Öndesin":d.q<d.oq?d.oq-d.q+" görev geridesin":"Başa baş")+" · ⏳ "+blLeft(d.ends)));return c}
EK.view.dlo=function(v){v.appendChild(phead("🤺","Düellolar","Bir arkadaşını 7 günlük düelloya çağır. Kabul ettiği gün başlar, ödül veren görevlerin sayılır, günde en çok 20. Çok görev bitiren altın sandık ve 300 altın alır. En az 5 görev bitiren kaybetse de tahta sandık alır. Aynı anda en çok 3 düello olur."));if(blWait(v))return;var R=ON.bl,A=R.du.filter(function(d){return d.st===1}),W=dlRdy(),I=dlAsk(),O=R.du.filter(function(d){return d.st===0&&d.mine}),E=R.du.filter(function(d){return d.st===2&&W.indexOf(d)<0});
W.forEach(function(d){var c=dlCard(d);c.appendChild(ekBtn("p","🎁 Ödülü al","dlg",d.id));v.appendChild(c)});
I.forEach(function(d){v.appendChild(arkRow(d.o,"Seni 7 günlük düelloya çağırıyor",[onB("","✕",function(){blDo("d_cevap",{id:d.id,ok:0})}),onB("p","Kabul et",function(){blDo("d_cevap",{id:d.id,ok:1},function(){sfx("equip");inc("dl");toast("⚔️ Düello başladı")})})]))});
A.forEach(function(d){v.appendChild(dlCard(d))});O.forEach(function(d){v.appendChild(arkRow(d.o,"Cevabı bekleniyor",[onB("","Geri çek",function(){blDo("d_geri",{id:d.id})})]))});
if(!A.length&&!I.length&&!O.length&&!W.length)v.appendChild(el("div","qempty","🤺 Şu an düellon yok. Bir arkadaşını çağır, 7 gün boyunca kim daha çok görev bitirecek görün."));
if(A.length+O.length<3)v.appendChild(onB("p big","⚔️ Düelloya çağır",function(){var no=A.concat(O,I).map(function(d){return d.o.id});blPick("⚔️","Kimi çağırıyorsun?","Kabul ettiği gün başlar, 7 gün sürer.",no,function(p){dlGo(p.id)})}));
if(E.length){v.appendChild(el("div","sec2","Biten düellolar"));E.slice(0,8).forEach(function(d){v.appendChild(dnRow(d.res>0?"🏆":d.res<0?"💔":"🤝",d.o.name,(d.res>0?"Kazandın":d.res<0?"Kaybettin":"Berabere")+" · "+d.q+" - "+d.oq))})}};
function dlGo(who){blDo("d_cagir",{id:onId(),who:who},function(){sfx("tap");toast("⚔️ Çağrı gönderildi, 3 gün içinde kabul edebilir")})}
EK.act.dlg=function(id){var d=dlRdy().filter(function(q){return q.id===id})[0];if(!d)return true;data.dl=data.dl||{};data.dl[id]=1;var K=Object.keys(data.dl);if(K.length>60)delete data.dl[K[0]];if(d.res>0)inc("dlw");if(d.mine)inc("dl");addLog("🤺 "+d.o.name+" ile düello bitti: "+d.q+" - "+d.oq);dnGive(d.res>0?"🏆 Düelloyu kazandın!":d.res===0?"🤝 Düello berabere":"🤺 Düello bitti",dlRw(d),d.res>0?3:1);navDots();return true};
/* Oyuncu kartında çağırma düğmesi */
var arkWho43=arkWho;arkWho=function(p,ad){if(p.ark===3&&!p.blk)ad("big","⚔️ Görev düellosuna çağır",function(){dlGo(p.id);goTab("dlo")});arkWho43(p,ad)};
if(ONS.u){EK.menu.q=(EK.menu.q||[]).concat({v:"dlo",e:"🤺",n:"Düellolar"});SEC.ark=[["👥","Arkadaş listesi",["ark"]],["🤺","Düellolar",["dlo"]]];SVT.push("dlo");
[[1,"Meydan okuyan",80],[10,"Düello ustası",900],[40,"Yenilmez irade",3000]].forEach(function(q){ekAch("dlw_"+q[0],"Koleksiyon","🤺",q[1],q[0]+" görev düellosu kazan",function(){return C("dlw")},q[0],q[2])})}
EK.dot.dlo=function(){return dlRdy().length+dlAsk().length>0};
ekOn("note",function(add){if(dlRdy().length)add("dlo","🤺","Düello ödülün hazır","Al","dlo");else if(dlAsk().length)add("dlo","🤺",dlAsk()[0].o.name+" seni düelloya çağırıyor","Bak","dlo")});
LES.dlo={e:"🤺",n:"Görev düellosu",d:"Arkadaşınla 7 günlük yarış",s:[{on:"tab:dlo",h:"Kim daha çok görev bitirecek?",p:["Bir arkadaşını çağır. Kabul ettiği gün başlar ve 7 gün sürer.","Yalnızca ödül veren gerçek görevler sayılır."]}]};
if(typeof ARAK==="object"&&ARAK)ARAK.dlo="düello yarış arkadaş meydan okuma";
