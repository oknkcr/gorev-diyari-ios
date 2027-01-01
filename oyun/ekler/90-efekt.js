/* ---- 90. Savaş efektleri: vuruş, yetenek, canavar saldırısı, kamera. Yalnızca görüntü; hasar ve tur kuralları burada değişmez.
   Bütün parçacıklar kahramanı çizen WebGL tuvaline karede en çok iki çizim çağrısıyla eklenir: fxBack (karartma ve yerdeki izler), fxFront (kalan her şey).
   Parçacığın yeri doğduğu andan hesaplanır, kare kare ilerletilmez: bir yetenek başlarken bütün parçaları ileri tarihli doğma anlarıyla bir kerede eklenir.
   Ömrü biten silinir, efekt yokken hiçbir şey çizilmez. Ada göre en sonda durmalı: savaş işlevlerini en dıştan sarar ---- */
var FX={p:[],f:[],g:null,hot:0,sh:null,zm:null,dim:null,stop:0,el:0,spell:null,n:0},FXM=360;
var FXV="attribute vec4 aA;attribute vec3 aB;attribute vec4 aC;uniform vec4 uV;uniform float uP;varying vec3 vB;varying float vT;varying vec4 vC;void main(){vB=aB;vT=aA.w;vC=aC;if(aA.w>6.5&&aA.w<8.5){gl_Position=vec4(aA.xy,-1.0,1.0);return;}float e=uP-aA.z;gl_Position=vec4(((uV.z-uV.x)*e+(aA.x-uV.z)*uP)/uV.x,-((uV.w-uV.y)*e+(aA.y-uV.w)*uP)/uV.y,1.0032*e-16.03,e);}",
/* Biçimler: 0 ışıltı, 1 halka, 2 çizgi, 3 yıldız, 4 kılıç izi, 5 duman, 6 küp parçası, 7 kenar kızarması, 8 düz ekran, 9 büyü çemberi, 10 kalkan küresi */
FXF="precision mediump float;varying vec3 vB;varying float vT;varying vec4 vC;void main(){vec2 p=vB.xy;float d=length(p),a=0.0,w=0.0;if(vT<0.5){a=max(0.0,1.0-d);a*=a;w=a*a*0.6;}else if(vT<1.5){a=max(0.0,1.0-abs(d-0.8)/0.18);a*=a;w=a*0.12;}else if(vT<2.5){float y=1.0-p.y*p.y;a=(1.0-p.x*p.x)*y*y;w=a*a*0.8;}else if(vT<3.5){float s=max(0.0,1.0-d);a=min(1.0,s*(exp(-abs(p.x)*16.0)+exp(-abs(p.y)*16.0))+s*s*s);w=a;}else if(vT<4.5){float e=max(0.0,1.0-abs(p.y-0.35)/(p.y>0.35?0.65:1.35));a=min(1.0,p.x*e*1.7);w=e*e*e*e*p.x*0.8;}else if(vT<5.5){a=1.0-smoothstep(0.1,1.0,d);}else if(vT<6.5){a=1.0;w=p.y<-0.3?0.25:0.0;}else if(vT<7.5){a=smoothstep(0.55,1.45,d);}else if(vT<8.5){a=1.0;}else if(vT<9.5){float t=atan(p.y,p.x),r=max(0.0,1.0-abs(d-0.92)/0.05)+max(0.0,1.0-abs(d-0.7)/0.03)+step(0.7,d)*step(d,0.92)*step(0.55,sin(t*12.0))*0.55+max(0.0,1.0-abs(d*cos(mod(t,2.0944)-1.0472)-0.35)/0.03)*step(d,0.7);a=min(1.0,r+max(0.0,1.0-d)*0.35);w=r*0.08;}else{float q=d*d;a=d<1.0?q*q*0.85+0.1+0.5*max(0.0,1.0-length(p-vec2(-0.35,-0.45))*3.5):0.0;w=a*0.4;}a=clamp(a,0.0,1.0)*vC.a;gl_FragColor=vec4(mix(vC.rgb,vec3(1.0),clamp(w,0.0,1.0))*a,a*vB.z);}";
function fxInit(){var gl=GL.gl;if(FX.g&&FX.g.gl===gl)return FX.g;try{var main=gl.getParameter(gl.CURRENT_PROGRAM),pr=gl.createProgram();[[gl.VERTEX_SHADER,FXV],[gl.FRAGMENT_SHADER,FXF]].forEach(function(q){var s=gl.createShader(q[0]);gl.shaderSource(s,q[1]);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(s));gl.attachShader(pr,s)});
["aA","aB","aC"].forEach(function(n,i){gl.bindAttribLocation(pr,3+i,n)});gl.linkProgram(pr);if(!gl.getProgramParameter(pr,gl.LINK_STATUS))throw new Error("link");
var vb=gl.createBuffer(),ib=gl.createBuffer(),ix=new Uint16Array(FXM*6),i;for(i=0;i<FXM;i++)ix.set([i*4,i*4+1,i*4+2,i*4,i*4+2,i*4+3],i*6);gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferData(gl.ARRAY_BUFFER,FXM*4*44,gl.DYNAMIC_DRAW);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,ix,gl.STATIC_DRAW);
return FX.g={gl:gl,main:main,pr:pr,vb:vb,ib:ib,d:new Float32Array(FXM*44),V:gl.getUniformLocation(pr,"uV"),P:gl.getUniformLocation(pr,"uP")}}catch(e){return FX.g={gl:gl,no:1}}}
function fxFlush(){var n=FX.n,g=FX.g,gl=g.gl,st=$("stage"),W=st.clientWidth/2,H=st.clientHeight/2,i;if(!n)return;FX.n=0;gl.useProgram(g.pr);gl.uniform4f(g.V,W,H,W,H);gl.uniform1f(g.P,1000);gl.bindBuffer(gl.ARRAY_BUFFER,g.vb);gl.bufferSubData(gl.ARRAY_BUFFER,0,g.d.subarray(0,n*44));gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,g.ib);
[4,3,4].forEach(function(s,k){gl.enableVertexAttribArray(3+k);gl.vertexAttribPointer(3+k,s,gl.FLOAT,false,44,[0,16,28][k])});gl.depthMask(false);gl.drawElements(gl.TRIANGLES,n*6,gl.UNSIGNED_SHORT,0);gl.depthMask(true);for(i=3;i<6;i++)gl.disableVertexAttribArray(i);gl.useProgram(g.main)}
/* q: dört köşe [x,y,z], u: köşelerin biçim koordinatı, ad: 1 ışık gibi ekler, 0 boya gibi örter */
var FXU=[-1,-1,1,-1,1,1,-1,1];
function fxQ(q,T,c,a,ad,u){if(FX.n>=FXM||a<=.004)return;var d=FX.g.d,o=FX.n++*44,i,p,v=ad?(ad===1?.25:ad):1;u=u||FXU;for(i=0;i<4;i++){p=q[i];d[o++]=p[0];d[o++]=p[1];d[o++]=p[2];d[o++]=T;d[o++]=u[i*2];d[o++]=u[i*2+1];d[o++]=v;d[o++]=c[0];d[o++]=c[1];d[o++]=c[2];d[o++]=a}}
function fxBil(x,y,z,w,h,r,T,c,a,ad){var C0=Math.cos(r||0),S0=Math.sin(r||0),ax=w*C0,ay=w*S0,bx=-h*S0,by=h*C0;fxQ([[x-ax-bx,y-ay-by,z],[x+ax-bx,y+ay-by,z],[x+ax+bx,y+ay+by,z],[x-ax+bx,y-ay+by,z]],T,c,a,ad)}
function fxSeg(A,B2,w,T,c,a,ad,u){var dx=B2[0]-A[0],dy=B2[1]-A[1],l=Math.hypot(dx,dy)||1,nx=-dy/l*w,ny=dx/l*w;fxQ([[A[0]-nx,A[1]-ny,A[2]],[B2[0]-nx,B2[1]-ny,B2[2]],[B2[0]+nx,B2[1]+ny,B2[2]],[A[0]+nx,A[1]+ny,A[2]]],T,c,a,ad===undefined?1:ad,u)}
function fxFlo(M,x,z,R,r,T,c,a,ad){var q=[[-1,-1],[1,-1],[1,1],[-1,1]].map(function(e){var C0=Math.cos(r||0),S0=Math.sin(r||0);return fxM(M,x+(e[0]*C0-e[1]*S0)*R,-1,z+(e[0]*S0+e[1]*C0)*R)});fxQ(q,T,c,a,ad)}
function fxM(M,x,y,z){return[M[0]*x+M[4]*y+M[8]*z+M[12],M[1]*x+M[5]*y+M[9]*z+M[13],M[2]*x+M[6]*y+M[10]*z+M[14]]}
function fxCol(c){return typeof c==="string"?glRGB(c):c}
function fxR(a,b){return a+Math.random()*(b-a)}
function fxOn(){var b=battle;return !!(b&&b.gl&&b.Rb&&GL.on&&!document.hidden)}
function fxLow(){return lessMo()?.4:eco()?.65:1}
/* Parçacık: t doğma anı, l ömür, v hız (px/sn), k sürtünme, g yer çekimi, s [ilk, son] boy, q en/boy oranı, r açı, w dönme hızı, T biçim, to hedef nokta, h yayın yüksekliği, fi belirme payı, al hız yönüne dön, ad ışık, M yerdeki iz */
function fxP(t,l,x,o){if(FX.p.length>420)return;o.t=t;o.l=l;o.x=x;o.c=fxCol(o.c);if(o.a===undefined)o.a=1;if(o.ad===undefined)o.ad=1;FX.p.push(o)}
function fxF(t,l,f,bk){FX.f.push({t:t,l:l,f:f,bk:bk})}
function fxStep(now,bk){var L=FX.p,i,o,u,age,x,y,z,k,e,s,a,vx,vy,n=0;for(i=0;i<L.length;i++){o=L[i];age=now-o.t;if(age>=o.l)continue;L[n++]=o;if(age<0||!!o.M!==bk)continue;u=age/o.l;e=1-(1-u)*(1-u);s=o.s[0]+(o.s[1]-o.s[0])*e;a=o.a*(u<(o.fi||0)?u/o.fi:1-Math.pow((u-(o.fi||0))/(1-(o.fi||0)),o.ho||2));
if(o.M){fxFlo(o.M,o.x[0],o.x[1],s,(o.r||0)+(o.w||0)*age/1000,o.T,o.c,a,o.ad);continue}
x=o.x[0];y=o.x[1];z=o.x[2];age/=1000;vx=vy=0;if(o.to){k=u*u*(o.in?1:3-2*u);if(o.in)k=u*u;vx=o.to[0]-x;vy=o.to[1]-y;x+=vx*k;y+=vy*k-(o.h||0)*Math.sin(Math.PI*k);z+=(o.to[2]-z)*k}else if(o.v){k=o.k?(1-Math.exp(-o.k*age))/o.k:age;vx=o.v[0]*(o.k?Math.exp(-o.k*age):1);vy=o.v[1]*(o.k?Math.exp(-o.k*age):1)+(o.g||0)*age;x+=o.v[0]*k;y+=o.v[1]*k+(o.g||0)*age*age/2;if(o.fl!==undefined&&y>o.fl)y=o.fl}
fxBil(x,y,z,s*(o.q||1),s,o.al?Math.atan2(vy,vx):(o.r||0)+(o.w||0)*age,o.T||0,o.c,a,o.ad)}L.length=n;
L=FX.f;n=0;for(i=0;i<L.length;i++){o=L[i];age=now-o.t;if(age>=o.l)continue;L[n++]=o;if(age>=0&&!!o.bk===bk)o.f(age/o.l,age,now)}L.length=n}

