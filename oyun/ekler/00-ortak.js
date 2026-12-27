/* ---- Eklerin ortak yardımcıları ---- */
function clamp(v,a,b){return Math.max(a,Math.min(b,v))}
/* Aynı anahtar hep aynı sayıyı verir (0-1). Haftalık ve günlük içerik bununla üretilir */
function seedR(key){var h=2166136261,i;for(i=0;i<key.length;i++){h^=key.charCodeAt(i);h=Math.imul(h,16777619)}return function(){h+=0x6D2B79F5;var t=Math.imul(h^h>>>15,h|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296}}
function ekBtn(cl,t,a,v,off){var b=el("button","btn"+(cl?" "+cl:""),t);b.type="button";if(a)b.dataset.a=a;if(v!==undefined)b.dataset.v=v;b.disabled=!!off;return b}
function ekBar(p,c){var d=el("div","ekbar"),i=el("i");i.style.width=clamp(p*100,0,100).toFixed(1)+"%";if(c)i.style.background=c;d.appendChild(i);return d}
function ekKeep(f){var v=$("view"),y=v.scrollTop;if(f)f();drawView();v.scrollTop=y}
function qById(id){return data.quests.filter(function(q){return q.id===id})[0]}
function pushRw(t,L,rar){popQ.push(function(){rwShow(t,L,function(){if(document.body.classList.contains("open"))drawView()},rar)})}
/* Her ekran çizildikten sonra haber verir: ekOn("drawn", function(sekme, v){...}) */
drawView=(function(f){return function(){f();ekRun("drawn",tab,$("view"))}})(drawView);
/* Yeni başarımlar buildAch bittikten sonra eklenir: ekAch(id, bölüm, simge, ad, açıklama, sayaç, hedef, altın) */
var ekA=[];function ekAch(id,cat,e,n,d,get,goal,g){ekA.push([id,cat,e,n,d,get,goal,g])}
buildAch=(function(f){return function(){f();ekA.forEach(function(q){var a={id:q[0],cat:q[1],e:q[2],n:q[3],d:q[4],get:q[5],goal:q[6],k:ACH.length,rw:{g:q[7],x:Math.round(q[7]*.5)}};ACH.push(a);ACHI[a.id]=a})}})(buildAch);
