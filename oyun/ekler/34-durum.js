/* ---- 34. Durum etkileri: zehir, felç, şaşkınlık, kanama. İki taraf da etkilenir. Ayrıca kahramanın ve canavarların toplam gücü.
   Nadir ve üstü silahlar vuruşta etki bırakır, diğer parçalar tek bir etkiye direnç verir. Hangi eşyada ne olduğu kimlikten hesaplanır:
   kayda ve sunucuya bir şey yazılmaz, başka oyuncunun eşyasında da aynı görünür.
   Canavarda st = {a: bıraktığı etki, c: ihtimal, w: duyarlı olduğu, i: etkilenmediği, r: dirençler}.
   Sıra kaçırma tur başında belirlenir (drRoll), böylece hamlenin görüntüsü de ona uyar. simFight aynı kuralları uygular. ---- */
var DRM={zeh:{n:"Zehir",e:"☠️",c:"#8dff5a",v:"Zehirlendi",me:"Zehirlendin",d:"4 tur boyunca her tur can götürür."},
kan:{n:"Kanama",e:"🩸",c:"#ff5a6a",v:"Kanıyor",me:"Kanıyorsun",d:"3 tur can götürür. Üst üste en çok 3 kez birikir, her birikmede daha çok acıtır."},
flc:{n:"Felç",e:"⛓️",c:"#ffe066",v:"Felç oldu",me:"Felç oldun",d:"2 tur sürer. Her tur yarı ihtimalle hamle yapılamaz."},
sas:{n:"Şaşkınlık",e:"😵",c:"#e0a0ff",v:"Şaşırdı",me:"Şaşırdın",d:"2 tur sürer. Her tur %40 ihtimalle kendine vurur, canavarlar yanındakine de vurabilir."}},
DRK=["zeh","kan","flc","sas"],DRC=[0,.08,.11,.14,.17],DRR=[0,.08,.12,.16,.2],DRP={flc:.5,sas:.4},DRX=.6,
/* Silahın etkisi türünden gelir, buradakiler kendine özgüdür. İkinci etki efsanevi ve eşsizlerde */
DRW={w3:"sas",w6:"sas flc",n7:"flc",n3:"kan",b2:"kan zeh",xw:"flc kan",xl:"kan flc",zs:"zeh kan",b6:"sas kan",lg1:"kan sas",lg2:"sas zeh",lg3:"zeh flc",lg4:"sas zeh",lg5:"kan zeh",d3we:"sas kan",d4we:"kan flc",rw0:"zeh",rw1:"zeh",rw2:"sas",rw3:"flc sas",rw4:"sas kan",rw5:"kan sas",rw6:"kan zeh",q8:"sas",q20:"zeh",q26:"kan flc",q32:"flc kan",q38:"kan flc",u9:"kan",u15:"zeh",u27:"kan sas",u33:"zeh flc",v18:"flc",v30:"sas",v5:"sas",v7:"flc",v9:"sas flc",v36:"kan sas",v42:"sas zeh",v48:"zeh kan",v54:"zeh sas",k6:"sas"};
function drPk(k,t){return seedR("durum "+k+t)()}
/* Eşyanın özelliği: {a: [[etki, ihtimal]], r: [etki, direnç]} */
function drIt(i,u){if(!i||!i.r||i.s==="pet"||!SL[i.s])return null;if(i._dr===undefined){var o={};if(i.s==="weapon"){var L=(DRW[i.id]||(i.cl&&i.cl.indexOf("okc")>=0?"zeh":"kan")).split(" ");if(i.r<3)L.length=1;o.a=L.map(function(k,j){return[k,DRC[i.r]*(j?.6:1)]})}else o.r=[DRK[Math.floor(drPk(i.id,i.s)*4)],DRR[i.r]];Object.defineProperty(i,"_dr",{value:o})}
return i._dr}
/* Kuşanılanların toplamı. Her yükseltme silahın ihtimaline 1 puan ekler. L = [[eşya, yükseltme]] */
function drSum(L){var S={a:{},r:{}};L.forEach(function(q){var o=drIt(q[0]),u=q[1]||0;if(!o)return;if(o.a)o.a.forEach(function(x){S.a[x[0]]=(S.a[x[0]]||0)+x[1]+u*.01});else S.r[o.r[0]]=Math.min(DRX,(S.r[o.r[0]]||0)+o.r[1]+u*.01)});return S}
function drMe(){var L=[];for(var s in data.eq)if(s!=="pet"&&data.eq[s]){var i=B(data.eq[s]);if(i)L.push([i,upLv(i.id)])}return drSum(L)}
/* eqScore için: simFight denemelerinde %14 ihtimal yaklaşık %2,5 güce denk geldi */
function drVal(){var S=drMe(),v=1,k;for(k in S.a)v+=.17*S.a[k];for(k in S.r)v+=.03*S.r[k];return v}
/* Arena rakibi: kendi eşyalarının etkisi ve direnci */
function drFt(f){var L=[];for(var k in f.i)L.push([B(f.i[k].id),f.i[k].u]);var S=drSum(L);return{l:S.a,r:S.r}}

