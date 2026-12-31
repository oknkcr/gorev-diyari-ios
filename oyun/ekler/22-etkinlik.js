/* ---- 22. Sağdaki etkinlikler. Yalnızca şu an yapılabilenler görünür; ödülü hazır olanlar üstte ve kırmızı noktalı. Sığmayanlar "Bugün" ekranında ---- */
/* n: bildirim satırındaki karşılığı, o satırda tekrarlanmaz */
var ETK=[
{v:"day",e:"📅",n:"Hediye",t:"Günlük hediye",on:function(){return dlState().can},hot:1},
{v:"whl",e:"🎡",n:"Çark",t:"Şans çarkı",on:function(){return data.wh!==today()},hot:1},
{v:"evn",e:"🎉",n:"Şenlik",t:"Şenlik",on:function(){return evtOn().length>0},hot:function(){return !!evtWait()}},
{v:"sea",e:"🏅",n:"Sezon",t:"Sezon ödülü",on:function(){return tabDot("sea")},hot:1},
{v:"lon",e:"🤝",n:"Lonca",t:"Ortak patron ödülü",on:function(){return !!lnRdy()},hot:1},
{v:"cft",e:"🌾",n:"Hasat",t:"Ekinler hasada hazır",on:function(){return cfRdy()>0},hot:1},
{v:"koy",e:"🏘️",n:"Köy",t:"Köyde işin var",on:function(){return btRdy()||rdRdy()},hot:1,k:["isk","rd"]},
{v:"zd",e:"💀",n:"Zindan",t:"Zindan katları",on:function(){return data.en>=2&&!data.work}},
{v:"bos",e:"👑",n:"Patron",t:"Haftalık patron",on:function(){return data.bw!==weekIx()&&data.en>=3&&!data.work}},
{v:"lab",e:"🌀",n:"Labirent",t:"Haftalık labirent",on:function(){return EK.dot.lab()}},
{v:"job",e:"⛏️",n:"İş",t:"Kahramanı işe gönder",on:function(){return !data.work}},
{v:"fsh",e:"🎣",n:"Balık",t:"Balık tut",on:function(){return fshL()>0}},
{v:"*top",e:"🎾",n:"Top",t:"Yoldaşla top oyunu",on:function(){return !!data.eq.pet&&plLeft()>0},f:function(){petPlay()}}];
function etkL(){return ETK.filter(function(q){return q.on()}).map(function(q){return{q:q,h:typeof q.hot==="function"?q.hot():!!q.hot}}).sort(function(a,b){return b.h-a.h})}
function etkGo(q){bubOpen(false);if(q.f)q.f();else openPanel(q.v)}
var etkB=null,etkK="";
function etkTick(){if(!etkB){etkB=el("div","etk");etkB.id="etk";document.body.appendChild(etkB)}
var no=!data.named||data.tut===1||TUT||battle,L=no?[]:etkL(),B=document.body,h=innerHeight,top=126+(parseFloat(getComputedStyle(B).getPropertyValue("--sat"))||0),mx=no?0:Math.max(2,Math.floor((footY()-60-top)/52)),n=L.length>mx?mx-1:L.length,k=mx+h+"|"+L.map(function(x){return x.q.v+(x.h?1:0)}).join();
if(k===etkK)return;etkK=k;etkB.innerHTML="";
L.slice(0,n).forEach(function(x){var b=el("button",x.h?"hot":null);b.type="button";b.dataset.e=x.q.v;b.setAttribute("aria-label",x.q.t);b.appendChild(el("i",null,x.q.e));b.appendChild(el("span",null,x.q.n));b.onclick=function(){etkGo(x.q)};etkB.appendChild(b)});
if(L.length>n){var m=el("button","etm","+"+(L.length-n));m.type="button";m.setAttribute("aria-label",(L.length-n)+" etkinlik daha");m.onclick=function(){bubOpen(false);openPanel("evt")};etkB.appendChild(m)}}
/* Bildirim satırında, sağda zaten duranlar gösterilmez */
EK.act2=function(id){return etkL().some(function(x){return x.q.v===id||(x.q.k||[]).indexOf(id)>=0})};
var navDots22=navDots;navDots=function(){navDots22();etkTick()};
/* "Bugün" ekranının sonunda hepsi */
var drawEvt22=drawEvt;drawEvt=function(v){drawEvt22(v);var L=etkL().filter(function(x){return["day","whl","sea","bos"].indexOf(x.q.v)<0});if(!L.length)return;L.forEach(function(x){var c=el("button","evc"+(x.h?" rdy":""));c.type="button";c.style.setProperty("--ec","#8a6cff");c.appendChild(el("span","evi",x.q.e));var t=el("div","evt");t.appendChild(el("b",null,x.q.n));t.appendChild(el("small",null,x.q.t));c.appendChild(t);c.appendChild(el("span","evg",x.h?"Hazır":"›"));c.onclick=function(){etkGo(x.q)};v.appendChild(c)})};