/* ---- Kamera ve zaman ---- */
function fxHot(ms,dl){var n=performance.now();if(dl)FX.hotA=n+dl;else if(!(n<FX.hot))FX.hotA=0;FX.hot=Math.max(FX.hot,n+ms)}
function fxShake(a,d){if(lessMo())return;var n=performance.now(),S=FX.sh;if(S&&n<S.t+S.d&&S.a*(1-(n-S.t)/S.d)>a)return;FX.sh={t:n,a:a,d:d||260}}
function fxZoom(a,d,dl){if(!lessMo())FX.zm={t:performance.now()+(dl||0),a:a,d:d||320}}
function fxDim(a,l,c,dl){if(!lessMo())FX.dim={t:performance.now()+(dl||0),a:a,l:l,c:fxCol(c||"#05030c")}}
function fxFlash(c,a,l,T,dl){if(lessMo())return;c=fxCol(c);fxF(performance.now()+(dl||0),l||180,function(u){fxQ([[-1,1],[1,1],[1,-1],[-1,-1]].map(function(q){return[q[0],q[1],0]}),T||8,c,a*(1-u)*(1-u),T===7?0:.5)})}
function fxStop(ms){if(!lessMo())FX.stop=Math.max(FX.stop,performance.now()+ms)}
function fxBuzz(n){try{navigator.vibrate&&navigator.vibrate(n)}catch(e){}}
/* Vuruş anında savaş saati çok kısa durur: darbe ağır hissedilir, tur süresi sayılmaz */
var btlNow90=btlNow;btlNow=function(now){if(battle&&battle.t0!==null&&now<FX.stop&&btPrev){btLag+=Math.min(100,Math.max(0,now-btPrev));btPrev=now;return now-btLag}return btlNow90(now)};
/* Savaş 30 karede döner; yetenek, kritik ve ölüm anında kısa süre 60 kareye çıkar. Pil koruma kapalıyken her vuruşta da */
var loopGap90=loopGap;loopGap=function(){var g=loopGap90();return battle&&g>0&&g<50&&performance.now()<FX.hot&&performance.now()>=(FX.hotA||0)?0:g};
function fxCam(b,now){var S=FX.sh,Z=FX.zm,k;b.camX=b.camY=0;b.zm=0;if(S){k=1-(now-S.t)/S.d;if(k<=0)FX.sh=null;else{k*=k;b.camX=Math.sin(now*.083)*S.a*k;b.camY=Math.cos(now*.107)*S.a*k*.7}}if(Z&&now>=Z.t){k=(now-Z.t)/Z.d;if(k>=1)FX.zm=null;else b.zm=Z.a*(k<.15?k/.15:Math.pow(1-(k-.15)/.85,2))}}

/* ---- Yerler ---- */
function fxS(){return(battle.sc||1)}
function fxMon(m,up){var b=battle,h=(m.md||b.md).h*(m.sz||1),q=fxM(b.Rb,m.ox,-h*(up===undefined?.5:up),(b.wD||b.md.d)+m.oz-(m.ml||0)-(m.md||b.md).d*(m.sz||1)*.18);q[2]+=46*fxS();q[3]=h*.5*fxS();return q}
function fxMonF(m){var b=battle;return[m.ox,(b.wD||b.md.d)+m.oz-(m.ml||0)]}
function fxHero(y,z){var b=battle,q=fxM(b.Rh0||b.Rb,0,-(y===undefined?70:y),(b.hl||0)+(z||0));q[2]+=40*fxS();return q}
/* Silahın ucu: kol parçasındaki en uzak köşe, omza göre */
function fxTip(){if(FX.tipK===HB.aR)return FX.tip;FX.tipK=HB.aR;var P0=[31,-94,0],best=40,tip=[31,-44,0],c=null,I=HB.aR._i._n;I.c.forEach(function(n){if(n.k!=="c")return;[-.5,.5].forEach(function(e){var q=fxM(n.m,0,n.s[1]*e,0),d=Math.hypot(q[1]-P0[1],q[2]);if(d>best){best=d;tip=q}});if(n.g)c=n.g});FX.tip=tip;FX.tipC=c;return tip}
function fxArm(a,f){var t=fxTip(),b=battle,M=HB.up._n.wm||b.Rh0,r=a*Math.PI/180,y=(t[1]+94)*(f||1),z=t[2]*(f||1),C0=Math.cos(r),S0=Math.sin(r);return fxM(M,31,-48+y*C0-z*S0,y*S0+z*C0)}
/* Yayın ince ve uzun kirişi vardır (kuWeapon), asa dik durur ve güç vermez. Kalan her silah keser */
function fxWpn(){var it=data.eq.weapon&&B(data.eq.weapon);if(!it||!it.b)return"k";if(it.m.some(function(q){return q[3]<2&&q[4]>40}))return"b";return !it.b.str&&(it.b.int||it.m.some(function(q){return !q[7]&&q[3]>2&&q[4]>=90}))?"s":"k"}
function fxTone(){fxTip();return FX.tipC||(data.elm&&ELM[data.elm]?glRGB(ELM[data.elm].c):[.75,.9,1,1])}

