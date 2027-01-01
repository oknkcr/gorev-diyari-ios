/* ---- 34. Satış parşömenleri: açık artırmaya eşya koymak için harcanır, yalnızca zindan katlarından düşer. Süre parşömenin türünden gelir.
   data.scr = {12: kaç tane, 24: ..., 48: ...}. İlk sürümde tek sayıydı, o parşömenler 24 saatlik sayılır.
   Satılamaz, üretilemez, sandıktan çıkmaz: açık artırmayı oyuncu pazarından ayıran budur ---- */
var SCT=[[12,1,.55],[24,2,.3],[48,3,.15]]; /* saat, nadirlik, düşen parşömenlerdeki payı */
function scD(){var s=data.scr;if(!s||typeof s!=="object")s=data.scr=s>0?{24:s}:{};return s}
function scN(h){var s=scD();return h?s[h]||0:SCT.reduce(function(a,q){return a+(s[q[0]]||0)},0)}
function scAdd(h,n){var s=scD();s[h]=Math.max(0,(s[h]||0)+n)}
function scNm(h){return h+" saatlik parşömen"}
function scOdds(f,guard){return Math.min(.3,.12+f*.004)+(guard?.25:0)}
function scRoll(r){for(var i=0;i<2;i++){if(r<SCT[i][2])break;r-=SCT[i][2]}return SCT[i]}
if(ONS.u)ekOn("floor",function(b,out,outR){if(Math.random()>=scOdds(b.floor,!!(b.FI&&b.FI.guard)))return;var q=scRoll(Math.random());scAdd(q[0],1);out.push("📜 "+scNm(q[0]));outR.push({e:"📜",t:scNm(q[0]),r:q[1]})});
function scTile(q){var d=el("div","mt mtr");d.style.setProperty("--rc",RAR[q[1]][1]);d.appendChild(el("span","me","📜"));d.appendChild(el("span","mn2",scNm(q[0])));d.appendChild(el("b",null,"×"+scN(q[0])));return d}
var matGrid34=matGrid;matGrid=function(){var g=matGrid34(),L=SCT.filter(function(q){return scN(q[0])});if(L.length){var p=g.querySelector("p.muted");if(p)p.remove()}L.forEach(function(q){g.insertBefore(scTile(q),g.firstChild)});return g};
/* Açık artırma ekranında elindeki parşömenler */
function scRow(){var w=el("div","scrw");SCT.forEach(function(q){var n=scN(q[0]),d=el("div",n?null:"no");d.style.setProperty("--rc",RAR[q[1]][1]);d.appendChild(el("i",null,"📜"));d.appendChild(el("b",null,q[0]+" saat"));d.appendChild(el("span",null,"×"+n));w.appendChild(d)});return w}
