/* ---- 21. Görevde odak şartı, kanıtlı görev, azalan ödül, düzenleme ve göreve özel hatırlatma.
   q.fo = {d: gün, ms: odaklanılan süre}. Alışkanlıkta her gün sıfırlanır, son tarihli görevde ve fırsatta birikir.
   q.got.no = odak süresi dolmadan, ödülsüz bitti. q.got.v = kanıtlı bitti.
   q.rm = "09:00": alışkanlığın hatırlatma saati. q.rb = son tarihten kaç dakika önce ---- */
var QFMIN=5*60000,QDAY=8,QPAYS=[.75,.5,.25,.1],QPRF=.25;
function qAny(id){return id?qById(id)||(data.tq||[]).filter(function(t){return t.id===id})[0]:null}
function qOpp(o){return o.id.charAt(0)==="t"}
function qFms(o){var F=o.fo;return F&&(o.due||qOpp(o)||F.d===today())?F.ms:0}
/* Süren odakla birlikte */
function qFnow(o){var F0=data.foc;return qFms(o)+(F0&&F0.q===o.id?Math.max(0,Math.min(F0.m*60000,Date.now()-F0.t0)):0)}
function qFocOk(o){return qFms(o)>=QFMIN}
function qFadd(o,ms){o.fo={d:today(),ms:qFms(o)+ms};if(qOpp(o)&&qFocOk(o))o.end=Math.max(o.end,Date.now()+6e5)}
/* Kanıt: görevin tahmini süresi kadar odak (10-90 dk) ya da adında yazan adım sayısı (en az 3.000) */
function qTg(o){return clamp(Math.ceil(judge(o.n+" "+(o.ds||"")).m/5)*5,10,90)}
function qStG(o){var m=window.readSteps&&o.n.toLocaleLowerCase("tr").replace(/(\d)[.,](\d{3})(?!\d)/g,"$1$2").match(/(\d+)\s*(bin\s*)?(adım|step)/),g=m?m[1]*(m[2]?1000:1):0;return g>=3000?g:0}
function qPrf(o){var g=qStG(o),S=data.stp;return qFocOk(o)&&(qFms(o)>=qTg(o)*60000||!!g&&!!S&&S.d===today()&&(S.n||0)>=g)}
/* Günün ilk 8 görevi tam ödül verir. dayC().q yalnızca ödül alan görevleri sayar */
function qFac(){var n=dayC().q-QDAY;return n<0?1:QPAYS[Math.min(n,QPAYS.length-1)]}
function qPay(o,R){var k=qFac()*(qPrf(o)?1+QPRF:1);return k===1?R:{x:Math.max(1,Math.round(R.x*k)),g:Math.max(1,Math.round(R.g*k)),e:Math.ceil((R.e||0)*Math.min(1,k))}}
function qNote(o){var f=qFac();rwAdd=[];if(qPrf(o)){inc("prf");rwAdd.push({e:"✅",t:"Kanıtlı görev +%25",r:3})}if(f<1)rwAdd.push({e:"📉",t:"Bugünün "+(dayC().q+1)+". görevi: %"+Math.round(f*100)+" ödül",r:0})}
/* Görevi bitirir. no: odak süresi dolmadı, ödül ve sayaç yok */
function qFin(q,no){var td=today(),before=lvlInfo(data.xp).l,rw=no?null:qRew(q),v=!no&&qPrf(q);q.d=td;q.ip="";q.h=(q.h||[]).filter(function(x){return x!==td}).concat(td).slice(-400);if(no){q.got={x:0,g:0,e:0,no:1};addLog("Ödülsüz bitti: "+q.n);return}
qNote(q);inc("q");var ot=q.due&&!(Date.now()>dueMs(q))?1:0;if(ot)inc("ontime");q.got=giveRew(q.st,rw,"Görev tamam: "+q.n,before);q.got.o=ot;if(v)q.got.v=1;chnCheck(q);ekRun("done",q,q.got)}
/* Odak süresi dolmadan bitirmek isteyince */
function qNeed(o){var F0=data.foc;if(F0&&F0.q===o.id){if(qFnow(o)>=QFMIN)focEnd(1,1);else{focOpen();toast("⏱️ Görevin ödülü için "+mmss(QFMIN-qFnow(o))+" daha odaklan")}return}
var s=sheet("⏱️","Önce odak süresi","“"+o.n+"” ödül vermek için "+mmss(QFMIN-qFms(o))+" daha odak süresi istiyor. Süreyi başlat, işini yap, ödülünü al."),t=qOpp(o);
var b=s.nav(t?"Vazgeç":"Ödülsüz bitir",F0?"Süren odağı aç":"Odağı başlat",function(){s.remove();if(data.foc)focOpen();else focAsk(o.id)});if(!t)b.previousSibling.onclick=function(){s.cl();if(qDone(o)||data.quests.indexOf(o)<0)return;qFin(o,1);save();draw();toast("Görev ödülsüz bitti. Geri alıp odaklanırsan ödülünü alırsın")}}
/* Kart ve ayrıntı yazıları */
function qMin(ms){return Math.floor(ms/60000)}
function qFtxt(o,d){if(d){var G=o.got||{};return G.no?"⏱️ Ödülsüz bitti":G.v?"✅ Kanıtlı":""}return qPrf(o)?"✅ Kanıtlı":qFocOk(o)?"⏱️ Odak tamam":"⏱️ "+qMin(qFms(o))+" / 5 dk odak"}
function qGoBtn(o,cl){var run=data.foc&&data.foc.q===o.id,ok=!run&&qFocOk(o),b=el("button",cl+(ok?" qgo":""),run?"Sürüyor":ok?"Bitir":qFms(o)?"Devam":"Başla");b.type="button";if(ok){b.dataset.a="kdone";b.dataset.v=(qOpp(o)?"tq:":"q:")+o.id+":done"}else{b.dataset.a="foc";b.dataset.v=o.id}return b}
/* Kalan süreye uyan en kısa seçenek: önce ödül şartı, sonra kanıt */
function qFsug(o){var n=Math.ceil((qTg(o)*60000-qFms(o))/60000),L=[5,15,25,45,60];if(qPrf(o)||n<=0)return 5;return L.filter(function(x){return x>=n})[0]||60}
function qFmsg(o,m){var ms=qFms(o)+m*60000,tg=qTg(o);return ms<QFMIN?"":ms>=tg*60000?"✅ Bu süreyle görevin kanıtlı olur: ödülü %25 artar":"✓ Görevin ödülü açılır. Kanıtlı sayılması için toplam "+tg+" dk gerekir"}
function qDetF(o,t){if(!t&&qDone(o))return o.got&&(o.got.no||o.got.v)?[["Odak",qFtxt(o,1)]]:[];var g=qStG(o),L=[["Odak",(qFocOk(o)?"✓ ":"⏱️ ")+qMin(qFms(o))+" dk · ödül için en az 5 dk"],["Kanıt (+%25)",qPrf(o)?"✅ Tamam":qTg(o)+" dk odak"+(g?" ya da "+g.toLocaleString("tr-TR")+" adım":"")]];if(o.rm||o.rb!==undefined)L.push(["Hatırlatma","🔔 "+rmTxt(o)]);return L}
/* wdw sınıfı, düğmeye basınca ayrıntının kapanmasını önler */
function qDetB(c,q,o,t){var w=el("div","wdw qdb"),d=!t&&qDone(q);if(d){var ab=typeof arkBtn==="function"&&arkBtn(q);if(ab)w.appendChild(ab)}else{var g=qGoBtn(q,"btn p");g.addEventListener("click",function(){o.remove()});if(g.textContent==="Başla")g.textContent="🎯 Odağı başlat";w.appendChild(g)}
if(!t){var e=ekBtn("","✏️ Düzenle");e.onclick=function(){o.remove();qEdit(q)};w.appendChild(e)}if(w.firstChild)c.appendChild(w)}
/* ---- Hatırlatma ---- */
var RMB=[[0,"Tam vaktinde"],[60,"1 saat önce"],[1440,"1 gün önce"]];
function rmTxt(q){return q.due?(RMB.filter(function(x){return x[0]===q.rb})[0]||RMB[0])[1]:q.rm}
function rmSet(q,st){delete q.rm;delete q.rb;if(st.rep){if(st.rm)q.rm=st.rm}else if(st.rb!==undefined)q.rb=st.rb}
function rmPick(st){var w=el("div","rmpk");function r(){w.innerHTML="";w.appendChild(el("b",null,"🔔 Bu görevi hatırlat"));var g=el("div","rmpo");function ch(t,on,f){var b=el("button",on?"on":null,t);b.type="button";b.setAttribute("aria-pressed",on?"true":"false");b.onclick=function(){f();r()};g.appendChild(b)}
if(st.rep){ch("Hatırlatma yok",!st.rm,function(){st.rm=""});ch("Saat seç",!!st.rm,function(){st.rm=st.rm||"09:00";askNotify()})}else{ch("Hatırlatma yok",st.rb===undefined,function(){delete st.rb});RMB.forEach(function(x){ch(x[1],st.rb===x[0],function(){st.rb=x[0];askNotify()})})}
w.appendChild(g);if(st.rep&&st.rm){var i=el("input","qwi");i.type="time";i.value=st.rm;i.setAttribute("aria-label","Hatırlatma saati");i.oninput=function(){if(i.value)st.rm=i.value};w.appendChild(i)}if((st.rm||st.rb!==undefined)&&ntfP()==="denied")w.appendChild(el("p","wdh","Bildirim izni kapalı. iPhone Ayarlar › Bildirimler › Görev Diyarı'ndan aç."))}r();return w}
/* Önümüzdeki 7 günün hatırlatmaları. iOS en fazla 64 bildirim tutar, 40'ı buraya ayrıldı */
function qRemPlan(now){var L=[];data.quests.forEach(function(q){if(q.due){if(q.rb!==undefined&&!q.d)L.push({at:dueMs(q)-q.rb*60000,title:"🔔 "+q.n,body:q.rb===1440?"Son tarihine 1 gün kaldı.":q.rb===60?"Son tarihine 1 saat kaldı.":"Son tarihi şimdi doluyor."});return}if(!q.rm)return;var hm=q.rm.split(":");for(var i=0;i<7;i++){var x=new Date(now);x.setDate(x.getDate()+i);x.setHours(+hm[0],+hm[1],0,0);if(!i&&qDone(q)||q.wd&&q.wd.indexOf(x.getDay())<0)continue;L.push({at:+x,title:"🔔 "+q.n,body:"Başlamak için 5 dakikalık bir odak yeter."})}});return L.filter(function(x){return x.at>now}).sort(function(a,b){return a.at-b.at}).slice(0,40)}
reminderPlan=(function(f){return function(now){return f(now).concat(qRemPlan(now))}})(reminderPlan);
/* ---- Düzenleme. Ad ya da açıklama değişince ödül yeniden hesaplanır. Bitmiş ya da gecikmiş görevin zamanı değişmez ---- */
function qEdit(q){var lock=qDone(q)||lateDays(q)>=0,st={n:q.n,ds:q.ds||"",rep:q.due?0:q.wd?2:1,wd:(q.wd||[1,3,5]).slice(),due:q.due||"",rm:q.rm||""},s=sheet("✏️","Görevi düzenle"),bx=s.bx,i=el("input","qwi"),ta=el("textarea","qwi"),rw=el("p","focr"),z=el("div","qez"),b1;if(q.rb!==undefined)st.rb=q.rb;s.classList.add("qed");
i.maxLength=80;i.value=st.n;i.setAttribute("aria-label","Görevin adı");ta.maxLength=240;ta.rows=2;ta.value=st.ds;ta.placeholder="Açıklama (isteğe bağlı)";bx.appendChild(i);bx.appendChild(ta);
function same(){return i.value.trim()===q.n&&ta.value.trim()===(q.ds||"")}
function chk(){var J=same()?{xp:q.r,g:q.g||q.r,t:q.t||"",st:q.st}:judge(i.value+" "+ta.value);rw.textContent=ST[J.st].e+" "+(J.t?J.t+" · ":"")+"⭐ "+J.xp+" XP · 🪙 "+J.g;b1.disabled=!i.value.trim()||!lock&&(st.rep===2&&!st.wd.length||!st.rep&&!(st.due&&(st.due===q.due||new Date(st.due)>Date.now())))}
i.oninput=ta.oninput=function(){chk()};
function ren(){z.innerHTML="";if(lock)z.appendChild(el("p","wdh",qDone(q)?"Biten görevin zamanını geri almadan değiştiremezsin.":"Son tarihi geçen görevin zamanı değişmez."));else{var g=el("div","qwog");[[1,"🔁","Her gün"],[2,"🗓️","Belirli günler"],[0,"📅","Son tarihli"]].forEach(function(x){var b=el("button","qwo"+(st.rep===x[0]?" on":""));b.type="button";b.appendChild(el("span",null,x[1]));b.appendChild(el("b",null,x[2]));b.onclick=function(){st.rep=x[0];ren();chk()};g.appendChild(b)});z.appendChild(g);if(st.rep===2)z.appendChild(wdPick(st.wd,chk));if(!st.rep){var di=el("input","qwi");di.type="datetime-local";di.value=st.due;di.setAttribute("aria-label","Son tarih");di.oninput=function(){st.due=di.value;chk()};z.appendChild(di)}}
if(!q.due||!lock)z.appendChild(rmPick(st))}
bx.appendChild(z);bx.appendChild(rw);ren();
b1=s.nav("Vazgeç","Kaydet",function(){if(data.quests.indexOf(q)<0){s.cl();return}if(!same()){var J=judge(i.value+" "+ta.value);q.n=i.value.trim();q.ds=ta.value.trim();q.st=J.st;q.r=J.xp;q.g=J.g;q.t=J.t;q.w=J.why}
if(!lock){var od=!!q.due;q.due=st.rep?"":st.due;if(st.rep===2&&st.wd.length<7)q.wd=st.wd.slice();else delete q.wd;if(od!==!!q.due){q.d="";q.ip="";delete q.fo;if(q.due){(data.chn||[]).forEach(function(c){c.q=c.q.filter(function(x){return x!==q.id})});data.chn=(data.chn||[]).filter(function(c){return c.q.length>1})}}}
if(!q.due||!lock)rmSet(q,st);save();s.cl();draw();toast("✏️ Görev güncellendi")});
if(q.due){var db=ekBtn("sm","🗑️ Görevi sil");db.onclick=function(){if(!db._a){db._a=1;db.textContent="Silmek için tekrar dokun";return}s.remove();act("del",q.id)};bx.appendChild(db)}chk()}
/* ---- Arkadaş onayı (20-arkadas.js çağırır). K = {id, n, st, got}: aynı XP ve altın bir kez daha. Görev silinmiş olabilir */
function qAskOk(q){return qDone(q)&&!!q.got&&!q.got.no&&q.got.x>0&&qFocOk(q)}
function qDouble(K){var x=Math.max(0,Math.round(K.got.x||0)),g=Math.max(0,Math.round(K.got.g||0));data.xp+=x;data.gold+=g;inc("xp",x);inc("gold",g);if(ST[K.st])data.sx[K.st]=(data.sx[K.st]||0)+x;addLog("🤝 Arkadaş onayı: "+K.n+" (+"+x+" XP, +"+g+" altın)");pushRw("🤝 Onaylandı: "+K.n,[{e:"⭐",t:"+"+x+" XP",r:2},{e:"🪙",t:g+" altın",r:2}],2);save();return{x:x,g:g}}
[[1,"Kanıtı cebinde",40],[25,"Kanıtın gücü",200],[100,"Şüpheye yer yok",700]].forEach(function(q){ekAch("prf_"+q[0],"Görev","✅",q[1],q[0]+" kanıtlı görev bitir",function(){return C("prf")},q[0],q[2])});
