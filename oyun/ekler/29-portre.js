/* ---- 29. Portre ve unvan. Portre, kahramanın modelinden bir kez çizilen küçük resimdir; sonra yalnızca resim gösterilir.
   data.por = {b: arka plan, c: çerçeve, x: yüz ifadesi, h: 1 miğfersiz}, data.ttl = unvan (TTL), data.tts = görülen unvanlar.
   Başkalarına arenadaki savaş özetiyle gider: f.t unvanın kimliği, f.pr portre seçimi. Sunucu: sunucu/04-portre.sql.
   yzEl(f, px) özetten portre · yzId(oyuncu, px) portreyi kendisi getirir · yzTtlN(f) unvanın adı · yzTtlEl(f), yzTtlId(oyuncu) unvan yazısı.
   f, sunucudan geldiği hâliyle verilir: ftRead unvanı ve portreyi atar ---- */
var YZB=[["Gece","#6a4fc0","#1b1238"],["Gün batımı","#ffb066","#a8385a"],["Orman","#7fc36a","#1d4a33"],["Deniz","#7fd4ff","#1b4f8f"],["Kor","#ff8a4a","#5a1414"],["Altın","#ffe9a0","#a8741a"],["Buz","#eefaff","#7fa8c8"],["Gül","#ffc4dc","#a04a7c"]],
YZC=[["Ahşap","",function(){return true}],["Demir","5. seviyeye ulaş",function(){return lvlInfo(data.xp).l>=5}],["Gümüş","10. seviyeye ulaş",function(){return lvlInfo(data.xp).l>=10}],["Altın","20. seviyeye ulaş",function(){return lvlInfo(data.xp).l>=20}],["Zümrüt","30 günlük seriye ulaş",function(){return recD().st>=30}],["Yakut","Arenada 25 dövüş kazan",function(){return C("arw")>=25}],["Elmas","40. seviyeye ulaş",function(){return lvlInfo(data.xp).l>=40}],["Efsane","500 görev bitir",function(){return C("q")>=500}]],
YZX=["Sakin","Neşeli","Kararlı","Şaşkın","Göz kırpan"];
/* Yeni unvanlar: [kimlik, ad, koşul, açık mı]. Kimlik yayınlandıktan sonra değişmez */
TTL.unshift(["cay","Çaylak","Herkese açık",function(){return true}],["gez","Gezgin","Herkese açık",function(){return true}],["hay","Hayalperest","Herkese açık",function(){return true}],["nes","Neşe Kaynağı","Herkese açık",function(){return true}],["ses","Sessiz Gölge","Herkese açık",function(){return true}],["yal","Yalnız Kurt","Herkese açık",function(){return true}]);
TTL.push(["yil","Yükselen Yıldız","10. seviyeye ulaş",function(){return lvlInfo(data.xp).l>=10}],["sov","Şövalye","20. seviyeye ulaş",function(){return lvlInfo(data.xp).l>=20}],["kom2","Komutan","35. seviyeye ulaş",function(){return lvlInfo(data.xp).l>=35}],["yas","Yaşayan Efsane","50. seviyeye ulaş",function(){return lvlInfo(data.xp).l>=50}],
["csav","Kılıç Ustası","Savaşçı rütbeni iki kez yükselt",function(){return clsR("sav")>=2}],["cbuy","Büyük Büyücü","Büyücü rütbeni iki kez yükselt",function(){return clsR("buy")>=2}],["cokc","Keskin Nişancı","Okçu rütbeni iki kez yükselt",function(){return clsR("okc")>=2}],["csif","Şifalı El","Şifacı rütbeni iki kez yükselt",function(){return clsR("sif")>=2}],
["gla","Gladyatör","Arenada 25 dövüş kazan",function(){return C("arw")>=25}],["kra","Arenanın Hükümdarı","Arenada Efsane ligine yüksel",function(){return(data.arb||0)>=4}],["dev","Dev Deviren","5 dünya canavarı devrilirken orada ol",function(){return C("dunk")>=5}],["sur","Köyün Kalkanı","Köy savunmasında 20. bölümü geç",function(){return !!data.sv&&data.sv.s>=20}],["avc","Usta Avcı","100 hayvan avla",function(){return C("avk")>=100}],["tuc","Tüccar","25 online alışveriş, teklif ya da takas yap",function(){return C("onb")>=25}],["sad","Sadık Dost","10 görevini bir arkadaşın onaylasın",function(){return C("ark")>=10}]);
/* Unvanın rengi, zorluğuna göre: 0 herkese açık ... 4 efsane */
var YZR={cay:0,gez:0,hay:0,nes:0,ses:0,yal:0,dem:3,efs:4,ejd:2,pat:2,zen:2,muh:2,isb:3,kal:2,yen:3,sov:2,kom2:3,yas:4,csav:2,cbuy:2,cokc:2,csif:2,gla:3,kra:4,dev:3,sur:3,avc:2},YZRC=["#ffffff","#9fe3ff","#dcb4ff","#ffd86b","#ff9ec0"];
function yzT(id){return typeof id==="string"?TTL.filter(function(q){return q[0]===id})[0]:undefined}
function yzTtlN(f){var q=yzT(f&&f.t);return q?q[1]:""}
function yzTtlSet(e,f){var q=yzT(f&&f.t);e.hidden=!q;e.textContent=q?q[1]:"";if(q)e.style.setProperty("--tc",YZRC[yzRk(q[0])]);return e}
function yzRk(id){return Object.prototype.hasOwnProperty.call(YZR,id)?YZR[id]:1}
function yzTtlEl(f){return yzTtlSet(el("small","yzt"),f)}

