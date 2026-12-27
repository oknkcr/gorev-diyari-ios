/* ---- 14. Dil seçeneği. İngilizce sürümü scripts/build.js üretir (oyun/dil/en.json), hangisinin açılacağına
   native/start.js karar verir. Seçim kayıtta durur: data.dil ("tr" ya da "en") ---- */
data.dil=DIL;
if(EN){document.documentElement.lang="en";document.title="Realm of Duty";
[["#stage","Your hero: drag to turn, tap to pick a move"],["#tall","All screens in this section"],["#close","Close the window"],["#nav","Main menu"],["#wx","Quit the job"],["#hn","Hero's name"]].forEach(function(q){var e=document.querySelector(q[0]);if(e)e.setAttribute("aria-label",q[1])});
(function(){var w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT),n;while(n=w.nextNode()){if(n.nodeValue==="SEVİYE")n.nodeValue="LEVEL";else if(n.nodeValue==="👆 Dokun")n.nodeValue="👆 Tap"}})()}
EK.act.dil=function(v){if(v===DIL)return true;data.dil=v;save();location.reload();return true};
/* Düğmeler kendi dilinde yazar, yanlış dilde kalan oyuncu da okuyabilsin */
ekOn("drawn",function(t,v){if(t!=="set")return;var b=el("div","dilb");b.setAttribute("role","group");b.setAttribute("aria-label","Dil / Language");b.appendChild(el("span",null,"🌐"));[["tr","Türkçe"],["en","English"]].forEach(function(q){var x=ekBtn(q[0]===DIL?"p":"",q[1],"dil",q[0]);x.setAttribute("aria-pressed",q[0]===DIL);x.lang=q[0];b.appendChild(x)});v.insertBefore(b,v.querySelector(".sec2,.ecob"))});