/* ---- Yapı taşları ---- */
/* Kılıç izi: merkez, yarıçap, kalınlık, başlangıç ve bitiş açısı, basıklık, eksen açısı */
function fxArc(t,l,C0,R,w,a0,a1,sq,rot,c,a,m){c=fxCol(c);fxF(t,l,function(u){var h=Math.min(1,u/.45),e=1-(1-h)*(1-h),f=u<.45?1:Math.pow(1-(u-.45)/.55,1.6),n=10,i,p0=null,A=a0+(a1-a0)*e,cr=Math.cos(rot),sr=Math.sin(rot);for(i=0;i<=n;i++){var k=i/n,g=a0+(A-a0)*k,th=w*Math.sin(Math.PI*Math.min(1,k*.9+.1))*(.4+.6*f),q=[R+th*.4,R-th].map(function(r){var x=Math.cos(g)*r,y=Math.sin(g)*r*sq;return[C0[0]+x*cr-y*sr,C0[1]+x*sr+y*cr,C0[2]]});if(p0)fxQ([p0[1],q[1],q[0],p0[0]],4,c,(a||1)*f,1,[(i-1)/n,-1,k,-1,k,1,(i-1)/n,1]);p0=q}})}
function fxSpark(t,C0,n,v,c,o){o=o||{};n=Math.round(n*fxLow());var S=fxS(),i,g,s;for(i=0;i<n;i++){g=o.dir===undefined?Math.random()*6.283:o.dir+(Math.random()-.5)*(o.sp||1.2);s=v*fxR(.45,1.1)*S;fxP(t+fxR(0,30),fxR(200,420)*(o.l||1),C0,{v:[Math.cos(g)*s,Math.sin(g)*s-40*S],k:5,g:(o.g===undefined?420:o.g)*S,s:[fxR(1.6,3)*S*(o.s||1),.5],q:fxR(4,7),al:1,T:2,c:c})}}
function fxShard(t,C0,n,v,L,o){o=o||{};n=Math.round(n*fxLow());var S=fxS(),i,g,s;for(i=0;i<n;i++){g=o.dir===undefined?-Math.PI*Math.random():o.dir+(Math.random()-.5)*(o.sp||1.6);s=v*fxR(.4,1.1)*S;fxP(t,fxR(420,760),[C0[0]+fxR(-10,10)*S,C0[1]+fxR(-14,14)*S,C0[2]],{v:[Math.cos(g)*s,Math.sin(g)*s-90*S],k:1.4,g:900*S,s:[fxR(2.4,5.5)*S*(o.s||1),1],r:Math.random()*3,w:fxR(-14,14),T:6,ad:0,c:L[Math.floor(Math.random()*L.length)],ho:5,fl:o.fl})}}
function fxPuff(t,C0,n,R,c,o){o=o||{};n=Math.max(1,Math.round(n*fxLow()));var S=fxS(),i,g;for(i=0;i<n;i++){g=Math.random()*6.283;fxP(t+fxR(0,o.d||40),fxR(380,680),[C0[0]+Math.cos(g)*R*.3*S,C0[1]+Math.sin(g)*R*.2*S,C0[2]],{v:[Math.cos(g)*R*2.2*S,(Math.sin(g)*R-(o.up||20))*S],k:3.5,s:[R*.3*S,R*fxR(.7,1)*S],T:5,ad:0,a:o.a||.4,fi:.12,c:c})}}
function fxFire(t,C0,n,R,c,o){o=o||{};n=Math.round(n*fxLow());var S=fxS(),i,g,r,L=c||["#ff5a1a","#ff8a2a","#ffc247"];for(i=0;i<n;i++){g=Math.random()*6.283;r=Math.random()*R*S;fxP(t+fxR(0,o.d||90),fxR(260,560),[C0[0]+Math.cos(g)*r,C0[1]+Math.sin(g)*r*.6,C0[2]],{v:[Math.cos(g)*R*1.2*S,-fxR(40,150)*S],k:2,s:[fxR(.3,.5)*R*S,2],q:.8,T:0,a:.85,fi:.1,c:L[i%L.length]})}}
function fxRing(t,l,C0,r0,r1,c,a){var S=fxS();fxP(t,l,C0,{s:[r0*S,r1*S],T:1,c:c,a:a||.9})}
function fxGring(t,l,f,r0,r1,c,a,T,w){var M=battle.Rb;fxP(t,l,f,{M:M,s:[r0,r1],T:T||1,c:c,a:a||.9,w:w||0,fi:T===9?.25:0})}
function fxFlare(t,C0,r,c,l){var S=fxS(),A=alive().length>2?.7:1;fxP(t,l||170,C0,{s:[r*S,r*.35*S],T:3,c:c,a:A,r:fxR(-.3,.3)});fxP(t,(l||170)*1.3,C0,{s:[r*.5*S,r*.9*S],T:0,c:c,a:.7*A*A})}
/* Şimşek: 45 ms'de bir yeni kırık çizgi */
function fxBolt(t,l,A,B2,c,w){c=fxCol(c);fxF(t,l,function(u,age){var R=seedR("s"+Math.floor(age/45)+t+A[0]),n=8,p=A,i,q,S=fxS(),dx=B2[0]-A[0],dy=B2[1]-A[1],L0=Math.hypot(dx,dy)||1,f=(1-u)*(age%90<45?1:.7);for(i=1;i<=n;i++){var k=i/n,j=i===n?0:(R()-.5)*L0*.2;q=[A[0]+dx*k-dy/L0*j,A[1]+dy*k+dx/L0*j,A[2]+(B2[2]-A[2])*k];fxSeg(p,q,11*S*w,2,c,.4*f,1,[-.5,-1,.5,-1,.5,1,-.5,1]);fxSeg(p,q,3*S*w,2,[1,1,1],f,1,[-.4,-1,.4,-1,.4,1,-.4,1]);p=q}})}
/* Dik ışık sütunu */
function fxBeam(t,l,C0,y0,w,c,a){c=fxCol(c);fxF(t,l,function(u){var S=fxS(),o=Math.min(1,u/.15),f=u<.5?1:1-(u-.5)/.5,x=C0[0],b=[x,C0[1],C0[2]],tp=[x,C0[1]-y0*S,C0[2]];fxSeg(tp,b,w*S*o*(.5+.5*f),2,c,(a||.7)*f,1,[-.6,-1,.5,-1,.5,1,-.6,1]);fxSeg(tp,b,w*.35*S*o*f,2,[1,1,1],.8*f,1,[-.6,-1,.5,-1,.5,1,-.6,1])})}
/* Uçan şey: baş ve kuyruk. ty: orb, ok, mızrak */
function fxShot(t,l,A,B2,c,o){o=o||{};c=fxCol(c);var h=(o.h||0)*fxS(),r=o.r||12;function at(k){return[A[0]+(B2[0]-A[0])*k,A[1]+(B2[1]-A[1])*k-h*Math.sin(Math.PI*k),A[2]+(B2[2]-A[2])*k]}
fxF(t,l,function(u){var S=fxS(),k=u*(o.ease?u:1),p=at(k),i,q=p;for(i=1;i<=6;i++){var e=Math.max(0,k-i*.045),z=at(e);if(e===0&&q[0]===z[0])break;fxSeg(z,q,r*(o.arrow?.32:.8)*S*(1-i/8),2,c,.75*(1-i/7),1,[-.5,-1,.5,-1,.5,1,-.5,1]);q=z}if(o.arrow){var w=at(Math.max(0,k-.16));fxSeg(w,p,2.2*S*(o.w||1),6,[.95,.88,.7],1,0);fxBil(p[0],p[1],p[2],r*S,r*S,0,3,c,1,1)}else{fxBil(p[0],p[1],p[2],r*1.9*S,r*1.9*S,0,0,c,.8,1);fxBil(p[0],p[1],p[2],r*S,r*S,0,0,[1,1,1],1,1)}});
if(!o.arrow){var n=Math.round(8*fxLow()),i;for(i=0;i<n;i++){var p=at(i/n);fxP(t+l*i/n,fxR(180,340),p,{v:[fxR(-40,40),fxR(-50,30)],s:[r*.55*fxS(),1],T:0,c:c,a:.8})}}}
function fxGather(t,l,C0,c,n,R){n=Math.round(n*fxLow());var S=fxS(),i,g;for(i=0;i<n;i++){g=Math.random()*6.283;fxP(t+fxR(0,l*.5),l*.5,[C0[0]+Math.cos(g)*R*S,C0[1]+Math.sin(g)*R*S,C0[2]],{to:C0,in:1,s:[3*S,2*S],q:3,al:1,T:2,c:c,fi:.3,ho:6})}fxP(t,l,C0,{s:[4*S,R*.6*S],T:0,c:c,fi:.9,ho:1,a:.9})}