/* Seçim: kilitli çerçeve, açılana kadar ilk çerçeveye döner */
function yzP(){var P0=data.por||{},c=P0.c|0;return{b:P0.b|0,c:YZC[c]&&YZC[c][2]()?c:0,x:P0.x|0,h:P0.h?1:0}}
var ftSnap29=ftSnap;ftSnap=function(){var o=ftSnap29(),p=yzP(),K=data.cos||{},d={};if(ttlN())o.t=data.ttl;["skin","hair","eye"].forEach(function(t,i){var n=K[t]||0;p["skg"[i]]=cosOk(t,n)?n:0});["helm","armor"].forEach(function(s){var c=data.dy&&onHex(data.dy[s]);if(c)d[s]=c});if(d.helm||d.armor)p.d=d;o.pr=p;return o};
/* Portrenin modeli: omuzlardan yukarısı. Arena modelinin yüzü çıkarılır, seçilen ifade konur */
function yzMod(f){var R=ftRead(f),p=f&&f.pr&&typeof f.pr==="object"?f.pr:{},D=p.d&&typeof p.d==="object"?p.d:{},G={e:{},g:R.g,l:cos("skin",p.s)||R.l,q:cos("hair",p.k)||R.q},E=cos("eye",p.g)||"#2b2116",br=/gradient/.test(G.q)?"#5a3a1e":G.q,x=p.x|0,m;
function cos(t,i){return COS[t][i]&&COS[t][i][1]}
["helm","armor"].forEach(function(s){if(R.e[s]&&!(s==="helm"&&p.h))G.e[s]=R.e[s]});m=ftMod({e:{},g:G.g,l:G.l,q:G.q}).filter(function(q){return q[2]!==17.4});
if(G.e.helm&&!B(G.e.helm).hair)m=m.filter(function(q){return!(q[1]===133&&q[6]===G.q)});
["armor","helm"].forEach(function(s,j){if(!G.e[s])return;var M=B(G.e[s]).m,c=onHex(D[s]);if(c)M=dyeM(M,c);M.forEach(function(q){q=q.slice();if(Math.abs(q[0])>=20)q[0]+=q[0]<0?-2:2;if(q[3]>30&&!q[7]){q[3]+=.6+j*.6;q[5]+=.6+j*.6}m.push(q)})});
/* Yalnızca portreye giren kısım kalır */
m=m.reduce(function(L,q){if(q[7]){if(q[1]>78&&Math.abs(q[0])<60)L.push(q);return L}var a=Math.max(q[1]-q[4]/2,66),b=Math.min(q[1]+q[4]/2,190);if(b-a<.5||Math.abs(q[0])>60)return L;q=q.slice();q[1]=(a+b)/2;q[4]=b-a;L.push(q);return L},[]);
function F0(X,y,w,h,c,z){m.push([X,y,18.2+(z||0),w,h,1,c])}
[-1,1].forEach(function(s){if(x===4&&s>0)F0(7,113,8,2,"#3a2418");else{F0(s*7,113,7.4,x===3?9:x===2?6:7.6,"#fdfaf2");F0(s*6.6,112.8,5,x===3?6:x===2?5.4:6.6,E,.4);F0(s*6.6+1.2,114.4,1.6,1.8,"#ffffff",.8)}
if(x===2){F0(s*4.6,117,4.6,2,br,.5);F0(s*9,118.4,4.6,2,br,.5)}else F0(s*7,x===3?122:119.5,8.6,1.9,br,.5);if(G.g)F0(s*11.4,115.8,2,1.6,"#2a1a12",.6);if(G.g||x===1)F0(s*12.4,106.6,4.6,2.6,"#e88a86")});
F0(0,108.6,3.6,3.4,/gradient/.test(G.l)?"#e0ac7e":"rgba(120,60,30,.28)",.3);var l=G.g?"#c4485a":"#a0553a";
if(x===1||x===4){F0(0,102,8,2.4,l,.2);F0(-5,103.6,2.6,2.4,l,.2);F0(5,103.6,2.6,2.4,l,.2)}else if(x===3)F0(0,102,4.6,5,"#6a2a22",.2);else F0(0,102.6,x===2?8:9.4,2.2,l,.2);
return m}
/* Aynı görünüm bir kez çizilir. En çok 90 resim saklanır */
var YZI={},YZN=0;
function yzImg(f){var p=f&&f.pr&&typeof f.pr==="object"?f.pr:{},E=f&&f.e||{},k=JSON.stringify([p,E.helm,E.armor,f&&f.l,f&&f.q,f&&f.g]);if(YZI[k])return YZI[k];var m=yzMod(f),S=168,cv=el("canvas"),c=cv.getContext("2d"),b=YZB[p.b|0]||YZB[0],g=c.createRadialGradient(S*.5,S*.34,S*.05,S*.5,S*.5,S*.75),G=null,u;
cv.width=cv.height=S;g.addColorStop(0,b[1]);g.addColorStop(1,b[2]);c.fillStyle=g;c.fillRect(0,0,S,S);c.imageSmoothingQuality="high";
try{G=glPrev({px:384,ax:-7,ay:-24,m:m})}catch(e){}
if(!G){var d=el("div");d.innerHTML=itemSVG({s:"mon",n:"",m:m});var v=d.firstChild;v.setAttribute("xmlns","http://www.w3.org/2000/svg");return YZI[k]={s:url(new XMLSerializer().serializeToString(v)).slice(5,-2),b:b}}
/* Baş her portrede aynı yerde ve aynı boyda durur, uzun başlık üstten taşar */
var h1=G.at(0,132,0),h2=G.at(0,96,0),w=S*.43/((h2[1]-h1[1])/100),cy=(h1[1]+h2[1])/200;c.drawImage(G.cv,S*.5-(h1[0]+h2[0])/200*w,S*.53-cy*w,w,w);
g=c.createLinearGradient(0,S*.72,0,S);g.addColorStop(0,"rgba(8,4,20,0)");g.addColorStop(1,"rgba(8,4,20,.5)");c.fillStyle=g;c.fillRect(0,0,S,S);u=cv.toDataURL("image/png");if(++YZN>90){YZI={};YZN=1}return YZI[k]={s:u}}
function yzSet(e,f){var p=f&&f.pr&&typeof f.pr==="object"?f.pr:{},c=YZC[p.c|0]?p.c|0:0,I,im=e.firstChild;try{I=yzImg(f)}catch(x){return e}e.className=e.className.replace(/ ?\b(fr\d|no)\b/g,"")+" fr"+c;if(!im){im=el("img");im.alt="";im.draggable=false;e.appendChild(im)}if(im.getAttribute("src")!==I.s)im.src=I.s;im.style.background=I.b?"radial-gradient("+I.b[1]+","+I.b[2]+")":"";return e}
function yzEl(f,px){var e=el("span","yz");if(px)e.style.setProperty("--yz",px+"px");return yzSet(e,f)}

