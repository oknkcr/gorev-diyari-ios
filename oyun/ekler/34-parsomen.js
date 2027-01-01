/* ---- 34. Satış parşömeni: açık artırmaya eşya koymak için harcanır, yalnızca zindan katlarından düşer. data.scr = kaç tane var.
   Satılamaz, üretilemez, sandıktan çıkmaz: açık artırmayı oyuncu pazarından ayıran budur ---- */
function scN(){return data.scr||0}
function scOdds(f,guard){return Math.min(.3,.12+f*.004)+(guard?.25:0)}
if(ONS.u)ekOn("floor",function(b,out,outR){if(Math.random()>=scOdds(b.floor,!!(b.FI&&b.FI.guard)))return;data.scr=scN()+1;out.push("📜 Satış parşömeni düştü!");outR.push({e:"📜",t:"Satış parşömeni",r:3})});
var matGrid34=matGrid;matGrid=function(){var g=matGrid34();if(scN()){var d=el("div","mt mtr");d.style.setProperty("--rc",RAR[3][1]);d.appendChild(el("span","me","📜"));d.appendChild(el("span","mn2","Satış parşömeni"));d.appendChild(el("b",null,"×"+scN()));var p=g.querySelector("p.muted");if(p)p.remove();g.insertBefore(d,g.firstChild)}return g};