/* ---- Darbe ---- */
function fxMC(m){if(!m.fxc){var L=(m.md||battle.md).m.slice().sort(function(a,b){return b[3]*b[4]*b[5]-a[3]*a[4]*a[5]});m.fxc=L.slice(0,4).map(function(q){return glRGB(q[6])})}return m.fxc}
function fxHit(m,k,cr,c){var t=performance.now(),C0=fxMon(m),S=fxS(),sp=FX.spell,a=fxR(-.9,.5),R=Math.min(70,C0[3]/S*.75+14),fl=fxMon(m,0)[1];c=c?fxCol(c):sp?fxCol(sp.c):fxTone();
fxFlare(t,C0,((cr?105:62)+40*k)*(alive().length>2?.72:1),cr?"#ffe9a0":c,cr?240:170);if(!sp||sp.cut){fxArc(t,cr?300:230,C0,R*1.1,R*.5,-2.5,.7,.42,a,c,1);if(cr||sp)fxArc(t+50,300,C0,R*1.2,R*.55,-2.5,.7,.42,a+1.9,cr?"#ffd54a":c,1)}
fxSpark(t,C0,7+9*k+(cr?8:0),330+240*k,cr?"#ffe48a":c,{dir:sp?undefined:-.25,sp:2.4,s:1+k*.5});fxShard(t,C0,3+7*k,240+160*k,fxMC(m),{dir:-.7,sp:2,fl:fl});if(k>.45||cr)fxRing(t,300,C0,12,55+45*k,c,.8);if(cr||k>.6)fxGring(t,380,fxMonF(m),10,70+40*k,c,.7)}
/* Ölüm: gövdenin rengiyle küp parçaları, yere düşünce toz, yükselen ışıklar */
function fxDie(m){var t=performance.now(),C0=fxMon(m),fl=fxMon(m,0),S=fxS(),i,n=Math.round(7*fxLow());fxShard(t,C0,16,420,fxMC(m),{fl:fl[1],s:1.35});fxRing(t,360,C0,10,90,"#ffffff",.7);fxPuff(t+480,fl,6,30,"#8d8398",{a:.45});for(i=0;i<n;i++)fxP(t+500+i*70,900,[fl[0]+fxR(-30,30)*S,fl[1]-10*S,fl[2]],{v:[fxR(-12,12)*S,-fxR(60,110)*S],s:[5*S,1],T:0,c:"#bfe4ff",fi:.2})}
var hitMon90=hitMon;hitMon=function(m,d,now,cr,col){var b=battle,dd=m.dead;if(!fxOn())return hitMon90(m,d,now,cr,col);var k=clamp(d/(55*Math.max(1,m.hm||1)),0,1);if(FX.dot){hitMon90(m,d,now,cr,col);m.kp=.15;fxFire(performance.now(),fxMon(m),5,16,[col||"#ff9a4a"],{d:60});return m.dead&&!dd&&fxDie(m)}
hitMon90(m,d,now,cr,col);m.kp=.9+k*1.3+(cr?.7:0);var kl=m.dead&&!dd,lst=kl&&!alive().length;fxHit(m,k,cr,FX.spell?null:col);fxStop(cr?105:kl?90:45+45*k);fxShake(2.5+5*k+(cr?4:0),cr?340:240);if(cr||kl||!eco())fxHot(170);if(cr){fxZoom(.05,360);fxBuzz(28)}if(kl){fxDie(m);if(lst&&!b.tower){fxZoom(.09,620);fxFlash("#ffffff",.28,200);fxBuzz(40);if(!lessMo())slowTo=Math.max(slowTo,performance.now()+480)}}};
/* Kritikteki bütün sayfayı sallama yerine kamera sallanır: arka planı yeniden boyatmaz */
var critFx90=critFx;critFx=function(){if(!fxOn())return critFx90();if(!lessMo())slowTo=Math.max(slowTo,performance.now()+300)};
var dotTick90=dotTick;dotTick=function(A,n){FX.dot=1;try{dotTick90(A,n)}finally{FX.dot=0}};

