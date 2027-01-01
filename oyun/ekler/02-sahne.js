/* ---- Sahneler: köy, ev, çiftlik, harita, pazar. Sahne yalnızca içindekiler değişince çizilir ve tuvalde kalır.
   Resme (PNG) çevrilmez: çevirme her dokunuşta işin yarısını alıyor ve telefonu ısıtıyordu.
   sceneEl(kutular, noktalar, sınıf, {zm: yakınlaştırma anahtarı, nt: gece, tap: function(sahne, x%, y%)})
   noktalar = [[x, y, z, eylem, değer, yazı, sınıf, okunan ad]] ---- */
var SCN=[],SCZ={};
function scnNight(){var h=new Date().getHours();return h>=20||h<6}
function scnGet(m,cls,px,nt){var key=cls+px+(nt?"n":"")+JSON.stringify(m),i,S;for(i=0;i<SCN.length;i++)if(SCN[i].key===key&&!SCN[i].G.cv.isConnected){S=SCN.splice(i,1)[0];SCN.unshift(S);return S.G}
var G=null;try{G=glPrev({px:px,ax:cls.split(" ")[0]==="rm"?-32:-34,m:m})}catch(e){}if(!G)return null;
if(nt){var c=G.cv.getContext("2d");c.globalCompositeOperation="source-atop";c.fillStyle="rgba(14,16,66,.42)";c.fillRect(0,0,px,px);c.globalCompositeOperation="lighter";m.forEach(function(q){if(!q[8]||q[3]*q[4]<20)return;var a=G.at(q[0],q[1],q[2]),x=a[0]/100*px,y=a[1]/100*px,r=px*.035,g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,"rgba(255,206,110,.42)");g.addColorStop(1,"rgba(255,190,90,0)");c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2)});c.globalCompositeOperation="source-over"}
SCN.unshift({key:key,G:G});SCN.length=Math.min(SCN.length,4);return G}
function sceneEl(m,pts,cls,o){o=o||{};cls=cls||"";var z=o.zm?SCZ[o.zm]=SCZ[o.zm]||{k:1,x:.5,y:.5}:null,box=el("div","scn "+cls+(o.nt?" nt":"")),G=scnGet(m,cls,z&&z.k>1.3?1500:900,o.nt);
if(!G){var d=el("div");d.innerHTML=itemSVG({s:"mon",n:"",m:m});box.appendChild(d.firstChild);return box}
box.appendChild(G.cv);pts.forEach(function(p){var c=G.at(p[0],p[1],p[2]),b=el("button",p[6]||null,p[5]||"");b.type="button";b.style.left=c[0]+"%";b.style.top="calc(50% + "+(c[1]-50)+"cqw)";b.dataset.a=p[3];b.dataset.v=p[4];b.setAttribute("aria-label",p[7]||p[5]||"");box.appendChild(b)});
if(o.tap)box.onclick=function(e){if(e.target.closest("button"))return;var R=G.cv.getBoundingClientRect();o.tap(G,(e.clientX-R.left)/R.width*100,(e.clientY-R.top)/R.height*100)};
if(!z)return box;
/* İki parmakla yakınlaştırma: sahnenin genişliği değişir, yazılar aynı boyda kalır. Tek parmakla gezdirmeyi tarayıcının kendi kaydırması yapar.
   Parmaklar kalkınca sahne bir kez daha ince çizilir, hareket sırasında çizilmez */
var w=el("div","scw"),s=el("div","scs"),P=null,rf=0,t1=0;s.style.aspectRatio="1/"+({ky:.8,rm:.92}[cls.split(" ")[0]]||.72);s.appendChild(box);w.appendChild(s);
function size(){box.style.width=z.k*100+"%";s.classList.toggle("on",z.k>1);box.classList.toggle("big",z.k>1.5)}
function keep(){z.x=s.scrollLeft/Math.max(1,s.scrollWidth-s.clientWidth);z.y=s.scrollTop/Math.max(1,s.scrollHeight-s.clientHeight)}
function two(e){var a=e.touches[0],b=e.touches[1],R=s.getBoundingClientRect();return{d:Math.max(20,Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)),x:(a.clientX+b.clientX)/2-R.left,y:(a.clientY+b.clientY)/2-R.top}}
function start(e){if(e.touches.length!==2)return;if(e.cancelable)e.preventDefault();var q=two(e);P={d:q.d,k:z.k,u:(s.scrollLeft+q.x)/z.k,v:(s.scrollTop+q.y)/z.k,q:q}}
function move(e){if(!P||e.touches.length<2)return;if(e.cancelable)e.preventDefault();P.q=two(e);if(!rf)rf=requestAnimationFrame(step)}
function step(){rf=0;if(!P)return;z.k=clamp(P.k*P.q.d/P.d,1,3.5);size();s.scrollLeft=P.u*z.k-P.q.x;s.scrollTop=P.v*z.k-P.q.y}
function end(e){if(!P||e.touches.length>1)return;if(rf){cancelAnimationFrame(rf);step()}P=null;t1=Date.now();if(z.k<1.08){z.k=1;size()}keep();if(z.k>1.3&&G.cv.width<1500){var H=scnGet(m,cls,1500,o.nt);if(H){G.cv.replaceWith(H.cv);G=H}}}
s.addEventListener("touchstart",start,{passive:false});s.addEventListener("touchmove",move,{passive:false});s.addEventListener("touchend",end);s.addEventListener("touchcancel",end);s.addEventListener("gesturestart",function(e){e.preventDefault()});
w.addEventListener("click",function(e){if(P||Date.now()-t1<350){e.stopPropagation();e.preventDefault()}},true);
size();if(z.k>1)setTimeout(function(){s.scrollLeft=z.x*(s.scrollWidth-s.clientWidth);s.scrollTop=z.y*(s.scrollHeight-s.clientHeight)},0);s.addEventListener("scroll",function(){if(!P&&s.isConnected&&s.scrollWidth)keep()},{passive:true});return w}
/* Dokunulan yere en yakın nokta. L = [[x, y, z, değer]] */
function scnNear(G,x,y,L,mx){var b=null,d=mx||9;L.forEach(function(q){var c=G.at(q[0],q[1],q[2]),k=Math.hypot(c[0]-x,c[1]-y);if(k<d){d=k;b=q[3]}});return b}
/* Seçenek düğmeleri: L = [[değer, yazı, kapalı]] */
function chipRow(L,on,f,cl){var d=el("div","chp"+(cl?" "+cl:""));L.forEach(function(q){var b=el("button",q[0]===on?"on":null,q[1]);b.type="button";if(q[2])b.classList.add("no");b.onclick=function(e){e.stopPropagation();f(q[0])};d.appendChild(b)});return d}
function costBox(L){var d=el("div","cost");L.forEach(function(q){var x=el("div","cr"+(q[1]>=q[2]?"":" no"));x.appendChild(el("span",null,q[0]));x.appendChild(el("b",null,q[1]+" / "+q[2]));d.appendChild(x)});return d}