/* ---- Canavarların etkileri ve duyarlılıkları: [bıraktığı, ihtimal, duyarlı, etkilenmez] ---- */
function drSt(q){return{a:q[0],c:q[1],w:q[2],i:q[3]}}
[["zeh",.12,"zeh",""],["kan",.18,"kan",""],["kan",.13,"sas","kan"],["sas",.14,"sas",""],["flc",.13,"sas","kan"],["kan",.14,"zeh",""],["zeh",.14,"flc","zeh"],["kan",.14,"sas",""],["zeh",.2,"flc","zeh"],
["zeh",.16,"kan",""],["sas",.14,"sas","kan"],["flc",.14,"sas","zeh"],["kan",.16,"kan",""],["sas",.16,"flc","zeh"],["sas",.14,"flc","zeh"],["flc",.14,"sas","kan"]].forEach(function(q,i){if(MON[i])MON[i].st=drSt(q)});
[["sas",.16,"sas","zeh"],["kan",.16,"kan",""],["flc",.16,"kan",""],["sas",.16,"zeh","kan"]].forEach(function(q,i){if(BOSS[i])BOSS[i].st=drSt(q)});
[["sas",.15,"zeh",""],["kan",.15,"flc",""],["sas",.15,"kan",""],["flc",.15,"sas",""],["sas",.15,"zeh","kan"]].forEach(function(q,i){if(DNG[i])DNG[i].st=drSt(q)});
(function(T){AVB.forEach(function(b){if(T[b.id])b.st=drSt(T[b.id])})})({tavsan:["sas",.1,"kan",""],domuz:["kan",.14,"kan",""],keci:["sas",.14,"zeh",""],tilki:["kan",.14,"sas",""],geyik:["sas",.14,"kan",""],yilan:["zeh",.24,"flc","zeh"],ayi:["kan",.18,"zeh",""],timsah:["kan",.2,"flc",""],leopar:["kan",.2,"kan",""],grifon:["kan",.16,"zeh",""],akkurt:["flc",.16,"kan",""],hidra:["zeh",.22,"kan","zeh"],anka:["sas",.16,"sas","zeh"]});
AVS.mine.st=drSt(["flc",.14,"sas","kan"]);AVS.wood.st=drSt(["sas",.14,"zeh","kan"]);AVS.leather.st=drSt(["kan",.18,"kan",""]);AVS.herb.st=drSt(["zeh",.2,"kan","zeh"]);

