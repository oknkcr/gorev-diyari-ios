/* ---- 38. Zamana karşı kule ekranı (Macera), enerji göstergesi ve çantadaki eşyada takılı taşlar ---- */
var KLM=[[0,4,0,92,8,92,"#3b5a34"],[0,26,0,58,36,58,"#6f6a7c"],[0,46,0,64,5,64,"#8b8598"],[0,70,0,48,44,48,"#7c7689"],[0,94,0,56,5,56,"#a09aae"],[0,116,0,40,40,40,"#8b8598"],[0,138,0,54,6,54,"#a9a3b8"],[-22,146,22,10,10,10,"#a9a3b8"],[22,146,22,10,10,10,"#a9a3b8"],[22,146,-22,10,10,10,"#a9a3b8"],[-22,146,-22,10,10,10,"#a9a3b8"],
[0,152,0,26,18,26,"#7a2230"],[0,166,0,16,12,16,"#9a2c3c"],[0,176,0,6,10,6,"#ffd54a",0,"#ffd54a"],[0,18,29.5,18,24,2,"#3a2212"],[0,70,24.5,10,18,1,"#ffcf5a",0,"#ffb300"],[0,116,20.5,22,22,1.5,"#f4ecd2",0,"#ffe9a8"],[0,120,21.6,2,9,1,"#2a1a10"],[3,115,21.6,8,2,1,"#2a1a10"],[24.5,70,0,1,18,10,"#ffcf5a",0,"#ffb300"]];
EK.view.kle=function(v){var T=twD(),R=(recD().tw||0),ok=dgD().max>=4,c=el("div","isc kle"),s=el("div","iss"),t=el("div","isn"),g=el("div","klg"),b;
v.appendChild(phead("🗼","Zaman kulesi",TWS+" saniyede olabildiğince çok dalga geç. Her dalga bir öncekinden güçlüdür. Haftalık en iyi sonucuna göre sandık alırsın, sandıklar her hafta yenilenir."));
s.appendChild(preview({id:"kle",n:"Zaman kulesi",m:KLM}));t.appendChild(el("b",null,"Zamana karşı kule"));t.appendChild(el("small",null,"⏳ "+TWS+" saniye"));t.appendChild(el("small",null,"🏅 Bu haftaki en iyin: "+T.b+" dalga"));if(R)t.appendChild(el("small",null,"🏆 Rekorun: "+R+" dalga"));s.appendChild(t);c.appendChild(s);
TWB.forEach(function(q,i){var x=el("div","klb"+(i<T.c?" on":"")),m=el("i","dqb");x.appendChild(el("span",null,BOX[q[1]].e));x.appendChild(el("b",null,i<T.c?"✓ Alındı":q[0]+" dalga"));x.appendChild(el("small",null,BOX[q[1]].n));m.appendChild(el("i"));m.firstChild.style.width=Math.min(100,Math.round(T.b/q[0]*100))+"%";x.appendChild(m);g.appendChild(x)});c.appendChild(g);
b=el("button","isgo",ok?"⚔️ Kuleye çık · 🔋 2":"🔒 Zindanda 4. kata ulaşınca açılır");b.type="button";b.dataset.a="tower";b.disabled=!ok||data.en<2;c.appendChild(b);if(ok&&data.en<2)c.appendChild(el("p","isx","Enerjin yetmiyor. Görev tamamlayarak ya da Dükkan'daki iksirle doldurabilirsin."));v.appendChild(c)};
endBattle=(function(f){return function(again){var t=battle&&battle.tower,r=f(again);if(t&&again!==true)openPanel("kle");return r}})(endBattle);
LES.kle={e:"🗼",n:"Zaman kulesi",d:"90 saniyede en çok dalgayı geç",s:[{on:"tab:kle",at:vq(".kle"),h:"🗼 Zamana karşı kule",p:["90 saniyede olabildiğince çok dalga geç. Haftalık en iyi sonucuna göre sandık alırsın."]}]};
ARAK.kle="zamana karşı kule saniye dalga sandık haftalık";

/* Enerji harcanan ekranlarda başlığın sağında güncel enerji durur. Sayı: o ekrandaki savaşın bedeli. Yetmiyorsa kırmızı */
var ENS={zd:2,kle:2,bos:3,ptr:3,av:1,ikz:typeof IKC==="number"?IKC:2};
function ensUp(){var o=document.querySelector("#ptl .phe");if(!ENS[tab]||!document.body.classList.contains("open")){if(o)o.remove();return}
if(!o){o=el("div","phe");o.appendChild(el("b"));o.appendChild(el("small"));$("ptl").appendChild(o)}
var e=$("ent"),a="🔋 "+data.en+" / 10",t=data.en>=10||!e||e.hidden?"enerji":e.textContent;o.classList.toggle("low",data.en<ENS[tab]);if(o.firstChild.textContent!==a)o.firstChild.textContent=a;if(o.lastChild.textContent!==t)o.lastChild.textContent=t}
ekOn("drawn",ensUp);enTimer=(function(f){return function(x){var r=f(x);ensUp();return r}})(enTimer);

/* Çanta karesinde takılı taşlar */
bagTile=(function(f){return function(i,a,b){var t=f(i,a,b),S=i.s==="pet"?[]:socks(i.id).filter(Boolean);if(S.length){var d=el("span","bgpi");S.forEach(function(g){d.appendChild(gemIcon(g))});t.appendChild(d)}return t}})(bagTile);