/* Oyuncu numarasından portre: istekler toplanır, tek seferde sorulur, 5 dakika saklanır */
var YZO={},YZW=[],YZH=0;
function yzGet(id,f){var q=YZO[id];if(data.onl&&id===data.onl.id){f(ftSnap());return}if(q&&q.f)f(q.f);if(q&&Date.now()-q.at<300000)return;YZW.push([id,f]);if(!YZH)YZH=setTimeout(yzAsk,40)}
function yzAsk(){var W=YZW,ids=[];YZW=[];YZH=0;W.forEach(function(q){if(ids.indexOf(q[0])<0)ids.push(q[0])});for(var i=0;i<ids.length;i+=60)(function(L){onRpc("oyun_yuz",{ids:L}).then(function(r){L.forEach(function(id){YZO[id]={f:r.f[id],at:Date.now()}});W.forEach(function(q){if(r.f[q[0]])q[1](r.f[q[0]])})},function(){})})(ids.slice(i,i+60))}
function yzId(id,px){var e=el("span","yz no");if(px)e.style.setProperty("--yz",px+"px");yzGet(id,function(f){yzSet(e,f)});return e}
function yzTtlId(id){var e=el("small","yzt");e.hidden=true;yzGet(id,function(f){yzTtlSet(e,f)});return e}