/* Etkinin tutma ihtimali. Patronlar sıra kaçırtan etkilere yarı yarıya dirençlidir */
function drCh(k,c,st,big){if(st){if(st.i===k)return 0;if(st.w===k)c*=1.5;if(st.r&&st.r[k])c*=1-st.r[k]}return big&&DRP[k]?c*.5:c}
/* Kahramandan canavara */
function drPut(m,k){var h=m.hm;if(k==="zeh")m.poi={n:4,d:Math.max(3.2*h,m.poi?m.poi.d:0)};else if(k==="kan"){var s=Math.min(3,(m.kan?m.kan.s:0)+1);m.kan={n:3,s:s,d:2*h*s}}else m[k]=2;popMon(m,DRM[k].e+" "+DRM[k].v,false,DRM[k].c)}
function drHit(m){var b=battle;if(!b||m.dead||m.gob!==undefined)return;if(!b.dr)b.dr=drMe();for(var k in b.dr.a)if(!m[k]||k==="kan")if(Math.random()<drCh(k,b.dr.a[k],m.M&&m.M.st,m.gd||m.pt))drPut(m,k)}
var elHit34=elHit;elHit=function(m){elHit34(m);drHit(m)};
/* Canavardan kahramana. İlk iki katta ve eğitimde yok. Sıra kaçırtan etki bitince 2 tur yeniden tutmaz */
function drBite(m){var b=battle,st=m.M&&m.M.st;if(!st||TUT||b.end||b.floor&&b.floor<3)return;if(!b.dr)b.dr=drMe();var L=st.l||{};if(st.a){L={};L[st.a]=st.c}var H=b.hs=b.hs||{b:0,q:0,f:0},n=Math.pow(Math.max(1,b.mons.length),-.85);
for(var k in L){if(DRP[k]&&(H.flc||H.sas||H.im))continue;if(Math.random()>=L[k]*n*(1-(b.dr.r[k]||0)))continue;if(k==="zeh")H.q=Math.max(H.q,4);else if(k==="kan"){H.kan=3;H.ks=Math.min(3,(H.ks||0)+1)}else H[k]=2;popHero(DRM[k].e+" "+DRM[k].me,"");sfx("skill");break}}
/* Tur başı: kim sırasını kaçıracak */
function drTurn(o){var r="";["flc","sas"].forEach(function(k){if(o[k]>0){o[k]--;if(!r&&Math.random()<DRP[k])r=k}});return r}
function drRoll(b){var H=b.hs;if(H){if(H.im)H.im--;var had=H.flc||H.sas;H.off=drTurn(H);if(had&&!H.flc&&!H.sas)H.im=2}b.mons.forEach(function(m){if(!m.dead)m.off=drTurn(m)})}
function drOff(b){return !!(b.hs&&(b.hs.f||b.hs.off))}
/* Kahramanın sırası: kanama işler, felç ya da şaşkınlık varsa hamle gider. true = hamle yok */
function drHero(now){var b=battle,H=b.hs,o;if(H.kan>0){H.kan--;popHero("🩸","");hurtHero(b.maxH*.016*H.ks,now);if(!H.kan)H.ks=0;if(b.end)return true}o=H.off;H.off="";if(!o||H.f)return false;if(o==="flc")popHero("⛓️ Felç, hamle yapamadın","sk");else{popHero("😵 Şaşkınlıkla kendine vurdun","sk");hurtHero(b.maxH*.05,now)}return true}
var monAct34=monAct;monAct=function(m,now,par){var b=battle;if(m.dead||m.gob!==undefined||m.stun>0)return monAct34(m,now,par);var o=m.off;m.off="";
if(o==="flc"){popMon(m,"⛓️ Felç",false,DRM.flc.c);hpSet(false);return}
if(o==="sas"){var A=alive(),t=A[Math.floor(Math.random()*A.length)];popMon(m,"😵 Şaşkın",false,DRM.sas.c);hitMon(t,9*t.hm,now,false,DRM.sas.c);hpSet(false);return}
var f=b.fh;b.fh=0;monAct34(m,now,par);if(b.fh){if(!par)drBite(m);hpSet(false)}else b.fh=f};
/* Simgeler: fxHud çağırır */
function drHud(o,k){return DRK.map(function(x){return x==="zeh"?"":x==="kan"?(o.kan?"🩸"+(k?o.kan:o.kan.n):""):o[x]>0||o.off===x?DRM[x].e:""}).filter(Boolean)}

