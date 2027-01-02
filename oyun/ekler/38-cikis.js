/* ---- 38. Savaştan çıkış. Zamana karşı kulede ve bütün patron savaşlarında "Çık" düğmesi: haftanın patronu, yankılar, kat bekçileri, labirent bekçisi, dünya canavarı.
   Kule: geçilen dalgaların ödülü alınır. Dünya canavarı: verilen hasar sayılır. Patron: ödül yok, yenilgi sayılmaz. Hiç ilerlemeden (ilk 2 tur) çıkınca harcanan enerji ya da hak geri gelir.
   b.ec = bu savaşa gerçekten harcanan enerji (şans bonusu bedava yapmış olabilir), b.qx = onay penceresi açık, o sırada kule saati durur ---- */
var CKE=0,CKT=0,enPay38=enPay;enPay=function(n){var a=data.en;enPay38(n);CKE=a-data.en;CKT=Date.now()};
function ckOk(b){return !!b&&!TUT&&!!(b.tower||b.boss||b.dun||b.FI&&b.FI.guard)}
function ckNew(b){return b.dun?!dnDmg(b):b.tower?!b.tn:!b.kills&&!b.wave&&b.rn<=2}
function ckBtn(){var o=$("bex"),b=battle;if(o)o.remove();var ec=Date.now()-CKT<1500?CKE:0;CKE=0;if(!ckOk(b))return;b.ec=ec;o=el("button","bex","🏳️ Çık");o.id="bex";o.type="button";o.addEventListener("pointerdown",function(e){e.stopPropagation()});o.onclick=function(e){e.stopPropagation();ckAsk()};$("bhud").appendChild(o)}
var btlGo38=btlGo;btlGo=function(o){var r=btlGo38(o);ckBtn();return r};var startBattle38=startBattle;startBattle=function(ix){var b=battle,r=startBattle38(ix);if(ix>=100&&battle&&battle!==b)ckBtn();return r};
var endBattle38=endBattle;endBattle=function(a){var o=$("bex"),b=battle;if(o)o.remove();if(b&&b.qo){b.qo.remove();b.qo=null}return endBattle38(a)};
var battleTick38=battleTick;battleTick=function(n){var b=battle;if(b&&b.qx&&b.t0!==null&&!b.end)b.t0+=n-(b.qn||n);if(b)b.qn=n;battleTick38(n);if(b&&b.end&&b.qo){b.qo.remove();b.qo=null;b.qx=0}};
function ckAsk(){var b=battle;if(!b||b.end||b.qx)return;var nw=ckNew(b),p0=b.pause,t,o,cl;
t=b.tower?nw?b.ec?"Henüz dalga geçmedin. "+b.ec+" enerjin geri gelir.":"Henüz dalga geçmedin.":"Geçtiğin "+b.tn+" dalganın ödülünü alırsın.":b.dun?nw?"Henüz hasar vermedin. Vuruş hakkın geri gelir.":"Verdiğin "+dnDmg(b)+" hasar sayılır, vuruş hakkın kullanılmış olur.":"Ödül alamazsın ama yenilgi de sayılmaz."+(b.ec?nw?" "+b.ec+" enerjin geri gelir.":" Harcadığın "+b.ec+" enerji geri gelmez.":"");
b.pause=1;b.qx=1;o=sheet("🏳️",b.tower?"Kuleden çık?":"Savaştan çık?",t);b.qo=o;cl=o.cl;o.cl=function(){if(b.qx){b.qx=0;b.qo=null;b.pause=p0}cl()};
o.nav("Savaşa dön","🏳️ Çık",function(){b.qx=0;b.qo=null;b.pause=p0;o.remove();if(battle===b&&!b.end)ckLeave(b,nw)})}
function ckLeave(b,nw){if($("bask"))$("bask").remove();if($("bex"))$("bex").remove();pryOff();b.act=null;b.q=[];
if(b.tower&&!nw){b.end=b.now;twEnd(b);return}if(b.dun&&!nw){dnEnd(b,b.now);return}
if(b.dun)data.dun.n=Math.max(0,data.dun.n-1);if(nw&&b.ec)data.en+=b.ec;save();if(b.boss)b.back="bos";endBattle();drawHero();toast(nw&&b.ec?"🏳️ Çıktın, 🔋 "+b.ec+" geri geldi":nw&&b.dun?"🏳️ Çıktın, vuruş hakkın geri geldi":"🏳️ Savaştan çıktın")}
