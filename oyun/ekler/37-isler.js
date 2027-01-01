/* ---- 37. İşler ekranı: dört meslek kartı, seçilenin sahnesi, çıkabilecek malzemeler, süre ve tek "gönder" düğmesi ---- */
var ISC={mine:["#1d1838","#6a5596"],wood:["#12301f","#3f8350"],leather:["#351c10","#a5683a"],herb:["#10332c","#6da24c"]},isH=1;
function isPrp(j){return preview({id:"is_"+j,n:JOBS[j].n,m:WVIS[j].prop})}
/* roll() ile aynı ağırlıklar: her malzemenin çıkma ihtimali */
function isOdd(j){var lv=jobLv(j),rb=jb(j).rar||0,t=0,W=JOBS[j].d.map(function(x,i){var w=(x[1]+(i>0?(lv-1)*i*1.5:0))*(i>0?1+rb:1);t+=w;return w});return W.map(function(w){return Math.max(1,Math.round(w/t*100))})}
function isMat(k,t){var d=el("div","ismt");d.style.setProperty("--rc",RAR[MTR[k]||0][1]);d.appendChild(preview(tpIt(tpQ(k))));d.appendChild(el("b",null,MAT[k][0]));if(t)d.appendChild(el("em",null,t));return d}
function isDur(h,k){var mn=Math.max(1,Math.round(h*60*k)),hh=Math.floor(mn/60),mm=mn%60;return(hh?hh+" sa":"")+(hh&&mm?" ":"")+(mm?mm+" dk":"")}
drawJob=function(v){var w=data.work,j=F("isj",w?w.j:"mine"),J,L,a,b,CW,k,c,s,t,g;if(!JOBS[j])j="mine";
v.appendChild(phead("⛏️","İş","Bir iş ve süre seç, oyun kapalıyken de sürer. İş sırasında görev tamamlayamaz ve savaşamazsın."));
if(w){c=el("div","isc isw");c.style.setProperty("--a",ISC[w.j][0]);c.style.setProperty("--b",ISC[w.j][1]);s=el("div","iss");s.appendChild(isPrp(w.j));s.appendChild(el("i","istl",JOBS[w.j].e));t=el("div","isn");t.appendChild(el("b",null,WVIS[w.j].v));a=el("small");a.id="jbl";t.appendChild(a);s.appendChild(t);c.appendChild(s);b=el("div","wt");a=el("i");a.id="jbf";b.appendChild(a);c.appendChild(b);
k=Object.keys(w.bag||{});if(k.length){g=el("div","ism");k.forEach(function(m){g.appendChild(isMat(m,"×"+w.bag[m]))});c.appendChild(g)}
b=el("button","btn wide","İşi bırak");b.type="button";b.dataset.a="wstop";c.appendChild(b);v.appendChild(c);jobTick()}
g=el("div","isg");Object.keys(JOBS).forEach(function(x){var q=el("button",x===j?"on":null);q.type="button";q.setAttribute("aria-pressed",x===j);q.style.setProperty("--a",ISC[x][0]);q.style.setProperty("--b",ISC[x][1]);q.appendChild(isPrp(x));q.appendChild(el("b",null,JOBS[x].n));q.appendChild(el("em",null,"Sv "+jobLv(x)));q.onclick=function(){sfx("tap");data.flt=data.flt||{};data.flt.isj=x;drawView()};g.appendChild(q)});v.appendChild(g);
J=JOBS[j];L=jobLv(j);a=8*(L-1)*(L-1);b=8*L*L;CW=crew(j);k=(1-jb(j).spd)*(1-CW.s);c=el("div","isc jbc");c.style.setProperty("--a",ISC[j][0]);c.style.setProperty("--b",ISC[j][1]);
s=el("div","iss");s.appendChild(isPrp(j));t=el("div","isn");t.appendChild(el("b",null,J.e+" "+J.n));t.appendChild(el("small",null,"Seviye "+L+" · "+((data.jx[j]||0)-a)+" / "+(b-a)+" deneyim"));g=el("i","dqb");g.appendChild(el("i"));g.firstChild.style.width=Math.round(((data.jx[j]||0)-a)/(b-a)*100)+"%";t.appendChild(g);if(CW.n.length)t.appendChild(el("small","ok","🐾 Ekibin: "+CW.n.join(", ")));s.appendChild(t);c.appendChild(s);
var O=isOdd(j);g=el("div","ism");J.d.forEach(function(x,i){var d=isMat(x[0],EN?O[i]+"%":"%"+O[i]);d.appendChild(el("u",null,"×"+(data.mat[x[0]]||0)));g.appendChild(d)});c.appendChild(g);
if(w)c.appendChild(el("p","isx","Kahramanın çalışıyor. İşi bitince buraya gönderebilirsin."));
else{g=el("div","jbd");[[.5,1],[1,1],[4,4],[12,12]].forEach(function(q){var x=el("button",q[0]===isH?"on":null,isDur(q[0],k));x.type="button";x.setAttribute("aria-pressed",q[0]===isH);x.appendChild(el("small",null,q[1]+" malzeme"));if(q[0]===12)x.appendChild(el("i",null,"🥚"));x.onclick=function(){isH=q[0];sfx("tap");drawView()};g.appendChild(x)});c.appendChild(g);
b=el("button","isgo",J.e+" İşe gönder");b.type="button";b.dataset.a="wgo";b.dataset.v=j+":"+isH;c.appendChild(b)}
v.appendChild(c);
b=el("button","tplk");b.type="button";b.appendChild(el("i",null,"🧺"));t=el("div");t.appendChild(el("b",null,"Kendin topla"));t.appendChild(el("small",null,tpL()+" hakkın var, nadir çeşitler yalnızca burada"));b.appendChild(t);b.appendChild(el("span",null,"›"));b.onclick=function(){goTab("tpl")};v.appendChild(b)};
LES.job.s[0].at=vq(".isg");
