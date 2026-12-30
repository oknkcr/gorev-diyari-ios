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
function sceneEl(m,pts,cls,o){o=o||{};cls=cls||"";var z=o.zm&&SCZ[o.zm],big=z&&z.on,box=el("div","scn "+cls+(o.nt?" nt":"")+(big?" big":"")),G=scnGet(m,cls,big?1500:900,o.nt);
if(!G){var d=el("div");d.innerHTML=itemSVG({s:"mon",n:"",m:m});box.appendChild(d.firstChild);return box}
box.appendChild(G.cv);pts.forEach(function(p){var c=G.at(p[0],p[1],p[2]),b=el("button",p[6]||null,p[5]||"");b.type="button";b.style.left=c[0]+"%";b.style.top="calc(50% + "+(c[1]-50)+"cqw)";b.dataset.a=p[3];b.dataset.v=p[4];b.setAttribute("aria-label",p[7]||p[5]||"");box.appendChild(b)});
if(o.tap)box.onclick=function(e){if(e.target.closest("button"))return;var R=G.cv.getBoundingClientRect();o.tap(G,(e.clientX-R.left)/R.width*100,(e.clientY-R.top)/R.height*100)};
if(!o.zm)return box;
/* Yakınlaştırma: sahne büyür, parmakla gezdirmeyi tarayıcının kendi kaydırması yapar */
var w=el("div","scw"),s=el("div","scs"+(big?" on":"")),b=el("button","scz",big?"➖":"🔍");s.appendChild(box);w.appendChild(s);b.type="button";b.setAttribute("aria-label",big?"Uzaklaştır":"Yakınlaştır");b.onclick=function(e){e.stopPropagation();SCZ[o.zm]={on:!big,x:.5,y:.5};var n=sceneEl(m,pts,cls,o);w.replaceWith(n)};w.appendChild(b);
if(big){setTimeout(function(){s.scrollLeft=z.x*(s.scrollWidth-s.clientWidth);s.scrollTop=z.y*(s.scrollHeight-s.clientHeight);s.onscroll=function(){z.x=s.scrollLeft/Math.max(1,s.scrollWidth-s.clientWidth);z.y=s.scrollTop/Math.max(1,s.scrollHeight-s.clientHeight)}},0)}return w}
/* Dokunulan yere en yakın nokta. L = [[x, y, z, değer]] */
function scnNear(G,x,y,L,mx){var b=null,d=mx||9;L.forEach(function(q){var c=G.at(q[0],q[1],q[2]),k=Math.hypot(c[0]-x,c[1]-y);if(k<d){d=k;b=q[3]}});return b}
/* Seçenek düğmeleri: L = [[değer, yazı, kapalı]] */
function chipRow(L,on,f,cl){var d=el("div","chp"+(cl?" "+cl:""));L.forEach(function(q){var b=el("button",q[0]===on?"on":null,q[1]);b.type="button";if(q[2])b.classList.add("no");b.onclick=function(e){e.stopPropagation();f(q[0])};d.appendChild(b)});return d}
function costBox(L){var d=el("div","cost");L.forEach(function(q){var x=el("div","cr"+(q[1]>=q[2]?"":" no"));x.appendChild(el("span",null,q[0]));x.appendChild(el("b",null,q[1]+" / "+q[2]));d.appendChild(x)});return d}