/* ---- Yetenekler. tür: aşağıdaki çizim. Listede olmayan yetenek f alanına göre seçilir, rengi hep kendi rengidir ---- */
var FXK={gv:"slam",y_sav2:"slam",c_sav:"rage",gd:"shade",kk:"doom",zh:"toxic",y_okc1:"viper",zs:"zap",gp:"dark",en:"breath",my:"meteor",yc:"star",c_buy:"ball",y_buy0:"ring",y_buy2:"lance",c_okc:"arrows",y_okc0:"bigarrow",y_okc2:"rain",y_sav0:"whirl",y_sif1:"thorn",y_sif2:"judge",zd2:"time",y_buy1:"frost"},
FXD={dmg:"slam",stun:"slam",dot:"toxic",aoe:"dark",heal:"heal",shield:"ward",stunall:"time"},FXC={slam:"jump",rage:"jump",doom:"jump",shade:"dash",whirl:"spin"},FXSN={slam:"boom",rage:"boom",doom:"boom",ball:"fire",breath:"fire",ring:"fire",meteor:"boom",star:"holy",zap:"zap",dark:"dark",shade:"dark",frost:"ice",time:"ice",heal:"holy",judge:"holy",ward:"block"};
function fxKind(id){var S=SKL[id];return FXK[id]||FXD[S.f]||"slam"}
var FXS={
slam:function(h,A,c){var q=fxMonF(A[0]),C0=fxMon(A[0]),fl=fxMon(A[0],0);fxArc(h-90,330,C0,95,55,-2.6,1.2,.9,.5,c,1);fxGring(h,520,q,10,150,c,1);fxGring(h+70,560,q,6,105,"#ffffff",.6);fxShard(h,fl,16,430,["#6b5a4a","#8a7a66","#4a3f36"],{fl:fl[1],s:1.5});fxPuff(h,fl,8,46,"#a08f7a",{a:.5})},
rage:function(h,A,c){var C0=fxMon(A[0]);[-.7,.9].forEach(function(r,i){fxArc(h-60+i*110,320,C0,85,50,-2.6,.9,.5,r,i?"#ffb03d":c,1)});fxFire(h-420,fxHero(40),14,34,[c,"#ff8a3d"],{d:380});fxGring(h,480,fxMonF(A[0]),10,130,c,1)},
shade:function(h,A,c){var C0=fxMon(A[0]),H0=fxHero(),i;for(i=0;i<3;i++)fxF(h-130+i*25,330,function(u){fxSeg(H0,[C0[0]+60*fxS(),C0[1],C0[2]],16*fxS()*(1-u),2,glRGB(c),.8*(1-u))});[-.9,.6,-.2].forEach(function(r,i){fxArc(h+i*70,300,C0,90,46,-2.7,.9,.35,r,i===1?"#e0d4ff":c,1)});fxPuff(h,C0,7,44,"#2a1a4a",{a:.65})},
doom:function(h,A,c){var C0=fxMon(A[0]),fl=fxMon(A[0],0),q=fxMonF(A[0]),K=glRGB(c);fxF(h-240,620,function(u){var S=fxS(),k=Math.min(1,u/.38),e=k*k,f=u<.6?1:1-(u-.6)/.4,y=fl[1]-(1-e)*420*S,x=fl[0],z=fl[2];fxSeg([x,y-210*S,z],[x,y-34*S,z],40*S,2,K,.8*f,1,[-.8,-1,.6,-1,.6,1,-.8,1]);fxSeg([x,y-170*S,z],[x,y,z],11*S,2,[1,1,1],f,1,[-.5,-1,.95,-1,.95,1,-.5,1]);fxSeg([x-36*S,y-166*S,z],[x+36*S,y-166*S,z],7*S,2,K,f);fxSeg([x,y-212*S,z],[x,y-166*S,z],5*S,2,K,f)});fxGring(h,640,q,10,190,c,1);fxGring(h+90,640,q,10,130,"#ffd54a",.8);fxShard(h,fl,20,520,[K,[.2,.1,.15,1],[.45,.35,.35,1]],{fl:fl[1],s:1.5});fxFire(h,C0,16,60,[c,"#ff8a5a"],{d:160});fxFlash(c,.22,260,8,h-performance.now())},
toxic:function(h,A,c,W){var C0=fxMon(A[0]);fxShot(h-W*.5,W*.5,fxHero(80,30),C0,c,{r:9,h:26});fxTox(h,C0,c)},
viper:function(h,A,c,W){var C0=fxMon(A[0]);fxShot(h-W*.45,W*.45,fxHero(84,34),C0,c,{arrow:1,r:14});fxTox(h,C0,c)},
zap:function(h,A,c){var p=fxHero(95,30);A.forEach(function(m,i){var q=fxMon(m);fxBolt(h-50+i*45,330,p,q,c,1);fxBolt(h-20+i*45,260,[q[0]+fxR(-50,50),q[1]-360*fxS(),q[2]],q,c,1.35);fxGring(h+i*45,380,fxMonF(m),8,85,c,.9);p=q});fxFlash(c,.25,160,8,h-performance.now())},
dark:function(h,A,c,W){var C0=fxMid(A);fxGather(h-W*.8,W*.8,C0,c,16,110);fxRing(h,520,C0,12,190,c,1);fxRing(h+70,520,C0,8,130,"#b9a8ff",.7);A.forEach(function(m){fxPuff(h,fxMon(m),6,56,"#1d1233",{a:.75,d:120});fxFire(h,fxMon(m),7,40,[c,"#9a7bff"])})},
breath:function(h,A,c,W){var p=fxHero(112,24),n=Math.round(54*fxLow()),i;for(i=0;i<n;i++){var q=fxMon(A[i%A.length]),S=fxS(),d=W*.55+fxR(0,260);fxP(h-W*.55+fxR(0,W*.55+190),fxR(240,380),p,{to:[q[0]+fxR(-20,40)*S,q[1]+fxR(-34,34)*S,q[2]],s:[9*S,fxR(26,46)*S],T:0,a:.8,c:["#ff4a10","#ff8a2a","#ffd060"][i%3],ho:3})}A.forEach(function(m){fxFire(h,fxMon(m),9,38,null,{d:260});fxGring(h,520,fxMonF(m),10,90,c,.8)})},
meteor:function(h,A,c,W){fxFall(h,A,c,W,1)},star:function(h,A,c,W){fxFall(h,A,c,W,0)},
ball:function(h,A,c,W){var C0=fxMid(A);fxShot(h-W*.45,W*.45,fxHero(105,36),C0,c,{r:20,h:22});fxRing(h,420,C0,14,130,"#ffd08a",1);A.forEach(function(m){fxFire(h,fxMon(m),11,46,null,{d:140});fxGring(h,480,fxMonF(m),8,110,c,.9)});fxPuff(h+60,C0,5,50,"#3a2a2a",{a:.5})},
ring:function(h,A,c){var M=battle.Rb,n=Math.round(26*fxLow()),i,C0=A.length>1?[0,(battle.wD||battle.md.d)*.95]:fxMonF(A[0]);fxGring(h-60,700,C0,20,190,c,1);fxGring(h-60,700,C0,10,160,"#ffd060",.9,9,3);for(i=0;i<n;i++){var g=i/n*6.283,q=fxM(M,C0[0]+Math.cos(g)*90,-4,C0[1]+Math.sin(g)*90),S=fxS();fxP(h-60+fxR(0,150),fxR(360,620),q,{v:[0,-fxR(130,260)*S],k:2,s:[fxR(14,24)*S,3],q:.7,T:0,c:["#ff4a10","#ff8a2a","#ffd060"][i%3],fi:.1,a:.9})}},
lance:function(h,A,c,W){var C0=fxMon(A[0]),H0=fxHero(150,10);fxGather(h-W,W*.55,H0,c,12,70);fxShot(h-W*.3,W*.3,H0,C0,c,{r:20,arrow:1,w:2.4,ease:1});[0,60].forEach(function(d,i){fxRing(h+d,420,C0,10,120-i*40,i?"#ffffff":c,.9)});fxBeam(h,360,fxMon(A[0],0),340,26,c)},
arrows:function(h,A,c,W){var C0=fxMon(A[0]),S=fxS();[-16,14].forEach(function(y,i){fxShot(h-W*.45+i*60,W*.45,fxHero(84,34),[C0[0],C0[1]+y*S,C0[2]],c,{arrow:1,r:15,h:12})});fxFlare(h+60,C0,80,c)},
bigarrow:function(h,A,c,W){var C0=fxMon(A[0]);fxGather(h-W,W*.5,fxHero(84,34),c,12,64);fxShot(h-W*.35,W*.35,fxHero(84,34),C0,c,{arrow:1,r:30,w:1.8,ease:1});fxRing(h,420,C0,12,130,c,1);fxFire(h,C0,12,44,[c,"#ff8a3d"])},
rain:function(h,A,c,W){var n=Math.round(14*fxLow()),i,S=fxS();for(i=0;i<n;i++){var m=A[i%A.length],q=fxMon(m,fxR(.05,.8)),x=q[0]+fxR(-46,46)*S;fxShot(h-120+i*26,150,[x-120*S,q[1]-400*S,q[2]],[x,q[1],q[2]],c,{arrow:1,r:9})}A.forEach(function(m){fxGring(h,520,fxMonF(m),10,100,c,.8)})},
whirl:function(h,A,c){var H0=fxHero(62),i;for(i=0;i<4;i++)fxArc(h-150+i*85,340,[H0[0],H0[1]+(i%2?10:-10)*fxS(),H0[2]],(95+i*16)*fxS()/Math.max(1,fxS()),50,-3.3+i,2.6+i,.34,fxR(-.25,.25),i%2?"#ffb3ba":c,1);A.forEach(function(m,i){fxSpark(h+i*50,fxMon(m),10,380,"#ff2d45",{s:1.3})});fxGring(h,520,[0,0],20,200,c,.9)},
thorn:function(h,A,c){A.forEach(function(m){var f=fxMonF(m),i,n=6;fxGring(h-80,600,f,20,95,c,.8);for(i=0;i<n;i++)(function(i){var g=i/n*6.283+.4,a=fxM(battle.Rb,f[0]+Math.cos(g)*36,0,f[1]+Math.sin(g)*36-10),H=fxR(60,110);a[2]+=30;fxF(h-60+i*22,620,function(u){var S=fxS(),k=Math.min(1,u/.16),f2=u<.65?1:1-(u-.65)/.35,tp=[a[0]+Math.cos(g)*14*S,a[1]-H*S*k*f2,a[2]],w=7*S;fxQ([[a[0]-w,a[1],a[2]],[a[0]+w,a[1],a[2]],tp,tp],6,i%2?[.2,.5,.22]:[.3,.68,.3],1,0)})})(i);fxShard(h,fxMon(m,0),7,300,["#59e07a","#2f8a45"],{})})},
judge:function(h,A,c){var q=fxMon(A[0],0);fxBeam(h-110,620,q,520,46,c,.8);fxGring(h-110,640,fxMonF(A[0]),20,100,"#ffe9a0",1,9,2);fxFlare(h,fxMon(A[0]),150,"#fff2c0",300);fxMotes(h,q,10,c);fxFlash("#fff2d0",.25,220,8,h-performance.now())},
heal:function(h,A,c){var q=fxHero(0);fxBeam(h-60,900,q,330,44,c,.5);fxGring(h-60,950,[0,0],20,74,c,1,9,1.4);fxMotes(h-60,q,18,c);fxRing(h,520,fxHero(),10,80,"#ffffff",.6)},
ward:function(h,A,c){var q=fxHero(66);fxP(h-40,620,q,{s:[30*fxS(),88*fxS()],T:10,c:c,a:1,ho:3});fxRing(h,460,q,20,120,c,.9);fxGring(h,620,[0,0],16,90,c,1,9,1.5);fxSpark(h,q,10,300,c,{g:0})},
time:function(h,A,c){fxClock(h,A,c)},
frost:function(h,A,c){fxGring(h-60,800,[0,(battle.wD||battle.md.d)*.9],20,210,c,1);A.forEach(function(m){var q=fxMon(m),fl=fxMon(m,0);fxShard(h,q,12,300,["#ffffff","#a8ecff","#6fd3ff"],{fl:fl[1],s:1.2});fxRing(h,460,q,10,90,"#ffffff",.8);fxPuff(h,fl,6,46,"#d8f4ff",{a:.5})});fxFlash(c,.22,240,8,h-performance.now())}};
function fxTox(h,C0,c){fxRing(h,420,C0,10,80,c,.9);fxPuff(h,C0,7,42,"#2f6a22",{a:.6,d:160});var i,n=Math.round(9*fxLow()),S=fxS();for(i=0;i<n;i++)fxP(h+fxR(0,350),fxR(450,800),[C0[0]+fxR(-34,34)*S,C0[1]+fxR(0,40)*S,C0[2]],{v:[fxR(-10,10),-fxR(40,90)*S],s:[2*S,fxR(5,9)*S],T:1,c:c,a:1})}
function fxMotes(h,q,n,c){n=Math.round(n*fxLow());var S=fxS(),i;for(i=0;i<n;i++)fxP(h+fxR(0,480),fxR(600,1000),[q[0]+fxR(-44,44)*S,q[1]-fxR(0,30)*S,q[2]+fxR(-20,40)],{v:[fxR(-8,8)*S,-fxR(80,170)*S],k:.6,s:[fxR(6,11)*S,1],T:i%3?0:3,c:i%3===1?"#ffffff":c,fi:.15})}
function fxMid(A){var L=A.map(function(m){return fxMon(m)}),n=L.length;return[0,1,2].map(function(i){return L.reduce(function(a,q){return a+q[i]},0)/n})}
function fxFall(h,A,c,W,ro){var S=fxS(),n=Math.max(A.length,ro?5:7),i;for(i=0;i<n;i++){var m=A[i%A.length],ex=i>=A.length,q=fxMon(m,ex?0:.4),x=q[0]+(ex?fxR(-110,110)*S:0),t=ex?h-60+fxR(0,360):h,d=ro?260:220,B2=[x,q[1],q[2]];fxShot(t-d,d,[x-190*S,q[1]-460*S,q[2]],B2,c,{r:ex?13:22,ease:1});if(ro){fxFire(t,B2,ex?5:10,ex?26:46,null,{d:110});fxShard(t,B2,ex?4:8,360,["#5a4038","#8a5a40","#3a2a26"],{s:1.3,fl:fxMon(m,0)[1]})}else{fxFlare(t,B2,ex?70:130,c,260);fxSpark(t,B2,ex?4:9,320,"#f0dcff",{})}if(!ex)fxGring(t,520,fxMonF(m),10,130,c,1)}fxFlash(c,.18,260,8,h-performance.now())}
function fxClock(h,A,c){A.forEach(function(m){var q=fxMon(m),K=glRGB(c);fxP(h-120,1000,q,{s:[40*fxS(),70*fxS()],T:1,c:c,a:1,ho:4});fxF(h-120,1000,function(u){var S=fxS(),f=u<.7?1:1-(u-.7)/.3,i,g=-1.57+Math.min(1,u/.5)*-6.283;for(i=0;i<12;i++){var r=i/12*6.283;fxSeg([q[0]+Math.cos(r)*44*S,q[1]+Math.sin(r)*44*S,q[2]],[q[0]+Math.cos(r)*51*S,q[1]+Math.sin(r)*51*S,q[2]],2.5*S,2,K,f)}fxSeg(q,[q[0]+Math.cos(g)*38*S,q[1]+Math.sin(g)*38*S,q[2]],3.5*S,2,[1,1,1],f);fxSeg(q,[q[0]+Math.cos(g/12-1)*24*S,q[1]+Math.sin(g/12-1)*24*S,q[2]],4*S,2,K,f)})});fxRing(h,700,fxMid(A),20,240,c,.7)}
/* Hazırlık: karartma, yerde büyü çemberi, ele toplanan ışık. W: darbeye kalan süre */
function fxCast(id,A,W){var S=SKL[id],k=fxKind(id),t=performance.now(),h=t+W,c=S.c;fxDim(W>100?.5:.3,W+420);if(W>100){fxGring(t,W+220,[0,0],26,78,c,1,9,2.4);if(!FXC[k])fxGather(t,W*.85,fxHero(168,6),c,14,62);else fxFire(t,fxHero(30),8,24,[c],{d:W*.7})}fxHot(W+240,Math.max(0,W-160));try{FXS[k](h,A,c,Math.max(W,120))}catch(e){}return k}

