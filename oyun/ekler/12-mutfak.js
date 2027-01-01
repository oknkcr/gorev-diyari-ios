/* ---- 12. Mutfak. Balık, ekin ve otlardan süreli güç veren yemekler. Pişen yemek çantaya girer, çantadan yenir.
   data.fd[id] = [sade, tam kıvamında] adet, data.bufs = [{id, t: bitiş, d: süre}] en çok FDM farklı yemek, data.rc[id] = kaç kez pişirildi. Eski kayıttaki data.buf bufs'a taşınır ---- */
/* kimlik, simge, ad, malzeme {c: ekin, f: balık, m: malzeme}, saat, güçler. cb: savaş (cbStats), co: diğer (coB) */
var RCP=[["ekm","🍞","Köy ekmeği",{c:{bug:3}},2,{cb:{hp:.06}}],["cor","🥣","Otlu havuç çorbası",{c:{hav:2},m:{herb:3}},2,{cb:{dr:.04}}],["bal","🐟","Izgara balık",{f:2,m:{herb:2}},2,{cb:{crit:.04}}],["koz","🥔","Köz patates",{c:{pat:3}},2,{cb:{dmg:.06}}],["sal","🥗","Çoban salatası",{c:{dom:2,hav:1}},3,{co:{qx:.09}}],["ekb","🥪","Balık ekmek",{c:{bug:2,dom:1},f:2},3,{cb:{dmg:.04,hp:.05}}],["mis","🌽","Közde mısır",{c:{mis:3}},3,{co:{qg:.12}}],["tur","🥧","Çilekli turta",{c:{cil:3,bug:2}},4,{co:{qx:.12,qg:.08}}],["kab","🎃","Balkabağı çorbası",{c:{kab:2},m:{flower:1}},4,{cb:{dr:.05,hp:.07}}],["guv","🍲","Göl güveci",{c:{pat:2,dom:2},f:4},4,{cb:{dmg:.07,hp:.07,dr:.03}}],["yil","🌟","Yıldız tatlısı",{c:{yil:2,cil:2},m:{spirit:1}},6,{cb:{dmg:.09,crit:.05,ls:.02},co:{qx:.09}}]];
function rcp(id){return RCP.filter(function(q){return q[0]===id})[0]}
var FDM=3;
function bufL(){if(data.buf){data.bufs=(data.bufs||[]).concat(data.buf);delete data.buf}var n=Date.now();return data.bufs=(data.bufs||[]).filter(function(b){return b.t>n&&rcp(b.id)})}
function bufSum(g,k){return bufL().reduce(function(a,b){var o=rcp(b.id)[5][g];return a+(o&&o[k]||0)},0)}
function fdN(id){var f=data.fd&&data.fd[id];return f?f[0]+f[1]:0}
function fdAll(){return RCP.reduce(function(a,q){return a+fdN(q[0])},fdN("srp"))}
function fdAdd(id,pf){data.fd=data.fd||{};var f=data.fd[id]=data.fd[id]||[0,0];f[pf?1:0]++}
function rcStar(id){var n=data.rc&&data.rc[id]||0;return n>=10?3:n>=5?2:n>=2?1:0}
function rcIng(q){var L=[],k,I=q[3];for(k in I.c)L.push([crp(k)[2],cfD().s[k]||0,I.c[k],crp(k)[1]]);if(I.f)L.push(["🐟",data.fk||0,I.f,"Balık"]);for(k in I.m)L.push([MAT[k][1],data.mat[k]||0,I.m[k],MAT[k][0]]);return L}
function rcOk(q){return rcIng(q).every(function(x){return x[1]>=x[2]})}
function rcFx(q){var a=[],k;for(k in q[5].cb||{})a.push(tmFx(function(o){o[k]=q[5].cb[k];return o}({})));for(k in q[5].co||{})a.push("Görevlerden +%"+Math.round(q[5].co[k]*100)+(k==="qx"?" XP":" altın"));return a.join(", ")}
function rcMin(q,pf){return Math.round(q[4]*60*(1+.1*rcStar(q[0]))*(pf?1.5:1))}
ekOn("stats",function(o){bufL().forEach(function(b){var c=rcp(b.id)[5].cb;for(var k in c||{})o[k]+=c[k]})});
var coB12=coB;coB=function(k){return coB12(k)+bufSum("co",k)};
EK.view.mut=function(v){var n=RCP.filter(function(q){return data.rc&&data.rc[q[0]]}).length;v.appendChild(phead("🍳","Mutfak","Pişen yemek çantana girer, istediğin zaman çantandan yersin. Tam kıvamında pişirirsen etkisi yarı yarıya uzar. Aynı anda en çok 3 farklı yemek etkili olur.",n+" / "+RCP.length,"tarif"));
fdOn(v);if(fdAll())v.appendChild(ekBtn("p big","🎒 Çantandaki yemekler ("+fdAll()+")","fdo"));
RCP.slice().sort(function(a,b){return rcOk(b)-rcOk(a)}).forEach(function(q){var ok=rcOk(q),d=el("div","mur"+(ok?" ok":"")),t=el("div"),I=el("div","mui"),s=rcStar(q[0]);d.appendChild(el("em",null,q[1]));t.appendChild(el("b",null,q[2]+(s?" "+"★★★".slice(0,s):"")+(fdN(q[0])?" ×"+fdN(q[0]):"")));t.appendChild(el("small",null,rcFx(q)+" · "+dkT(rcMin(q))));rcIng(q).forEach(function(x){var i=el("i",x[1]<x[2]?"no":null,x[0]+" "+Math.min(x[1],99)+"/"+x[2]);i.title=x[3];I.appendChild(i)});t.appendChild(I);d.appendChild(t);d.appendChild(ekBtn(ok?"p":"","Pişir","mup",q[0],!ok));v.appendChild(d)});
var e=el("div","mur"),t2=el("div");e.appendChild(el("em",null,"🍵"));t2.appendChild(el("b",null,"Balık çorbası"+(fdN("srp")?" ×"+fdN("srp"):"")));t2.appendChild(el("small",null,SRT));var I2=el("div","mui");I2.appendChild(el("i",(data.fk||0)<SOUP?"no":null,"🐟 "+(data.fk||0)+"/"+SOUP));t2.appendChild(I2);e.appendChild(t2);e.appendChild(ekBtn("","Pişir","soup",null,(data.fk||0)<SOUP));v.appendChild(e);
var g=el("div","cfb");g.appendChild(ekBtn("","🌾 Çiftlik","tab","cft"));g.appendChild(ekBtn("","🎣 Balık tut","tab","fsh"));v.appendChild(g)};
function dkT(m){var h=Math.floor(m/60),d=m%60;return(h?h+" saat":"")+(d?(h?" ":"")+d+" dk":"")}
var SRT="İçince 4 enerji ve 30 altın verir, günde bir kez";
EK.act.mup=function(id){var q=rcp(id);if(q&&rcOk(q))muGame(q);return true};
/* ---- Çantadaki yemekler ---- */
function fdOn(v){bufL().forEach(function(b){var q=rcp(b.id),c=el("div","muon"),t=el("div");c.appendChild(el("em",null,q[1]));t.appendChild(el("b",null,q[2]));t.appendChild(el("small",null,rcFx(q)));c.appendChild(t);var l=el("span","mul",left(b.t-Date.now()));l.dataset.t=b.t;c.appendChild(l);v.appendChild(c)})}
function fdL(){return RCP.filter(function(q){return fdN(q[0])}).map(function(q){return{id:q[0],e:q[1],n:q[2],t:rcFx(q)+" · "+dkT(rcMin(q,data.fd[q[0]][1]>0)),p:data.fd[q[0]][1]}}).concat(fdN("srp")?[{id:"srp",e:"🍲",n:"Balık çorbası",t:SRT,p:0}]:[])}
function fdSec(v){fdOn(v);var L=fdL();L.forEach(function(f){var d=el("div","mur ok"),t=el("div");d.appendChild(el("em",null,f.e));t.appendChild(el("b",null,f.n+" ×"+fdN(f.id)+(f.p?" · 👌"+f.p:"")));t.appendChild(el("small",null,f.t));d.appendChild(t);d.appendChild(ekBtn("p",f.id==="srp"?"İç":"Ye","fdy",f.id));v.appendChild(d)});if(!L.length)v.appendChild(el("div","qempty","Çantanda yemek yok. Mutfakta pişirdiklerin buraya gelir."));v.appendChild(ekBtn("big","🍳 Mutfağa git","tab","mut"))}
/* Bütün eşyaların üstünde küçük yemek sırası */
function fdRow(v){var L=fdL();if(!L.length)return;var r=el("div","fdr");L.forEach(function(f){var b=ekBtn("",f.e,"fdi",f.id);b.className="fdt";b.setAttribute("aria-label",f.n+" ×"+fdN(f.id));b.appendChild(el("i",null,"×"+fdN(f.id)));r.appendChild(b)});v.appendChild(r)}
EK.act.fdo=function(){openPanel("i");bagOpen="fd";drawView();return true};
EK.act.fdi=function(id){var f=fdL().filter(function(x){return x.id===id})[0];if(!f)return true;var s=sheet(f.e,f.n+" ×"+fdN(id),f.t);s.nav("Kapat",id==="srp"?"İç":"Ye",function(){s.cl();fdEat(id)});return true};
EK.act.fdy=function(id){fdEat(id);return true};
function fdEat(id){var f=data.fd&&data.fd[id],q=rcp(id),L=bufL(),b,pf,m,y;if(!fdN(id))return;
if(id==="srp"){if(soupD()){toast("🍲 Bugün çorbanı içtin, yarın yine içebilirsin");return}f[0]--;data.fsp=today();var R=giveThing({e:4,g:30});save();drawHero();fdDraw();rwShow("🍲 Afiyet olsun",R);return}
if(!q)return;b=L.filter(function(x){return x.id===id})[0];if(!b&&L.length>=FDM){toast("Doydun! Aynı anda en çok "+FDM+" farklı yemek etkili olur");return}
if(b&&b.t-Date.now()>23*36e5){toast("Bu yemeğin etkisi zaten dolu");return}
pf=f[1]>0;f[pf?1:0]--;m=rcMin(q,pf)*6e4;if(b){b.t=Math.min(b.t+m,Date.now()+24*36e5);b.d=b.t-Date.now()}else data.bufs.push({id:id,d:m,t:Date.now()+m});inc("eat");save();sfx("equip");drawHero();muChip();fdDraw();toast(q[1]+" "+q[2]+": "+rcFx(q))}
function fdDraw(){if(tab!=="i"){if(tab==="mut")ekKeep();return}var y=bagScr();draw();bagScr(y)}
/* Kıvam oyunu: ibre yeşil alandayken dokun */
function muGame(q){var o=el("div","mug"),b=el("div","mub"),z=el("i"),k=el("u"),w=.17,zx=.42+Math.random()*.36,t0=performance.now(),dn=0,rf=0;o.appendChild(el("span","mut",q[1]));o.appendChild(el("b",null,q[2]+" pişiyor"));o.appendChild(el("p",null,"İbre yeşile gelince dokun"));z.style.left=zx*100+"%";z.style.width=w*100+"%";b.appendChild(z);b.appendChild(k);o.appendChild(b);document.body.appendChild(o);function pos(){var x=(performance.now()-t0)/1150%2;return x>1?2-x:x}function st(){k.style.left=pos()*100+"%";if(!dn)rf=requestAnimationFrame(st)}st();
o.addEventListener("pointerdown",function(e){e.preventDefault();if(dn||performance.now()-t0<350)return;dn=1;cancelAnimationFrame(rf);var x=pos(),pf=x>=zx-.012&&x<=zx+w+.012;k.style.left=x*100+"%";o.classList.add(pf?"ok":"no");sfx(pf?"rare":"tap");setTimeout(function(){o.remove();muDone(q,pf)},650)})}
function muDone(q,pf){if(!rcOk(q))return;var I=q[3],k;for(k in I.c)cfD().s[k]-=I.c[k];if(I.f)data.fk-=I.f;for(k in I.m)data.mat[k]-=I.m[k];data.rc=data.rc||{};var s0=rcStar(q[0]);data.rc[q[0]]=(data.rc[q[0]]||0)+1;fdAdd(q[0],pf);inc("cook");if(pf)inc("cookp");save();if(tab==="mut")ekKeep();var L=[{e:q[1],t:q[2]+" · "+dkT(rcMin(q,pf)),r:pf?4:2}];if(pf)L.push({e:"👌",t:"Tam kıvamında, etkisi uzadı",r:3});if(rcStar(q[0])>s0)L.push({e:"⭐",t:"Bu tarifte ustalaştın",r:4});rwShow("🎒 Yemek çantanda",L)}
/* Ana ekranda etkili yemek */
function ekChips(){var b=$("ekch");if(!b){b=el("div","ekch");b.id="ekch";$("nts").parentNode.insertBefore(b,$("nts"))}return b}
function ekChip(id,t,a,v,lb){var b=$(id),B0=ekChips();if(!t){if(b)b.remove();return}if(!b){b=el("button");b.type="button";b.id=id;b.dataset.a=a;b.dataset.v=v;B0.appendChild(b)}if(b.textContent!==t)b.textContent=t;b.setAttribute("aria-label",lb||t)}
function muChip(){var L=bufL(),t=L.length?Math.min.apply(null,L.map(function(b){return b.t})):0;ekChip("chMu",t?L.map(function(b){return rcp(b.id)[1]}).join("")+" "+left(t-Date.now()):"","fdo","",t?rcp(L[0].id)[2]+" etkisi sürüyor":"");document.querySelectorAll(".mul").forEach(function(l){l.textContent=left(Math.max(0,l.dataset.t-Date.now()))})}
setInterval(muChip,20000);setTimeout(muChip,0);
EK.menu.han=(EK.menu.han||[]).concat({v:"mut",e:"🍳",n:"Mutfak"});EK.dot.mut=function(){return !bufL().length&&!fdAll()&&RCP.some(rcOk)};
[[1,"İlk lokma",50],[25,"Aşçıbaşı",500]].forEach(function(q){ekAch("cook_"+q[0],"Koleksiyon","🍳",q[1],q[0]+" yemek pişir",function(){return C("cook")},q[0],q[2])});ekAch("cookp","Koleksiyon","👌","Tam kıvamında","10 yemeği tam kıvamında pişir",function(){return C("cookp")},10,300);
ekAch("rcall","Koleksiyon","📖","Tarif defteri","Bütün tarifleri en az bir kez pişir",function(){return data.rc?Object.keys(data.rc).length:0},RCP.length,1200);
LES.mut={e:"🍳",n:"Mutfak",d:"Süreli güç veren yemekler",s:[{on:"tab:mut",at:vq(".mur"),h:"Pişir, güçlen",p:["Çiftlikten gelen ürünler ve tuttuğun balıklarla yemek yaparsın. Pişen yemek çantana girer.","İbre yeşile gelince dokunursan yemek tam kıvamında olur ve etkisi uzar."]},{v:2,on:"tab:mut",at:vq(".mur"),h:"Yemekler çantanda",p:["Pişirdiğin yemek artık çantana girer. Çanta › Yemekler bölümünden istediğin zaman yersin.","Aynı anda 3 farklı yemeğin etkisi birlikte sürer."]}]};
