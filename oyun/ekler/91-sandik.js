/* ---- 91. Savaş sonu sandığı ve içinden çıkanların sunumu.
   Sandık kahramanla aynı sahnede WebGL ile çizilir: gökten döne döne düşer, içindeki en iyi ganimetin rengini sızdırır, dokununca sarsılıp patlar.
   Dokunma alanı eski DOM sandığıdır (#bchest .chit), eğitim de onu gösterir. WebGL kapalıysa eski sandık görünür.
   Ganimet kartları (rwShow) açılan bir sandıktan çıkıyorsa tek tek oradan uçar, en iyisi ortada büyür. İlk dokunuş geçişi bitirir, ikincisi kapatır.
   battle.ch = {t: düşmeye başladığı an, o: açıldığı an, R: en iyi nadirlik, c: rengi, n: gövde, l: kapak, in: iç ışık} ---- */
var CHW=[["#8a5222","#a8682c","#ffd54a"],["#3f6a46","#57895a","#e8c35a"],["#2d4f8a","#4570b4","#dfe8f5"],["#4b2c86","#6d46b4","#ffd54a"],["#6a1526","#96263a","#ffe08a"]],CHO=860,CHB=430;
function chBest(L){return clamp(L.reduce(function(a,x){return Math.max(a,x.r||0)},0),0,4)}
function chNode(R){var W=CHW[R],G=W[2],g=RAR[R][1],n={k:"g",e:{},c:[]},l={k:"g",e:{},c:[]};
[[0,11,0,44,22,30,W[0]],[0,1,0,46,2,32,G],[-15,11.5,0,4,23,31,G],[15,11.5,0,4,23,31,G],[0,20.5,0,46,3,32,G],[0,14,16,11,13,2,G],[0,14,17.3,4,5,1,g,0,g],[-22.6,12,0,2,7,7,G],[22.6,12,0,2,7,7,G]].forEach(function(q){cubeN(n,q)});
[[0,27,0,44,9,30,W[1]],[0,33,0,42,4,24,W[1]],[-15,28.5,0,4,13,31,G],[15,28.5,0,4,13,31,G],[0,35.6,0,8,2,22,G],[0,26,16,13,8,2,G]].forEach(function(q){cubeN(l,q)});
cubeN(n,[0,21,0,38,2,24,g,0,g]);var q=n.c[n.c.length-1];n.c.push(l);return{n:n,l:l,q:q}}
function chPos(b){return[0,0,(b.wD||b.md.d)*.98]}
function chAt(b,y){var p=chPos(b),q=fxM(b.Rb,p[0],-y/fxS(),p[2]);q[2]+=50;return q}
/* Sandığın o anki duruşu. Yalnızca saatten hesaplanır, tek seferlik olaylar h.ev ile bir kez işlenir */
function chDraw(b){var h=b.ch,now=performance.now(),gl=GL.gl,u=GL.u,P=chPos(b),a=now-h.t,o=h.o?now-h.o:-1,S=78/(44*fxS()),y=0,ry=24,rz=0,lid=0,sy=1,hot=0,k;if(a<0)return;
if(a<420){k=a/420;y=(1-k*k)*420;ry=24+(1-k)*560;rz=(1-k)*-22}
else{if(!(h.ev&1)){h.ev|=1;chLand(b)}k=a-420;if(k<260){y=30*Math.sin(Math.PI*k/260);rz=7*Math.sin(Math.PI*2*k/260);lid=16*Math.sin(Math.PI*k/260)}else if(k<400)y=8*Math.sin(Math.PI*(k-260)/140);if(k<110)sy=1-.24*Math.sin(Math.PI*k/110);else if(k>260&&k<350)sy=1-.1*Math.sin(Math.PI*(k-260)/90)}
if(o<0&&a>900){k=(a-900)%1700;if(k<380){var f=Math.sin(Math.PI*k/380);rz=Math.sin(k*.075)*4.5*f;y=5*f;lid=9*f;hot=.16*f;if((h.rt||0)!==Math.floor((a-900)/1700)+1){h.rt=Math.floor((a-900)/1700)+1;sfx("chrat");chLeak(b,5)}}}
if(o>=0){if(o<CHB){k=o/CHB;rz=Math.sin(o*.11)*(2+8*k);y=4*k;lid=4+14*k*k;sy=1-.1*k;hot=.45*k*k}else{if(!(h.ev&2)){h.ev|=2;chBurst(b)}k=Math.min(1,(o-CHB)/360);var e=1+2.2*Math.pow(k-1,3)+1.2*Math.pow(k-1,2);lid=18+104*e;y=k<1?34*Math.sin(Math.PI*k):0;sy=k<.35?1+.16*Math.sin(Math.PI*k/.35):1;hot=.4*(1-k)}}
h.q.hid=!(lid>5);h.y=y;h.l.e._mx=mMul(mMul(mT(0,-22,-15),mRx(lid)),mT(0,22,15));h.n.e._mx=mMul(mMul(mMul(mMul(mMul(mT(P[0],-y/fxS(),P[2]),mRy(ry-ang)),mRz(rz)),mT(0,0,0)),mS(S)),[1,0,0,0,0,sy,0,0,0,0,1,0,0,0,0,1]);
gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.disable(gl.DEPTH_TEST);gl.uniform1f(u.E,1);gl.uniformMatrix4fv(u.M,false,glF(mMul(b.Rb,mT(P[0],.5,P[2]))));k=S*58*(1-Math.min(.6,y/420));gl.uniform3f(u.S,k,.5,k);gl.drawArrays(gl.TRIANGLES,0,36);gl.uniform1f(u.E,0);
if(a>420&&FX.g&&!FX.g.no){FX.n=0;chGlow(b,now,a,o);fxFlush()}gl.enable(gl.DEPTH_TEST);gl.uniform1f(u.H,hot);glScene({c:[h.n]},b.Rb);gl.uniform1f(u.H,0)}
/* Arkadaki ışık: nadirlik rengi, üst nadirliklerde dönen huzmeler */
function chGlow(b,now,a,o){var h=b.ch,q=chAt(b,30),c=glRGB(h.c),f=Math.min(1,(a-420)/400),T=now/1000,p=.85+.15*Math.sin(T*3),i,n=h.R>1?8:0,bo=o>=CHB?Math.min(1,(o-CHB)/160):0;if(o>=0&&!bo)p=.9+o/CHB*.6;
fxBil(q[0],q[1],q[2],(92+bo*80)*p,(86+bo*80)*p,0,0,c,f*(.38+.12*h.R),1);if(bo)n=12;for(i=0;i<n;i++){var g=T*(bo?.9:.4)+i/n*6.283,l=(bo?250*bo:84+h.R*9)*(i%2?1:.72);fxSeg([q[0]+Math.cos(g)*14,q[1]+Math.sin(g)*14,q[2]],[q[0]+Math.cos(g)*l,q[1]+Math.sin(g)*l,q[2]],bo?15:8,2,c,f*(bo?.5:.3),1,[-.1,-1,1,-1,1,1,-.1,1])}
var P=chPos(b);fxFlo(b.Rb,P[0],P[2],(52+6*Math.sin(T*3))/fxS()*1.1,0,1,c,f*.75,1)}
function chLand(b){var q=chAt(b,4),h=b.ch,t=performance.now();sfx("chdrop");fxShake(8,320);fxBuzz(40);fxHot(200);fxPuff(t,q,9,44,"#a89a8a",{a:.5});fxGring(t,480,[0,chPos(b)[2]],8,105,h.c,.9);fxShard(t,q,7,300,["#6b5a4a","#8a7a66","#4a3f36"],{fl:q[1],s:1.1});fxSpark(t,chAt(b,26),8+h.R*4,300,h.c,{})}
function chLeak(b,n){var t=performance.now(),q=chAt(b,38),S=fxS(),i;for(i=0;i<n+b.ch.R*2;i++)fxP(t+fxR(0,260),fxR(500,900),[q[0]+fxR(-30,30),q[1],q[2]],{v:[fxR(-16,16)*S,-fxR(50,110)*S],k:.8,s:[fxR(3,6)*S,1],T:i%3?0:3,c:i%4?b.ch.c:"#fff6d0",fi:.15})}
/* Patlama: ışık sütunu, halkalar ve kıvılcımlar */
function chBurst(b){var h=b.ch,t=performance.now(),q=chAt(b,34);sfx("chopen");fxBuzz(h.R>2?[40,40,40]:30);fxShake(6+h.R*2,420);fxZoom(.05,500);fxFlash(h.c,.16+.04*h.R,380);
fxBeam(t,680,chAt(b,18),430,34+h.R*7,h.c,.8);fxFlare(t,q,150+h.R*25,h.c,340);fxRing(t,460,q,12,130+h.R*14,h.c,.9);if(h.R>1)fxRing(t+90,520,q,10,95,"#ffffff",.6);fxGring(t,560,[0,chPos(b)[2]],14,170,h.c,1);fxSpark(t,q,18+h.R*6,520,h.c,{dir:-1.57,sp:2.4,s:1.4,g:600});fxSpark(t+60,q,10,420,"#ffe9a0",{dir:-1.57,sp:1.8,g:500})}
function chOpen(b,c){if(c.classList.contains("opening")||b.ch&&performance.now()-b.ch.t<420)return;c.classList.add("opening");var h=b.ch,go=function(){if(battle===b)rwShow(b.tower?"🗼 "+b.tn+" dalga geçtin!":"🏆 "+b.M.n+" yenildi!",b.outR,function(){c.remove();if(battle===b){b.ch=null;showRes()}})};
if(!h){sfx("chest");setTimeout(go,1050);return}h.o=performance.now();sfx("charge");fxDim(.55,CHO+300);fxGather(h.o,CHB,chAt(b,30),h.c,18,120);fxHot(CHO);setTimeout(go,CHO)}
dropChest=function(b){var st=$("stage"),sc=$("sc"),c=chestEl("drop fall"),R=chBest(b.outR);c.id="bchest";c.style.left=(sc.offsetLeft+(b.bx||0))+"px";c.style.top=sc.offsetTop+"px";c.style.setProperty("--chc",RAR[R][1]);if(fxOn()){c.classList.add("glch");b.ch=Object.assign(chNode(R),{t:performance.now()+60,o:0,R:R,c:RAR[R][1],ev:0});b.chT=b.now;b.mons.forEach(function(m){if(m.g._n&&!(m.op<.5))fxPuff(performance.now(),fxMonG(m),4,40,"#8d8398",{a:.5})})}
st.appendChild(c);c.addEventListener("click",function(e){e.stopPropagation();chOpen(b,c)})};
function fxMonG(m){return fxMon(m,.12)}
/* Yenilen canavarlar sandık düşerken toza karışır, yoksa sandık üstlerine biner */
var battleTick91=battleTick;battleTick=function(n){battleTick91(n);var b=battle;if(b&&b.ch&&b.now-b.chT>120)b.mons.forEach(function(m){m.op=0})};
var fxFront91=fxFront;fxFront=function(b){if(b.ch&&b.Rb)chDraw(b);fxFront91(b)};