/* ---- Kahramanın hamlesi ---- */
var heroAct90=heroAct;heroAct=function(now){var b=battle,a=b.act||{},id=b.queued,frz=drOff(b);if(!fxOn())return heroAct90(now);if(frz)id=null;if(id&&a.sk!==id){a.sk=id;a.kn=fxCast(id,alive(),0)}if(!id)a.sk=null;var k=id&&fxKind(id);FX.spell=id?{c:SKL[id].c,cut:k==="slam"||k==="rage"||k==="shade"||k==="whirl"}:a.shot?{c:fxTone()}:null;if(id&&!frz){sfx(FXSN[k]||"boom");if(SKL[id].m){fxShake(SKL[id].m>2?11:8,420);fxZoom(.06,420);fxBuzz(SKL[id].m>2?40:24)}else fxBuzz(12)}try{heroAct90(now)}finally{FX.spell=null}};
/* Her hamlenin başında: seçili yetenek kilitlenir ve hazırlığı oynar, düz vuruşta silah türüne göre kesiş ya da atış */
function fxBegin(b,a){a.fx=1;if(!fxOn()||b.end)return;var A=alive(),t=performance.now(),W;if(!A.length)return;if(a.w==="h"){if(drOff(b))return;if(b.queued&&SKL[b.queued]){if(!b.tower)a.d=1450;W=a.d*.33;a.sk=b.queued;a.kn=fxCast(a.sk,A,W);sfx("charge")}else{W=a.d*.33;var w=fxWpn();if(w!=="k"){a.shot=w;var c=fxTone(),H0=fxHero(w==="b"?66:104,36),C0=fxMon(A[0]);if(w==="s")fxGather(t,W*.5,H0,c,6,34);fxShot(t+W*.5,W*.5,H0,C0,c,w==="b"?{arrow:1,r:15,h:10}:{r:11,h:12})}setTimeout(function(){if(battle===b)sfx("swing")},W*.6)}}
else if(a.w==="p"&&a.S&&a.S.m){W=a.d*.35;fxShot(t+W*.35,W*.65,fxHero(a.S.ally?84:26,a.S.ally?-20:20),fxMon(A[0]),a.S.ally?"#9fe0ff":"#ffd08a",{r:a.S.ally?12:9,h:34})}
else if(a.w==="m"||a.w==="g")(a.L||[a.m]).forEach(function(m){if(m.dead||m.stun>0||m.off||m.gob||!m.pt||(m.tn+1)%3)return;var mv=m.pt[((m.tn+1)/3-1)%m.pt.length],c=FXB[mv]||"#ff5a4a",d=(a.hit?a.hit-b.now:a.d*.33);m.fxm=mv;fxGather(t,d,fxMon(m,.6),c,14,80);fxGring(t,d+150,fxMonF(m),20,90,c,.9,9,-2.5);fxDim(.35,d+260);if(mv==="burn"||mv==="freeze"||mv==="poison")fxStream(t+d-220,fxMon(m,.7),c)})}
var FXB={smash:"#ff6a3d",burn:"#ff7a2a",poison:"#8dff5a",freeze:"#9fe4ff",heal:"#5dff8a",shield:"#b9a88a"};
function fxStream(t,p,c){var n=Math.round(20*fxLow()),i,S=fxS();for(i=0;i<n;i++){var q=fxHero(fxR(30,100));fxP(t+fxR(0,260),fxR(200,300),p,{to:[q[0]+fxR(-10,16)*S,q[1],q[2]],s:[5*S,fxR(18,30)*S],T:0,a:.8,c:i%4?c:"#ffffff",ho:3})}}
/* Duruşlar: asıl duruş battleTick içinde verilir, burada üstüne yazılır */
function fxPose(b,a,now){var p=clamp((now-a.t)/a.d,0,1),e;b.hy=0;b.hr=0;if(a.w!=="h")return;if(!eco()&&p>.18&&p<.36&&(a.sk||!a.shot))fxHot(50);var y=a.sk&&(FXC[a.kn]||"cast");if(!y&&a.shot){b.hl*=.12;e=p<.14?p/.14:p<.5?1:1-Math.min(1,(p-.5)/.3);pose(HB.aR,40+62*e,0);if(a.shot==="b"){var d=clamp(p/.2,0,1)*(p<.24?1:0);pose(HB.aR,40-34*e-(p>.24&&p<.34?10:0),0);pose(HB.aL,30+40*e-58*d,0)}pose(HB.up,p>.28&&p<.45?-9:2,0);return}
/* Kılıç arkadan öne, tepeden iner: izi kahramanın önünde açılır */
if(y!=="spin"&&y!=="cast")pose(HB.aR,p<.2?40+165*(1-Math.pow(1-p/.2,2)):p<.36?205-(p-.2)/.16*175:30+10*clamp((p-.42)/.4,0,1),0);
if(y==="cast"){b.hl*=.1;e=p<.18?p/.18:p<.29?1:p<.34?1-(p-.29)/.05:0;var r=p<.29?0:p<.34?(p-.29)/.05:p<.6?1:1-Math.min(1,(p-.6)/.3);pose(HB.aR,40*(1-e)*(1-r)+168*e+96*r,0);pose(HB.aL,30*(1-e)*(1-r)+168*e+92*r,0);pose(HB.up,8*e-16*r,0);b.hy=7*e}
else if(y==="jump"){e=p<.08?0:p<.34?(p-.08)/.26:1;b.hy=58*Math.sin(Math.PI*e);pose(HB.up,p<.28?14:-22*(1-clamp((p-.45)/.35,0,1)),0);if(p<.34){pose(HB.lL,38,0);pose(HB.lR,-30,0)}pose(HB.aL,p<.28?-120:50,0)}
else if(y==="spin"){e=clamp((p-.14)/.4,0,1);b.hr=-720*(1-(1-e)*(1-e));if(p>.1&&p<.6){pose(HB.aR,88,0);pose(HB.aL,80,0)}}
else if(y==="dash")b.hl*=p>.24&&p<.5?1.7:1}
var battleTick90=battleTick;battleTick=function(n){var b=battle;if(!b)return;battleTick90(n);if(battle!==b||!b.gl)return;var a=b.act;if(a&&!a.fx&&n<=a.t+60||a&&!a.fx&&a.pr)fxBegin(b,a);if(a&&!b.end)fxPose(b,a,b.now);else{b.hy=0;b.hr=0}if(b.fh&&b.now-b.fh<240&&!(a&&a.w==="h"))b.hl-=(1-(b.now-b.fh)/240)*(b.hkb||8);fxCam(b,performance.now())};