/* Ana ekran: sol üstte portre, kahramanın başının üstünde unvan. Yerini yalnızca boy değişince alır, her karede ölçüm yapmaz */
var yzH=null,yzN=null,yzK="",yzTop=158,yzS=0;
function yzHud(){if(!yzH){var c=document.querySelector(".hcard"),b=el("button","yzh");b.type="button";b.setAttribute("aria-label","Portreni değiştir");b.onclick=function(){if(!battle)openPanel("prt")};c.insertBefore(b,c.firstChild);yzH=el("span","yz");b.appendChild(yzH);b.appendChild($("lvb"));yzN=el("button","yzn");yzN.type="button";yzN.id="yzn";yzN.setAttribute("aria-label","Unvanını değiştir");yzN.onclick=function(e){e.stopPropagation();openPanel("unv")};yzN.appendChild(el("small","yzt"));$("stage").appendChild(yzN)}
var f=ftSnap(),k=JSON.stringify([f.pr,f.e,f.g,f.t]);if(k===yzK)return;yzK=k;yzSet(yzH,f);yzTtlSet(yzN.firstChild,f);yzN.hidden=!f.t}
function yzMove(){if(!yzN||heroScale===yzS)return;yzS=heroScale;yzN.style.transform="translate(-50%,-100%) translateY("+(-yzTop*heroScale).toFixed(1)+"px)"}
var drawHero29=drawHero;drawHero=function(){drawHero29();yzHud()};
var turn29=turn;turn=function(){turn29();yzMove()};
/* Uzun başlıklar ve binek unvanı yukarı iter */
var buildHero29=buildHero;buildHero=function(eq){buildHero29(eq);var t=152,h=eq.helm&&B(eq.helm);if(h)h.m.forEach(function(q){if(Math.abs(q[0])<24)t=Math.max(t,q[1]+q[4]/2)});yzTop=Math.min(t,196)+8+(HB.mg?20:0);yzS=0;yzMove()};

/* Savaş: can çubuğunun yanında portre, altında unvan. Arenada rakibinki de görünür */
var YZA=null,arBtl29=arBtl;arBtl=function(q){YZA=q;try{return arBtl29.apply(null,arguments)}finally{yzBat()}};
var skBar29=skBar;skBar=function(){skBar29();yzBat()};
function yzBat(){var b=battle;if(!b)return;var A=b.arn&&YZA?YZA.f:null,k=A?2:1;if(b.yz===k)return;b.yz=k;[["bnH",ftSnap()],["bnM",A]].forEach(function(q){var s=$(q[0]).closest(".bs"),o=s.querySelector(".yzb");if(o)o.remove();s.classList.toggle("hasyz",!!q[1]);if(!q[1])return;o=el("div","yzb");o.appendChild(yzEl(q[1],34));o.appendChild(yzTtlEl(q[1]));s.appendChild(o)})}

