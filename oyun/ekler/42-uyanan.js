/* ---- 42. Uyanan silah. Kuşanılan silah kullanıldıkça ruh puanı toplar, seviye atlar, 3, 6 ve 10. seviyede patron parçalarıyla uyanır.
   Puan: canavar 1, patron ve muhafız 8, ödüllü görev 5. Her seviye %1 hasar. Uyanınca görünüşü değişir ve özel güç kazanır.
   data.uw = {silah kimliği: {x: puan, s: uyanış aşaması 0-3, g: güç}}. Silah satılsa da ruhu kalır ve başka silaha aktarılabilir ---- */
var UWL=[3,6,10],UWN=["Uyuyan","Kıpırdayan","Uyanmış","Efsanevi"],UWC=[[2,300],[4,1200],[8,4000]],UWM=["pboy","pkan","pzir"],UWS="🌟",
UWG={kan:{n:"Kan susuzluğu",e:"🩸",c:"#ff4a5e",k:"ls",v:.04,d:"Verdiğin hasarın %4'ü kadar can kazanırsın"},sim:{n:"Şimşek ağzı",e:"⚡",c:"#ffd54a",k:"crit",v:.06,d:"Kritik şansın %6 artar"},ejd:{n:"Ejder öfkesi",e:"🔥",c:"#ff8a2a",k:"dmg",v:.08,d:"Hasarın %8 artar"}},
UWP=["Seçtiğin güç silaha yerleşir","Yankı: her 5. vuruşun ×1.8","Ruh dalgası: her 4. vuruşta bütün düşmanlara ek vuruş"];
function uwX(l){return 12*l*(l-1)}
function uwLv(x){var l=1;while(l<10&&x>=uwX(l+1))l++;return l}
function uwD(id){return id&&data.uw&&data.uw[id]||null}
function uwE(){var i=B(data.eq.weapon||"");return i&&i.s==="weapon"?i:null}
function uwQ(){var i=uwE();return i&&uwD(i.id)}
function uwAdd(n){var i=uwE();if(!i||TUT)return;data.uw=data.uw||{};var D=data.uw[i.id]=data.uw[i.id]||{x:0,s:0},a=uwLv(D.x),b;D.x+=n;b=uwLv(D.x);if(b>a){addLog("🌟 "+i.n+" "+b+". ruh seviyesine çıktı");if(battle)popHero(UWS+" Silah ruhu "+b+". seviye","km");else toast(UWS+" "+i.n+" "+b+". ruh seviyesine çıktı");if(UWL.indexOf(b)>=0&&D.s<=UWL.indexOf(b))setTimeout(function(){toast(UWS+" Silahın uyanmaya hazır: Kahraman › Gelişim › Silah ruhu")},battle?2600:1800)}}
function uwHas(){return UWM.reduce(function(a,k){return a+(data.mat[k]||0)},0)}
/* Sıradaki uyanış: seviye, parça ve altın tamam mı */
function uwNext(D){var s=D?D.s:0;return s<3?{s:s,l:UWL[s],p:UWC[s][0],g:UWC[s][1]}:null}
function uwOk(D){var q=uwNext(D);return !!(q&&D&&uwLv(D.x)>=q.l&&uwHas()>=q.p&&data.gold>=q.g)}
ekOn("stats",function(o){var D=uwQ();if(!D)return;o.dmg+=.01*(uwLv(D.x)-1);var G=D.s>0&&UWG[D.g];if(G)o[G.k]+=G.v});
/* Puan kaynakları */
var hitMon42=hitMon;hitMon=function(m,d,now,cr,col){var o=m.dead;hitMon42(m,d,now,cr,col);if(!o&&m.dead&&m.gob===undefined&&battle&&!battle.arn)uwAdd(m.gd||battle.boss?8:1)};
ekOn("done",function(q,got){if(got)uwAdd(5)});
/* Savaştaki güçler: her 5. vuruş güçlü, her 4. vuruşta dalga */
var heroHitBase42=heroHitBase;heroHitBase=function(t){return heroHitBase42(t)*(battle&&battle.uw5?1.8:1)};
var heroAct42=heroAct;heroAct=function(now){var b=battle,D=uwQ();if(!D||D.s<2||!alive().length)return heroAct42(now);b.uwn=(b.uwn||0)+1;b.uw5=b.uwn%5===0;if(b.uw5)popHero(UWS+" Yankı ×1.8","km");try{heroAct42(now)}finally{b.uw5=0}
if(D.s>2&&b.uwn%4===0&&battle===b)b.uwq=now+300};
function uwGo(b,now){b.uwq=0;var A=alive(),D=uwQ(),c=D&&UWG[D.g]?UWG[D.g].c:"#ffd54a";if(b.end||!A.length)return;popHero(UWS+" Ruh dalgası","km");if(fxOn()){fxGring(performance.now(),620,[0,0],20,190,c,1,12,2);fxShake(6,260);fxHot(400)}A.forEach(function(m){hitMon(m,heroHitBase(m)*.6,now,false,c)});hpSet(false)}
var battleTick42=battleTick;battleTick=function(now){var b=battle;if(b&&b.uwq&&b.now&&now>=b.uwq)uwGo(b,now);battleTick42(now)};
/* Görünüş: 1. aşamada parlayan damarlar, 2. aşamada çevresinde ruh taşları, 3. aşamada kanatçıklar ve sivri uç. Ekler en büyük parçanın (ağız, sap) kendi ekseninde durur, parçanın eğimi (q[7]) hesaba katılır */
function uwMod(L,D){var s=D?D.s:0,c=D&&UWG[D.g]?UWG[D.g].c:"#ffd54a",V=-1,vi=0,R,q,r,x,o,n,w;if(!s)return L;L.forEach(function(q,j){var v=q[3]*q[4]*q[5]*Math.max(q[4],q[5]);if(v>V){V=v;vi=j}});q=L[vi];r=(q[7]||0)*Math.PI/180;x=q[4]>=q[5]?4:5;o=9-x;n=q[x];w=q[o]/2;
R=L.map(function(p,j){p=p.slice();if(j===vi||s>2&&!p[8]&&p[3]*p[4]*p[5]>q[3]*q[4]*q[5]*.3)p[8]=c;return p});
/* t: boyunca konum (-.5 ile .5), d: yana kayma, b: en, h: boy, k: kalınlık */
function p(t,d,b,h,k){var u=x===4?t*n:0,z=x===4?0:t*n;R.push([q[0]+d,q[1]+u*Math.cos(r)+z*Math.sin(r),q[2]-u*Math.sin(r)+z*Math.cos(r),b,x===4?h:k,x===4?k:h,c,q[7]||0,c])}
w=q[3]/2;var k=q[o]+1.6;[-.12,.1,.32].forEach(function(t){p(t,0,Math.max(2,w*1.1),3.4,k)});
if(s>1)[[-.2,w+5],[.05,-w-6],[.28,w+6]].forEach(function(e){p(e[0],e[1],3.6,6,3.6)});
if(s>2)[[-.34,w+4,9,4],[-.27,w+8,4,8],[-.34,-w-4,9,4],[-.27,-w-8,4,8]].forEach(function(e){p(e[0],e[1],e[2],e[3],3.4)}),p(.54,0,Math.max(2.4,w*.9),n*.08+4,q[o]+.8);return R}
var buildHero42=buildHero;buildHero=function(eq){var i=eq&&eq.weapon&&B(eq.weapon),D=i&&uwD(i.id),m;if(!D||!D.s)return buildHero42(eq);m=i.m;i.m=uwMod(m,D);try{return buildHero42(eq)}finally{i.m=m}};
/* Ekran */
function uwPv(i,D){return D&&D.s?{id:i.id+"~u"+D.s+D.g,s:"weapon",n:i.n,r:i.r,m:uwMod(i.m,D)}:i}
EK.view.uyn=function(v){var i=uwE(),D=i&&uwD(i.id)||{x:0,s:0};v.appendChild(phead("🌟","Silah ruhu","Kuşandığın silah kullandıkça güçlenir: canavar 1, patron 8, ödüllü görev 5 ruh puanı verir. Her seviye %1 hasar katar. 3, 6 ve 10. seviyede silahını patron parçalarıyla uyandırabilirsin. Parçalar patron savaşlarında boynuz, kanat ya da zırh kırınca düşer. Silah değiştirirsen ruhu altınla yeni silaha aktarabilirsin.",null));
if(!i){v.appendChild(el("div","qempty","⚔️ Önce çantandan bir silah kuşan."));return}
var l=uwLv(D.x),N=uwNext(uwD(i.id)),G=UWG[D.g],c=el("div","uwc"),pv=preview(uwPv(i,D));c.style.setProperty("--dc",G?G.c:"#8a7ab8");pv.classList.add("uwp");c.appendChild(el("small",null,UWN[D.s]));c.appendChild(el("b",null,i.n));c.appendChild(pv);c.appendChild(el("i",null,"Ruh seviyesi "+l+(l<10?" · "+(D.x-uwX(l))+"/"+(uwX(l+1)-uwX(l)):" · en yüksek")));c.appendChild(ekBar(l<10?(D.x-uwX(l))/(uwX(l+1)-uwX(l)):1,G?G.c:"#b89cff"));c.appendChild(el("p",null,"⚔️ +%"+(l-1)+" hasar"+(G?" · "+G.e+" "+G.n:"")));v.appendChild(c);
var g=el("div","uws");UWL.forEach(function(q,k){var d=el("div",D.s>k?"on":N&&N.s===k?"unx":""),t=el("div");d.appendChild(el("span",null,D.s>k?(k?UWS:G?G.e:UWS):"🔒"));t.appendChild(el("b",null,q+". seviye"));t.appendChild(el("small",null,k===0&&D.s?G.n+": "+G.d:UWP[k]));d.appendChild(t);g.appendChild(d)});v.appendChild(g);
if(N){var h=uwHas(),ok=uwOk(uwD(i.id));v.appendChild(dnRow("💥","Uyandır: "+UWN[N.s+1],(l>=N.l?"✓":"✕")+" "+N.l+". ruh seviyesi · "+(h>=N.p?"✓":"✕")+" "+N.p+" patron parçası ("+h+") · "+(data.gold>=N.g?"✓":"✕")+" "+N.g+" altın",ekBtn(ok?"p":"","Uyandır","uwu","",!ok)));var ms=el("div","uwm");UWM.forEach(function(k){ms.appendChild(el("span",null,MAT[k][1]+" "+(data.mat[k]||0)+" "+MAT[k][0]))});v.appendChild(ms)}
var T=Object.keys(data.uw||{}).filter(function(k){return k!==i.id&&data.uw[k].x>=uwX(2)&&B(k)}).sort(function(a,b){return data.uw[b].x-data.uw[a].x}).slice(0,6);if(T.length){v.appendChild(el("div","sec2","Ruhu aktar"));T.forEach(function(k){var q=data.uw[k],f=200+100*uwLv(q.x);v.appendChild(dnRow(q.s?UWS:"🗡️",B(k).n,uwLv(q.x)+". seviye · ruhun %80'i geçer, bu silahta ruh kalmaz",ekBtn("","🪙 "+f,"uwt",k,data.gold<f)))})}};
function uwDone(i,D){save();buildHero(data.eq);drawHero();sfx("rare");fireworks();addLog("🌟 "+i.n+" uyandı: "+UWN[D.s]);rwShow(UWS+" "+UWN[D.s]+" silah",[{pv:uwPv(i,D),t:i.n,r:Math.min(4,D.s+1)},{e:D.s===1?UWG[D.g].e:UWS,t:D.s===1?UWG[D.g].n:UWP[D.s-1].split(":")[0],r:3}],function(){ekKeep()},4)}
function uwPay(D){var q=uwNext(D),n=q.p,K=UWM.slice();data.gold-=q.g;while(n-->0){K.sort(function(a,b){return(data.mat[b]||0)-(data.mat[a]||0)});data.mat[K[0]]--}D.s++;inc("uw"+D.s)}
EK.act.uwu=function(){var i=uwE(),D=i&&uwD(i.id);if(!uwOk(D))return true;if(D.s){uwPay(D);uwDone(i,D);return true}
var o=sheet("🌟","Silahına bir güç seç","Seçtiğin güç kalıcıdır.");Object.keys(UWG).forEach(function(k){var G=UWG[k],b=el("button","uwk");b.type="button";b.style.setProperty("--dc",G.c);b.appendChild(el("span",null,G.e));var t=el("div");t.appendChild(el("b",null,G.n));t.appendChild(el("small",null,G.d));b.appendChild(t);b.onclick=function(){if(!uwOk(D)||D.s)return;D.g=k;uwPay(D);o.cl();uwDone(i,D)};o.bx.appendChild(b)});return true};
EK.act.uwt=function(k){var i=uwE(),q=uwD(k),f=q&&200+100*uwLv(q.x),D;if(!i||!q||k===i.id||data.gold<f)return true;data.gold-=f;D=data.uw[i.id]=data.uw[i.id]||{x:0,s:0};D.x+=Math.floor(q.x*.8);if(q.s>D.s){D.s=q.s;D.g=q.g}delete data.uw[k];save();buildHero(data.eq);drawHero();sfx("rare");toast(UWS+" Ruh "+i.n+" silahına geçti");addLog("🌟 Silah ruhu aktarıldı: "+i.n);ekKeep();return true};
EK.menu.char=(EK.menu.char||[]).concat({v:"uyn",e:"🌟",n:"Silah ruhu"});SEC.char.forEach(function(q){if(q[2].indexOf("sk")>=0)q[2].push("uyn")});
EK.dot.uyn=function(){return uwOk(uwQ())};ekOn("note",function(add){if(uwOk(uwQ()))add("uyn","🌟","Silahın uyanmaya hazır")});
LES.uyn={e:"🌟",n:"Silah ruhu",d:"Silahını uyandır, güç kazandır",s:[{on:"tab:uyn",at:vq(".uwc"),h:"Silahının ruhu",p:["Kuşandığın silah savaştıkça ve sen görev yaptıkça seviye atlar.","Patron parçalarıyla uyandırınca yeni bir güç ve görünüş kazanır."]}]};
[[1,"Uyanış",150,1],[1,"Yankıyan çelik",900,2],[1,"Efsane silah",4000,3]].forEach(function(q){ekAch("uw_"+q[3],"Zindan","🌟",q[1],["Silahını ilk kez uyandır","Bir silahı 2. aşamaya uyandır","Bir silahı efsanevi yap"][q[3]-1],function(){return C("uw"+q[3])},1,q[2])});
if(typeof ARAK==="object"&&ARAK)ARAK.uyn="silah ruh uyanış uyandır seviye güç aktar";