/* ---- Canavarın hamlesi ve alınan darbe ---- */
var slashFx90=slashFx;slashFx=function(m){if(!fxOn())return slashFx90(m);var t=performance.now(),b=battle,C0=fxHero(74),mv=m.fxm,c=mv?FXB[mv]||"#ff4a4a":"#ff5548",S=fxS(),i,big=m.gd||mv==="smash"?1.35:1;m.fxm=null;if(mv==="burn"||mv==="poison"||mv==="freeze"){fxFire(t,C0,12,38,[c,"#ffffff",c],{d:160});fxRing(t,360,C0,10,80,c,.9);fxGring(t,420,[0,b.hl||0],10,80,c,.8)}
else if(mv==="smash"){fxGring(t,520,[0,b.hl||0],10,150,c,1);fxArc(t-40,320,C0,80,52,-.5,-3.6,.9,-.4,c,1);fxShard(t,fxHero(4),14,400,["#6b5a4a","#8a7a66","#4a3f36"],{s:1.4});fxPuff(t,fxHero(4),6,42,"#a08f7a",{a:.5})}
else for(i=-1;i<=1;i++)(function(i){fxF(t+(i+1)*28,250,function(u){var e=Math.min(1,u/.35),f=1-Math.max(0,(u-.35)/.65),x=C0[0]+i*17*S*big,y=C0[1],l=42*S*big,A=[x+l*.55,y-l,C0[2]],B2=[A[0]-l*1.1*e,A[1]+l*2*e,C0[2]];fxSeg(A,B2,6.5*S*big,2,glRGB(c),f);fxSeg(A,B2,2.2*S*big,2,[1,1,1],f)})})(i);
fxFlare(t,C0,62*big,c,180);fxSpark(t,C0,8*big,320,c,{dir:Math.PI,sp:2.2});b.hkb=mv==="smash"?24:m.gd?15:10};
var hurtHero90=hurtHero;hurtHero=function(d,n){var b=battle;if(!fxOn())return hurtHero90(d,n);var s=b.shield,p=b.act&&b.act.par,k=clamp(d/b.maxH*4,0,1),t=performance.now(),q=fxHero(66);hurtHero90(d,n);if(!b.act||b.act.w==="h"){fxFire(t,q,6,24,["#ff8a3d"]);return}if(p){fxFlare(t,fxHero(80,26),130,"#9ff0ff",260);fxSpark(t,fxHero(80,26),16,460,"#dff8ff",{dir:-.4,sp:2.2,s:1.3});fxStop(110);fxShake(5,240);fxZoom(.05,320);sfx("block");fxBuzz(24)}else if(b.fxSh>t-60||s){fxP(t,420,q,{s:[84*fxS(),96*fxS()],T:10,c:"#7fb4ff",a:1});fxSpark(t,q,9,320,"#a8ccff",{});sfx("block");fxShake(3,200)}else{fxFlash("#ff1a2a",.25+.35*k,340,7);fxShake(3+9*k,300);fxStop(35+50*k);if(k>.5)fxBuzz(k>.8?40:22)}if(!eco())fxHot(120)};
/* Kalkanın son darbesi: monAct kalkanı hurtHero'dan önce siler, o yüzden önceden işaretlenir. İyileşme ve kabuk hareketleri de burada */
var monAct90=monAct;monAct=function(m,n,par){var b=battle,mv;if(!fxOn())return monAct90(m,n,par);if(b.shield)b.fxSh=performance.now();mv=m.fxm;monAct90(m,n,par);if(m.dead||!m.fxm)return;m.fxm=null;var t=performance.now(),c=FXB[mv];if(mv==="heal")fxMotes(t,fxMon(m,0),14,c);else if(mv==="shield"){var q=fxMon(m);fxP(t,560,q,{s:[30*fxS(),Math.max(70*fxS(),q[3]*1.3)],T:10,c:c,a:1,ho:3})}};
var petAct90=petAct;petAct=function(n,S){if(!fxOn())return petAct90(n,S);FX.spell={c:S&&S.ally?"#9fe0ff":"#ffc46a",cut:1};try{petAct90(n,S)}finally{FX.spell=null}if(!S||!battle)return;var t=performance.now();if(S.f==="heal"||S.ally&&S.c==="sif"&&S.i%4===0)FXS.heal(t,null,"#7dff9a");else if(S.f==="shield")FXS.ward(t,null,"#7fb4ff");else if(S.f==="stunall"||S.f==="stun")alive().slice(0,3).forEach(function(m){fxRing(t,420,fxMon(m,.9),8,50,"#ffe066",.9)})};

/* Büyüyen hasar yazısı ekranın dışına taşmasın */
var popAt90=popAt;popAt=function(x,y,t,cl,col){var W=$("stage").clientWidth;if(cl==="cr"&&(FX.pp||[]).some(function(q){return q[4]&&Date.now()-q[2]<300}))t=String(t).split(" ")[0];var h=Math.min(W/2-6,String(t).length*(cl==="cr"?12:cl==="sk"?5.5:8));var n=Date.now(),L=FX.pp=(FX.pp||[]).filter(function(q){return n-q[2]<380}),i;x=clamp(x,h,W-h);for(i=0;i<5&&L.some(function(q){return Math.abs(q[0]-x)<h+q[3]-8&&Math.abs(q[1]-y)<24});i++)y-=26;L.push([x,y,n,h,cl==="cr"]);popAt90(x,y,t,cl,col)};