/* Ekranlar: Kahraman › Görünüm altında Portre ve Unvan */
function yzCard(v,nm){var f=ftSnap(),c=el("div","yzc"),t=el("div");c.appendChild(yzEl(f,104));t.appendChild(el("b",null,data.name));if(f.t)t.appendChild(yzTtlEl(f));t.appendChild(el("small",null,"Seviye "+lvlInfo(data.xp).l+(CLS[data.cls]?" · "+CLS[data.cls].e+" "+CLS[data.cls].n:"")));c.appendChild(t);v.appendChild(c)}
function yzPut(k,i){data.por=Object.assign({},data.por);data.por[k]=i;save();drawHero();sfx("equip");yzSend();ekKeep()}
/* Arka arkaya seçimler tek gönderimde toplanır */
var yzSt=0;function yzSend(){clearTimeout(yzSt);yzSt=setTimeout(function(){if(ONS.u&&onD().ok)ftUp(1)},4000)}
EK.view.prt=function(v){v.appendChild(phead("🖼️","Portre","Portren sıralamada, sohbette, arkadaş listesinde ve arenada görünür. Üzerindeki zırhla birlikte kendiliğinden değişir."));yzCard(v);var P0=yzP(),f=ftSnap();
[["x","Yüz ifadesi",YZX.map(function(n){return[n]})],["b","Arka plan",YZB],["c","Çerçeve",YZC]].forEach(function(K){v.appendChild(el("div","sec2",K[1]));var g=el("div","yzg"+(K[2].length===5?" g5":""));K[2].forEach(function(q,i){var ok=K[0]!=="c"||q[2](),b=el("button",(P0[K[0]]===i?"on":"")+(ok?"":" lk")),s=Object.assign({},f,{pr:Object.assign({},f.pr)});s.pr[K[0]]=i;b.type="button";b.setAttribute("aria-pressed",String(P0[K[0]]===i));b.appendChild(yzEl(s,60));b.appendChild(el("small",null,(ok?"":"🔒 ")+q[0]));b.onclick=function(){if(ok)yzPut(K[0],i);else toast("🔒 "+q[1])};g.appendChild(b)});v.appendChild(g)});
v.appendChild(el("div","sec2","Miğfer"));v.appendChild(chipRow([[0,"Görünsün"],[1,"Gizlensin"]],P0.h,function(i){yzPut("h",i)}))};
function yzNew(){var S=data.tts||[];return ttlOpen().filter(function(q){return S.indexOf(q[0])<0})}
EK.view.unv=function(v){var n=ttlOpen().length;v.appendChild(phead("🏷️","Unvan","Seçtiğin unvan kahramanının başının üstünde durur. Diğer oyuncular da sıralamada, sohbette ve arenada görür. Görev bitirdikçe, seviye atladıkça ve savaştıkça yenileri açılır.",n+" / "+TTL.length,"unvan"));yzCard(v);var N=yzNew().map(function(q){return q[0]}),g=el("div","yzl");
[["","Unvansız","Başının üstü boş kalsın",function(){return true}]].concat(TTL.slice().sort(function(a,b){return !!b[3]()-!!a[3]()})).forEach(function(q){var ok=!!q[3](),on=ok&&(ttlN()?data.ttl:"")===q[0],b=el("button",(on?"on":"")+(ok?"":" lk")),t=el("span"),x=el("b",null,q[1]);b.type="button";b.setAttribute("aria-pressed",String(on));if(q[0])b.style.setProperty("--tc",YZRC[yzRk(q[0])]);t.appendChild(x);if(N.length<TTL.length/2&&N.indexOf(q[0])>=0)t.appendChild(el("i",null,"YENİ"));b.appendChild(t);b.appendChild(el("small",null,q[2]));b.appendChild(el("em",null,on?"✓":ok?"":"🔒"));b.onclick=function(){if(!ok){toast("🔒 "+q[2]);return}data.ttl=q[0];save();drawHero();sfx("equip");if(q[0])toast("🏷️ Artık "+q[1]+" "+data.name);yzSend();ekKeep()};g.appendChild(b)});v.appendChild(g);
if(N.length){data.tts=ttlOpen().map(function(q){return q[0]});save();navDots()}};
EK.dot.unv=function(){return yzNew().length>0};
ttlPick=function(){openPanel("unv")};
EK.menu.char=(EK.menu.char||[]).concat({v:"prt",e:"🖼️",n:"Portre"},{v:"unv",e:"🏷️",n:"Unvan"});(secOf("ch")||{s:SEC.char[0]}).s[2].push("prt","unv");
LES.unv={e:"🏷️",n:"Unvan",d:"Kahramanının başının üstünde görünen ad",s:[{on:"tab:unv",at:vq(".yzl button"),h:"Unvanını seç",p:["Seçtiğin unvan kahramanının başının üstünde durur, diğer oyuncular da görür.","Kilitli olanların altında nasıl açılacağı yazar."]}]};
ARAK.prt="profil resim avatar yüz ifade çerçeve fotoğraf";ARAK.unv="title lakap ad isim rütbe";