/* ---- Görünüm: eşya ve canavar bilgisi ---- */
function drPc(x){return(EN?"":"%")+Math.round(x*100)+(EN?"%":"")}
function drEl(i){var d=el("div","drl"),o=drIt(i),u=o&&data.owned.indexOf(i.id)>=0?upLv(i.id):0;if(!o)return d;(o.a||[o.r]).forEach(function(q){var s=el("span",null,DRM[q[0]].e+" "+DRM[q[0]].n+(o.a?" ":" direnci ")+drPc(q[1]+u*.01));s.style.setProperty("--c",DRM[q[0]].c);d.appendChild(s)});return d}
/* sm: dar yerde yalnızca simge */
function drMonEl(st,sm){var d=el("div","drm"),k;if(!st)return d;if(sm){d.appendChild(el("small",null,"Bırakır "+DRM[st.a].e));d.appendChild(el("small","y","Duyarlı "+DRM[st.w].e));if(st.i)d.appendChild(el("small","n","İşlemez "+DRM[st.i].e));return d}k=st.a;if(k)d.appendChild(el("small",null,DRM[k].e+" "+DRM[k].n+" bırakır"));if(st.w)d.appendChild(el("small","y","▲ "+DRM[st.w].n+" duyarlılığı"));if(st.i)d.appendChild(el("small","n","✕ "+DRM[st.i].n+" işlemez"));return d}
bagTip=(function(f){return function(i){var d=f(i),q=d.querySelector(".ireq");if(q)q.after(drEl(i));return d}})(bagTip);
tipHtml=(function(f){return function(i){var d=f(i),q=d.querySelector(".ireq");if(q)q.after(drEl(i));return d}})(tipHtml);
onTip=(function(f){return function(s,m){var d=f(s,m),q=d.querySelector(".ireq"),i=q&&B(s.id);if(i)q.after(drEl(i));return d}})(onTip);
itemCard=(function(f){return function(i,m){var c=f(i,m),q=c.querySelector(".ireq");if(q)q.after(drEl(i));return c}})(itemCard);
shopCard=(function(f){return function(i){var c=f(i),q=c.querySelector(".ireq");if(q)q.after(drEl(i));return c}})(shopCard);
/* Bütün etkilerin açıklaması ve kahramanın kendi değerleri */
function drShow(){var S=drMe(),o=sheet("","Durum etkileri","Silahların düşmana, canavarlar sana etki bırakabilir. Kask, zırh, kalkan, pelerin ve kanat direnç verir."),g=el("div","drs");DRK.forEach(function(k){var D=DRM[k],r=el("div"),t=el("div"),z=el("div","drl");r.style.setProperty("--c",D.c);r.appendChild(el("span",null,D.e));t.appendChild(el("b",null,D.n));t.appendChild(el("small",null,D.d));z.appendChild(el("span",null,"⚔️ Bırakma "+drPc(S.a[k]||0)));z.appendChild(el("span",null,"🛡️ Direnç "+drPc(S.r[k]||0)));t.appendChild(z);r.appendChild(t);g.appendChild(r)});o.bx.appendChild(g);var b=ekBtn("big p","Tamam");b.onclick=o.cl;o.bx.appendChild(b)}
EK.act.drs=function(){drShow();return true};
function drBtn(){return ekBtn("drb","☠️ Durum etkileri ve dirençlerin","drs")}
var drawZd34=drawZd;drawZd=function(v){drawZd34(v);var c=v.querySelector(".flmons");if(c)c.after(drBtn())};
var drawBoss34=drawBoss;drawBoss=function(v){drawBoss34(v);var c=v.querySelector(".patx")||v.lastChild;if(c){c.after(drMonEl(curBoss().st));c.nextSibling.after(drBtn())}};
var avCard34=avCard;avCard=function(q,i){var c=avCard34(q,i),A=avB(q.b),t=c.querySelector(".avt");if(!q.cl){var s=t.querySelector("small");s.textContent+=" · ⚡ "+Math.round(heroPow(A.w)*AVF[q.t])}t.appendChild(drMonEl(A.st));return c};

/* ---- Toplam güç ---- */
/* Canavar sürüsünün gücü "Katın gücü" ile aynı hesap: en güçlüsü, sayıları arttıkça büyür */
function gcMon(b){var A=alive();return A.length?Math.round(Math.max.apply(null,A.map(function(m){return m.p||b.M.p}))*Math.pow(A.length,.3)):0}
function gcSet(){var b=battle;if(!b)return;["H","M"].forEach(function(s){var d=$("bp"+s);if(!d){d=el("div","bpw");d.id="bp"+s;$("bg"+s).parentNode.after(d)}});if(b.pw0===undefined)b.pw0=Math.round(heroPow());var gob=b.mons.length&&b.mons[0].gob!==undefined,m=gob?0:gcMon(b),M=$("bpM");$("bpH").textContent="⚡ Güç "+b.pw0;if(m||gob)M.textContent=gob?"":"⚡ Güç "+m;M.className="bpw"+(m>b.pw0*1.1?" hi":m<b.pw0*.9?" lo":"")}
var hpSet34=hpSet;hpSet=function(i){hpSet34(i);gcSet()};
var drawHero34=drawHero;drawHero=function(){drawHero34();var d=el("div","sti pwr");d.style.setProperty("--c","#ffd86b");d.title="Toplam güç";d.appendChild(el("span","ic","⚡"));var t=el("span","tx");t.appendChild(el("span","nm","Toplam"));t.appendChild(el("span","vl",String(Math.round(heroPow()))));d.appendChild(t);$("stats").appendChild(d)};
if(typeof ARAK==="object"&&ARAK)ARAK.zd+=" zehir felç şaşkınlık kanama direnç durum etkisi";