/* ---- Çizim ---- */
/* Süren etkiler: yanma, zehir, sersemlik, donma ve kalkan. Az sayıda parça, yerleri saatten hesaplanır */
function fxAura(b,now){var S=fxS(),T=now/1000,i,u,q;b.mons.forEach(function(m){if(m.dead||!m.burn&&!m.poi&&!m.stun&&!m.kan&&!m.flc&&!m.sas&&!m.off&&!(m.sh>0))return;q=fxMon(m);var R=q[3];if(m.burn)for(i=0;i<5;i++){u=(T*1.3+i*.2)%1;fxBil(q[0]+Math.sin(i*2.4)*R*.55+Math.sin(T*5+i)*3*S,q[1]+R*.7-u*R*1.5,q[2],11*S*(1-u)+2,14*S*(1-u)+2,0,0,i%2?[1,.42,.1]:[1,.72,.25],.75*Math.sin(Math.PI*u),1)}
if(m.poi)for(i=0;i<4;i++){u=(T*.7+i*.25)%1;fxBil(q[0]+Math.sin(i*2.1)*R*.5,q[1]+R*.5-u*R*1.3,q[2],(3+4*u)*S,(3+4*u)*S,0,1,[.5,1,.35],Math.sin(Math.PI*u),1)}
if(m.stun)if(m.frz){for(i=0;i<5;i++)fxBil(q[0]+Math.sin(i*2.6)*R*.6,q[1]+R*(.75-i*.36),q[2],3.5*S,11*S,Math.sin(i*7),6,[.72,.93,1],.75,0);fxBil(q[0],q[1],q[2],R*1.2,R*1.2,0,0,[.5,.85,1],.35,1)}else for(i=0;i<3;i++){u=T*3.4+i*2.094;fxBil(q[0]+Math.cos(u)*24*S,q[1]-R*1.12+Math.sin(u)*7*S,q[2]+Math.sin(u)*20,10*S,10*S,T*2,3,[1,.88,.4],1,1)}
fxDrm(m,q,R,T,S);if(m.sh>0)fxBil(q[0],q[1],q[2],Math.max(R*1.15,50*S),R*1.2,0,10,[.75,.68,.52],.5,1)});
if(b.hs&&!b.end&&b.hp>0){q=fxHero(66);q=[q[0],q[1]-(b.hy||0)*S,q[2]];fxDrm(b.hs,q,62*S,T,S);if(b.hs.q)for(i=0;i<4;i++){u=(T*.7+i*.25)%1;fxBil(q[0]+Math.sin(i*2.1)*31*S,q[1]+(31-u*80)*S,q[2],(3+4*u)*S,(3+4*u)*S,0,1,[.5,1,.35],Math.sin(Math.PI*u),1)}}
if(b.shield&&!b.end){q=fxHero(66);fxBil(q[0],q[1]-(b.hy||0)*S,q[2],66*S,80*S,0,10,[.45,.68,1],.2+.05*Math.sin(T*3),1)}}
/* Kanama: düşen damlalar. Felç: gövdeyi saran halkalar. Şaşkınlık: baş çevresinde dönen mor yıldızlar. Kahraman ve canavar için ortak */
function fxDrm(o,q,R,T,S){var i,u;if(o.kan)for(i=0;i<4;i++){u=(T*.9+i*.25)%1;fxBil(q[0]+Math.sin(i*2.7)*R*.45,q[1]-R*.3+u*u*R*1.2,q[2],3.4*S,5.5*S,0,1,[1,.16,.22],.95*(1-u),0)}
if(o.flc||o.off==="flc")for(i=0;i<3;i++)fxBil(q[0]+Math.sin(T*23+i*2)*1.5*S,q[1]+R*(.55-i*.5),q[2],R*.8,R*.16,0,10,[1,.88,.35],.55+.3*Math.sin(T*17+i*2),1);
if(o.sas||o.off==="sas")for(i=0;i<3;i++){u=-T*2.6+i*2.094;fxBil(q[0]+Math.cos(u)*26*S,q[1]-R*1.12+Math.sin(u)*8*S,q[2]+Math.sin(u)*20,9*S,9*S,-T*2,3,[.86,.55,1],1,1)}}
/* Silahın çizdiği yay. Açı fxPose içindeki savuruşla aynıdır */
function fxTrail(b){var a=b.act;if(!a||a.w!=="h"||a.shot||a.sk&&(FXC[a.kn]||"cast")==="cast"||FXC[a.kn]==="spin"||a.off)return;var p=(b.now-a.t)/a.d;if(p<.2||p>.6)return;var hd=p<.36?205-(p-.2)/.16*175:30,tl=p<.36?Math.min(205,hd+150):180-150*clamp((p-.38)/.18,0,1),f=p<.42?1:1-(p-.42)/.18,n=12,i,p0=null,c=a.sk?glRGB(SKL[a.sk].c):fxTone();if(tl-hd<4)return;for(i=0;i<=n;i++){var g=tl+(hd-tl)*i/n,q=[fxArm(g,.3),fxArm(g,1.12)];q[0][2]+=6;q[1][2]+=6;if(p0)fxQ([p0[0],q[0],q[1],p0[1]],4,c,f,1,[(i-1)/n,-1,i/n,-1,i/n,1,(i-1)/n,1]);p0=q}}
function fxBack(b){if(!fxInit()||FX.g.no)return;var now=performance.now(),D=FX.dim,gl=GL.gl;FX.n=0;if(D){var u=(now-D.t)/D.l;if(u>=1)FX.dim=null;else if(u>=0)fxQ([[-1,1,0],[1,1,0],[1,-1,0],[-1,-1,0]],8,D.c,D.a*Math.min(1,u/.2,(1-u)/.3),0)}if(FX.p.length||FX.f.length)fxStep(now,true);if(!FX.n)return;gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.disable(gl.DEPTH_TEST);fxFlush()}
function fxFront(b){if(!FX.g||FX.g.no)return;var now=performance.now();FX.n=0;fxTrail(b);fxAura(b,now);if(FX.p.length||FX.f.length)fxStep(now,false);fxFlush()}
var btlGo90=btlGo;btlGo=function(o){FX.p.length=FX.f.length=0;FX.sh=FX.zm=FX.dim=null;FX.stop=FX.hot=0;return btlGo90(o)};

/* ---- Sesler ---- */
SFX.swing=function(o,t){hiss(o,t,.16,1500,.28)};
SFX.charge=function(o,t){tone(o,t,140,620,.42,"sine",.22,.2);hiss(o,t,.42,2400,.08)};
SFX.boom=function(o,t){tone(o,t,150,38,.45,"sine",.85);hiss(o,t,.38,260,.85,"lowpass");hiss(o,t,.12,1800,.4)};
SFX.fire=function(o,t){hiss(o,t,.6,620,.7);tone(o,t,180,50,.4,"sawtooth",.22);hiss(o,t+.08,.5,1600,.2)};
SFX.zap=function(o,t){[0,.07,.13].forEach(function(d){hiss(o,t+d,.08,4200,.5);tone(o,t+d,1500-d*4000,180,.07,"square",.14)});tone(o,t,110,45,.35,"sawtooth",.3)};
SFX.ice=function(o,t){seq(o,t,[96,91,88,84],.045,.3,"sine",.16);hiss(o,t,.3,5200,.25)};
SFX.dark=function(o,t){tone(o,t,90,42,.6,"sawtooth",.36);tone(o,t,420,70,.4,"triangle",.3);hiss(o,t,.4,400,.4,"lowpass")};
SFX.holy=function(o,t){seq(o,t,[72,79,84,88],.06,.7,"sine",.18);hiss(o,t,.4,6000,.07)};
SFX.block=function(o,t){tone(o,t,1250,1180,.22,"triangle",.3);tone(o,t,1930,1880,.16,"sine",.2);hiss(o,t,.06,3200,.5)};
SFX.hit=function(o,t){hiss(o,t,.1,1100,.65);tone(o,t,230,70,.16,"triangle",.7);tone(o,t,90,42,.14,"sine",.6)};
SFX.crit=function(o,t){hiss(o,t,.22,1900,.75);tone(o,t,320,48,.28,"sawtooth",.34);tone(o,t,110,36,.35,"sine",.8);tone(o,t+.02,1400,700,.16,"square",.1)};