/* ---- Ganimetin ortaya gelişi ---- */
var rwShow91=rwShow;rwShow=function(title,list,done,rar){var ch=document.querySelector(".chest.opening"),L,o,row,C,n,best,R,cx,cy,A=[],T=[],end=0;if(!ch||!list.length)return rwShow91(title,list,done,rar);
L=list.map(function(x,i){return[x,i]}).sort(function(a,b){return(a[0].r||0)-(b[0].r||0)||a[1]-b[1]}).map(function(q){return q[0]});sfL.reward=sfL.rare=Date.now();rwShow91(title,L,done,rar);o=document.body.lastElementChild;if(!o||!o.classList.contains("rwo"))o=[].slice.call(document.querySelectorAll(".rwo")).pop();if(!o)return;
o.classList.add("sds");row=o.querySelector(".rwr");C=[].slice.call(row.children);n=C.length;R=ch.querySelector(".chit").getBoundingClientRect();cx=R.left+R.width/2;cy=R.top+R.height*.45;best=chBest(L);o.style.setProperty("--chx",cx+"px");o.style.setProperty("--chy",cy+"px");o.style.setProperty("--chc",RAR[best][1]);
if(lessMo()||!C[0].animate){C.forEach(function(c){c.style.animation="none"});sfx(best>2?"rare":"reward");return}
var big=best>1&&(L[n-1].it||L[n-1].pv||best>2)?n-1:-1,st=Math.min(150,1100/n),t0=120,M=[innerWidth/2,innerHeight*.44],B0=C.map(function(c){c.style.animation="none";return c.getBoundingClientRect()});
function at(ms,f){T.push(setTimeout(f,ms))}
C.forEach(function(c,i){var r=B0[i],x=r.left+r.width/2,y=r.top+r.height/2,dx=cx-x,dy=cy-y,d=t0+i*st,rr=L[i].r||0,k;
if(i===big){var mx=M[0]-x,my=M[1]-y,tx=" perspective(700px) ",hold=best>3?1150:best>2?950:700,D=520+hold+380;d+=120;c.style.zIndex=5;k=[{transform:"translate("+dx+"px,"+dy+"px)"+tx+"rotateY(-540deg) scale(.1)",opacity:0,easing:"cubic-bezier(.2,.7,.3,1)"},{opacity:1,offset:.06},{transform:"translate("+mx+"px,"+(my-14)+"px)"+tx+"rotateY(0deg) scale(2.35)",offset:420/D,easing:"ease-out"},{transform:"translate("+mx+"px,"+my+"px)"+tx+"rotateY(0deg) scale(2.1)",offset:520/D,easing:"linear"},{transform:"translate("+mx+"px,"+my+"px)"+tx+"rotateY(0deg) scale(2.2)",offset:(520+hold)/D,easing:"cubic-bezier(.6,-.2,.3,1)"},{transform:"translate(0px,0px)"+tx+"rotateY(0deg) scale(1)",opacity:1}];
A.push(c.animate(k,{duration:D,delay:d,fill:"both"}));var ry=el("i","sdr"),fl=el("i","sdf"),nm=el("em","sdn",RAR[best][0]);ry.style.top=fl.style.top=M[1]+"px";nm.style.top=M[1]-172+"px";[ry,fl,nm].forEach(function(e){o.insertBefore(e,o.firstChild)});
A.push(ry.animate([{opacity:0,transform:"scale(.2) rotate(0deg)"},{opacity:1,transform:"scale(1) rotate(14deg)",offset:.2},{opacity:1,transform:"scale(1.05) rotate(50deg)",offset:.8},{opacity:0,transform:"scale(1.2) rotate(64deg)"}],{duration:hold+620,delay:d+300,fill:"both"}),fl.animate([{opacity:1,transform:"scale(.1)"},{opacity:0,transform:"scale(1)"}],{duration:520,delay:d+380}),o.querySelector("h2").animate([{opacity:1},{opacity:0,offset:.15},{opacity:0,offset:.85},{opacity:1}],{duration:D-380,delay:d+200}),nm.animate([{opacity:0,transform:"translate(-50%,24px) scale(.6)"},{opacity:1,transform:"translate(-50%,0) scale(1.12)",offset:.16},{opacity:1,transform:"translate(-50%,0) scale(1)",offset:.82},{opacity:0,transform:"translate(-50%,-12px) scale(1)"}],{duration:hold+260,delay:d+400,fill:"both"}));
at(d+390,function(){sfx("rare");fxBuzz(best>2?[30,40,50]:30);if(best>2&&!(rar>=3))confetti(best>3?44:26);if(best>3)shakeFx()});at(d+D-60,function(){sfx("equip");c.classList.add("sdp")});end=Math.max(end,d+D)}
else{k=[{transform:"translate("+dx+"px,"+dy+"px) rotate("+(i%2?-50:50)+"deg) scale(.12)",opacity:0,easing:"cubic-bezier(.25,.6,.4,1)"},{opacity:1,offset:.12},{transform:"translate("+dx*.35+"px,"+(Math.min(dy*.35,0)-70)+"px) rotate("+(i%2?-8:8)+"deg) scale(1.12)",offset:.6,easing:"cubic-bezier(.5,0,.8,.6)"},{transform:"translate(0px,0px) rotate(0deg) scale(.9,1.06)",offset:.86,easing:"ease-out"},{transform:"translate(0px,0px) rotate(0deg) scale(1)",opacity:1}];
A.push(c.animate(k,{duration:520,delay:d,fill:"both"}));at(d+440,function(){sfx(L[i].e==="🪙"?"coin":"card");c.classList.add("sdp")});end=Math.max(end,d+520)}});
A.push(o.querySelector(".rwh").animate([{opacity:0},{opacity:.6}],{duration:250,delay:end,fill:"backwards"}));at(end+40,fin);var ok=0;
function fin(){if(ok)return;ok=1;T.forEach(clearTimeout);A.forEach(function(a){try{a.cancel()}catch(e){}});o.querySelectorAll(".sdr,.sdf,.sdn").forEach(function(e){e.remove()});C.forEach(function(c,i){c.style.zIndex="";c.classList.add("sdp");if(i===big)c.classList.add("sdw")})}
var tap0=Date.now();o.addEventListener("click",function(e){if(ok)return;e.stopImmediatePropagation();if(Date.now()-tap0>250)fin()},true)};

SFX.chdrop=function(o,t){tone(o,t,120,44,.26,"sine",.9);hiss(o,t,.14,420,.8,"lowpass");tone(o,t+.02,310,180,.08,"square",.12);tone(o,t+.27,150,70,.12,"sine",.4)};
SFX.chrat=function(o,t){[0,.08,.15,.23].forEach(function(d,i){tone(o,t+d,210+i%2*60,140,.045,"square",.07);hiss(o,t+d,.03,1700,.14)})};
SFX.chopen=function(o,t){hiss(o,t,.3,500,.4);tone(o,t,90,40,.35,"sine",.7);seq(o,t+.06,[67,72,76,79,84],.055,.45,"triangle",.24);seq(o,t+.36,[88,91],.05,.9,"sine",.13)};
SFX.card=function(o,t){hiss(o,t,.05,2600,.28);tone(o,t,660,880,.09,"triangle",.2)};
