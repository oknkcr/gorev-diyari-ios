/* ---- 33. Kuşanma kuralları: sınıf şartı, eşya seviyesi ve yalnızca nadir malzemeyle üretilen sınıf setleri.
   i.cl = eşyayı takabilen sınıflar (yoksa herkes), i.lv = gereken seviye, i.nr = tarifinde sıradan malzeme yok. Yoldaşlara kural uygulanmaz.
   Zırh, kask ve kalkanların bir kısmı ile bütün pelerin ve kanatlar ortaktır, silahlar hep sınıfa bağlıdır.
   Kimlikler sunucuda da listelidir (sunucu/02-esyalar.sql): değiştirme, silme.
   data.krl = eski kayıt kurallara geçirildi, data.cfr = bir kez bedava sınıf değiştirme hakkı ---- */
var CLA=["sav","buy","okc","sif"],CLW={sav:"kılıç, balta, çekiç, mızrak",buy:"büyü asası",okc:"yay, mızrak, hançer",sif:"şifa asası, orak, çekiç"},
CLI={sav:"w1 w2 w4 w5 n3 k4 xw xl zs b2 b6 lg1 d0we d1we d2we d3we d4we rw2 rw4 rw5 q3 q8 q26 q32 q38 u27 h2 h3 zh n8 pb1 q6 u7 a2 a5 k8 pb2 q7 u8 zb n4 q9 q33 u10",
buy:"w3 w6 n7 rw1 lg2 q24 u19 u20",okc:"rw0 rw6 lg3 u21 n1 xm q12 xa b1 q13 q15 pb3",sif:"k6 u9 lg4 q18 k5 q19 q20 q21 u16",
"sav okc":"q14 k1 q30 a3 q31 s2","sav buy":"u25 u28","sav sif":"k2","buy okc":"a4","buy sif":"rw3 u15 u33 h4 b4 n2 q25 u26 s3 xs b9 q27 u22","okc sif":"u3 u13 u14"};

/* Parçaları hazır kalıplardan kurar. P: a ana renk, b ikinci renk, t süs metali, g parlayan renk, d koyu renk. k: 0 usta, 1 efsane işi */
function kuHelm(c,P,k){var a=P.a,b=P.b,t=P.t,g=P.g,d=P.d;
if(c==="sav")return[[0,130,0,42,20,40,a],[0,121,20.5,38,5,3,d],[0,121,22.2,30,2,1,g,0,g],[0,108,20,6,20,3,t],[-20.5,110,2,4,22,32,a],[20.5,110,2,4,22,32,a],[0,141,0,8,6,42,t]].concat(k?[[-26,140,0,10,7,9,t],[26,140,0,10,7,9,t],[-32,150,0,6,18,7,b],[32,150,0,6,18,7,b],[0,150,-4,6,16,38,P.p],[0,143,21,10,8,3,g,0,g]]:[[0,149,-4,6,12,34,P.p]]);
if(c==="buy")return[[0,132,0,60,4,56,a],[0,138,0,42,9,40,b],[0,138,20.6,11,7,2,g,0,g],[0,147,-2,32,10,30,a],[2,156,-5,22,10,20,a],[5,165,-9,13,9,12,a],[8,172,-13,7,7,7,t],[0,134.6,0,44,2,42,t]].concat(k?[[-22,140,0,4,12,20,t],[22,140,0,4,12,20,t],[-27,149,0,4,10,8,g,0,g],[27,149,0,4,10,8,g,0,g],[-9,149,13.4,4,4,1,g,0,g],[7,154,6,4,4,1,g,0,g]]:[[-8,148,13.4,4,4,1,g,0,g]]);
if(c==="okc")return[[0,135,-1,43,10,42,a],[0,114,-19.6,43,38,4,a],[-20.8,114,-2,4,38,36,a],[20.8,114,-2,4,38,36,a],[0,130,20.4,43,6,4,b],[0,141,-6,30,5,28,b],[-22.6,126,8,2,5,10,t],[24,140,-4,2,24,6,P.p],[24,151,-8,2,12,5,t]].concat(k?[[0,131,23,12,6,2,g,0,g],[-24,140,-4,2,24,6,P.p],[-24,151,-8,2,12,5,t],[0,146,-10,10,8,24,t],[0,147,4,6,6,8,g,0,g]]:[[0,130,22.8,7,4,1,g,0,g]]);
return[[0,136,0,41,5,39,t],[0,138,20.4,9,9,2,g,0,g],[-13,139,19.6,7,6,2,b],[13,139,19.6,7,6,2,b],[-20.6,139,4,2,7,10,b],[20.6,139,4,2,7,10,b],[0,139,-19.6,16,6,2,b]].concat(k?[[-26,148,-4,4,22,8,t],[26,148,-4,4,22,8,t],[-31,160,-4,8,5,7,b],[31,160,-4,8,5,7,b],[-22,161,-4,7,5,6,b],[22,161,-4,7,5,6,b],[0,151,19,5,16,3,t],[0,162,19,6,6,3,g,0,g]]:[[0,163,-8,34,3,4,g,0,g],[0,163,8,34,3,4,g,0,g],[-16,163,0,4,3,16,g,0,g],[16,163,0,4,3,16,g,0,g]])}
function kuArmor(c,P,k){var a=P.a,b=P.b,t=P.t,g=P.g,d=P.d,z=[[0,72,0,48,52,28,a]];
if(c==="sav")z.push([0,84,15,40,20,3,b],[0,63,15,34,16,2,b],[0,74,16,36,2,1,t],[0,50,0,50,6,30,d],[0,50,15.6,10,8,2,t],[-30,98,0,22,12,26,b],[30,98,0,22,12,26,b],[-30,104.5,0,16,2,20,t],[30,104.5,0,16,2,20,t]);
else if(c==="buy")z.push([0,40,0,52,18,31,a],[0,33,0,53,3,32,t],[0,62,15,14,60,2,b],[0,92,15,30,8,3,t],[0,92,17,8,7,2,g,0,g],[0,56,0,50,4,30,t],[-30,95,0,20,6,24,b],[30,95,0,20,6,24,b]);
else if(c==="okc")z.push([0,86,15,28,20,2,b],[-10,70,15.6,7,50,2,d],[10,70,15.6,7,50,2,d],[0,53,0,50,5,30,d],[0,53,15.6,8,7,2,t],[-29,97,0,20,7,24,b],[10,84,-19,13,40,9,d],[7,108,-19,2,12,2,t],[11,111,-19,2,14,2,t],[14,107,-19,2,11,2,t]);
else z.push([0,40,0,50,16,30,a],[0,66,15,20,68,2,b],[0,80,16.6,10,10,2,g,0,g],[0,80,16.2,18,3,1,t],[0,80,16.2,3,18,1,t],[0,97,0,42,4,30,t],[0,55,0,50,4,30,t],[-29,96,0,20,5,24,b],[29,96,0,20,5,24,b]);
if(k){if(c==="sav")z.push([0,84,17,13,12,2,g,0,g],[-38,107,0,6,14,8,t],[38,107,0,6,14,8,t],[-16,84,17,5,12,1,t],[16,84,17,5,12,1,t],[0,58,16.4,26,3,1,t]);
else if(c==="buy")z.push([-31,101,0,16,5,16,t],[31,101,0,16,5,16,t],[-31,107,0,7,8,7,g,0,g],[31,107,0,7,8,7,g,0,g],[0,104,-15,46,18,4,b],[0,74,16.4,5,5,1,g,0,g],[0,64,16.4,5,5,1,g,0,g]);
else if(c==="okc")z.push([29,97,0,20,7,24,b],[-29,102,0,14,4,18,t],[29,102,0,14,4,18,t],[0,86,16.6,10,10,2,g,0,g],[-15,86,16.4,8,3,1,t],[15,86,16.4,8,3,1,t],[0,64,17,24,3,1,t]);
else z.push([-31,101,0,16,5,16,t],[31,101,0,16,5,16,t],[-37,109,0,4,12,8,b],[37,109,0,4,12,8,b],[0,57,16.6,6,6,1,g,0,g],[0,45,16.6,6,6,1,g,0,g],[0,34,0,51,3,31,t])}
return z}
function kuWeapon(c,P,k){var a=P.a,b=P.b,t=P.t,g=P.g,d=P.d,S=k?1:0;
if(c==="sav")return[[29,43,0,5,20,6,d,-50],[29,51,9,(k?32:26),6,8,t,-50],[29,51,9,8,9,10,g,-50,g],[29,77,39,(k?12:9),(k?76:66),3,P.w,-50],[29,77,39,3,(k?72:60),4.4,g,-50,g],[29,36,-8,8,6,8,t,-50]].concat(k?[[16,55,14,5,14,6,t,-50],[42,55,14,5,14,6,t,-50]]:[]);
if(c==="buy")return[[29,60,11,4,100,4,d],[29,(k?122:118),11,12,12,12,g,0,g],[29,108,11,14,4,10,t],[20,(k?120:116),11,4,24,6,t],[38,(k?120:116),11,4,24,6,t],[29,84,11,6,5,6,t],[29,14,11,6,6,6,t]].concat(k?[[14,128,11,5,20,5,b],[44,128,11,5,20,5,b],[29,138,11,5,9,5,g,0,g],[29,96,11,7,3,7,g,0,g]]:[]);
if(c==="okc")return[[29,62,19,5,24,7,d],[29,82,16,5,20,6,a],[29,42,16,5,20,6,a],[29,98,8,5,18,6,b],[29,26,8,5,18,6,b],[29,62,0,1.4,90,1.4,P.s],[29,62,19,6.6,10,8,t],[29,108,1,6,8,8,t],[29,16,1,6,8,8,t]].concat(k?[[29,86,23,3,26,6,g,0,g],[29,38,23,3,26,6,g,0,g],[29,118,4,4,14,5,t],[29,6,4,4,14,5,t],[29,62,12,2,2,42,P.s],[29,62,35,4,5,7,g,0,g]]:[[29,90,20,3,10,4,g,0,g],[29,34,20,3,10,4,g,0,g]]);
return[[29,58,11,4,96,4,d],[29,112,11,5,10,5,t],[29,122,4,5,18,5,t],[29,132,12,5,5,18,t],[29,122,20,5,16,5,t],[29,122,12,8,9,8,g,0,g],[32,98,11,10,3,6,b],[25,88,11,10,3,6,b]].concat(k?[[29,141,12,4,12,5,b],[29,136,25,4,9,7,b],[29,136,-1,4,9,7,b],[33,76,11,10,3,6,b],[29,104,11,8,4,8,g,0,g]]:[])}
function kuShield(c,P,k){var a=P.a,b=P.b,t=P.t,g=P.g,d=P.d;
if(c==="sav")return[[-38,66,0,5,40,38,a],[-38,42,0,5,10,26,a],[-38,34,0,5,8,14,a],[-41,66,0,1.4,34,5,t],[-41,58,0,1.4,46,5,t],[-42,66,0,2,11,11,g,0,g],[-41,86,0,1.6,4,38,t]].concat(k?[[-38,91,-15,5,10,7,t],[-38,91,15,5,10,7,t],[-41,74,-12,1.4,8,8,b],[-41,74,12,1.4,8,8,b],[-41,56,-11,1.4,8,6,b],[-41,56,11,1.4,8,6,b]]:[]);
if(c==="buy")return[[-38,62,0,4,38,30,d],[-41,62,1,4,34,26,P.s],[-43.6,62,0,1.6,38,30,a],[-44.8,62,0,1,26,3,t],[-44.8,62,0,1,3,20,t],[-45.4,62,0,1.6,9,9,g,0,g],[-41,62,-15,7,38,3,t]].concat(k?[[-44.8,76,11,1.4,7,7,t],[-44.8,48,11,1.4,7,7,t],[-44.8,76,-10,1.4,7,7,t],[-44.8,48,-10,1.4,7,7,t],[-42,86,0,4,6,6,g,0,g],[-42,38,0,4,6,6,g,0,g]]:[]);
if(c==="okc")return[[-38,60,0,4,30,24,a],[-38,60,0,4,22,32,a],[-40.6,60,0,1.4,22,18,b],[-41.6,60,0,2,9,9,g,0,g],[-41,72,0,1.4,4,20,t],[-41,48,0,1.4,4,20,t]].concat(k?[[-38,80,0,4,14,8,t],[-38,40,0,4,14,8,t],[-38,60,21,4,8,12,t],[-38,60,-21,4,8,12,t],[-41.6,60,8,1.4,3,8,t],[-41.6,60,-8,1.4,3,8,t]]:[]);
return[[-38,62,0,4,40,26,a],[-38,62,0,4,26,40,a],[-40.6,62,0,1.4,30,20,b],[-40.6,62,0,1.4,20,30,b],[-41.8,62,0,2,13,13,g,0,g],[-41.6,76,0,1.4,8,4,t],[-41.6,48,0,1.4,8,4,t],[-41.6,62,14,1.4,4,8,t],[-41.6,62,-14,1.4,4,8,t]].concat(k?[[-38,86,0,4,10,6,t],[-38,38,0,4,10,6,t],[-38,62,24,4,6,10,t],[-38,62,-24,4,6,10,t],[-38,79,17,4,7,7,t],[-38,79,-17,4,7,7,t],[-38,45,17,4,7,7,t],[-38,45,-17,4,7,7,t]]:[])}
function kuCape(c,P,k){var a=P.a,b=P.b,t=P.t,g=P.g,z=[[0,54,-16.5,(k?50:46),(k?86:80),3,P.v||a],[0,96,-16,52,7,7,t]];
if(c==="sav")z.push([0,62,-16.5,20,24,4.8,b],[0,62,-16.5,5,20,5.4,t],[0,66,-16.5,14,5,5.4,t],[0,(k?14:17),-16.5,48,5,4,t]);
else if(c==="buy")z.push([-12,74,-16.5,4,4,4.8,g,0,g],[10,62,-16.5,5,5,4.8,g,0,g],[-5,46,-16.5,4,4,4.8,g,0,g],[14,34,-16.5,4,4,4.8,g,0,g],[-15,27,-16.5,5,5,4.8,g,0,g],[0,(k?14:17),-16.5,48,4,4,t]);
else if(c==="okc")z.push([-15,20,-16.5,12,12,4.4,b],[2,18,-16.5,12,16,4.4,b],[16,21,-16.5,10,10,4.4,b],[0,86,-16.5,48,8,4.8,b],[-10,56,-16.5,4,22,4.8,t],[10,48,-16.5,4,22,4.8,t]);
else z.push([0,60,-16.5,5,54,4.8,b],[-10,70,-16.5,14,4,4.8,b],[10,58,-16.5,14,4,4.8,b],[-10,46,-16.5,14,4,4.8,b],[0,80,-16.5,9,9,5.2,g,0,g],[0,(k?14:17),-16.5,48,4,4,t]);
if(k)z.push([-23.5,54,-16.8,4,86,3.8,t],[23.5,54,-16.8,4,86,3.8,t],[-20,98,-8,10,7,10,g,0,g],[20,98,-8,10,7,10,g,0,g]);return z}
function kuWings(c,P,k){var a=P.a,b=P.b,t=P.t,g=P.g,s=k?1.18:1,L=c==="sav"?[[30,104,-22,46,7,4,t],[48,92,-22,9,34,3,a],[38,88,-22,9,34,3,b],[28,88,-22,9,30,3,a],[18,90,-22,9,22,3,b],[48,73,-22,5,7,3,t],[38,69,-22,5,7,3,t]]:
c==="buy"?[[24,98,-22,26,5,3,t],[36,106,-22,10,30,2,g,0,g],[48,112,-22,8,38,2,b],[26,84,-22,10,22,2,b],[38,82,-22,7,16,2,g,0,g],[56,98,-22,5,16,2,t]]:
c==="okc"?[[30,106,-22,48,6,3,b],[50,97,-22,10,20,2,a],[41,90,-22,9,32,2,P.p],[32,86,-22,9,36,2,a],[23,86,-22,9,30,2,P.p],[15,90,-22,8,20,2,a],[41,73,-22,9,5,2.4,t],[32,67,-22,9,5,2.4,t]]:
[[26,96,-22,34,4,3,t],[36,106,-22,22,18,2,a],[50,110,-22,14,14,2,b],[30,82,-22,22,16,2,b],[44,86,-22,14,12,2,a],[36,106,-23.4,8,4,2,g,0,g],[30,82,-23.4,8,4,2,g,0,g]];
L=L.map(function(q){q=q.slice();q[0]=q[0]*s;q[1]=96+(q[1]-96)*s;q[3]*=s;q[4]*=s;return q});if(k)L.push([62,120,-22,6,14,3,t],[62,130,-22,4,8,3,g,0,g]);return zMir(L)}

/* Sınıf, kimlik, ad, seviye sırası, renkler, set gücü, parçalar: [ad, tarif, değerler]. Sıra: kask, zırh, silah, kalkan, pelerin, kanat */
var KUS=[
["sav","mhf","Muhafız seti",0,{a:"#5b6b86",b:"#8fa3c4",t:"#e0b84a",g:"#4fb4ff",d:"#2a3040",p:"#c23a3a",w:"#dfe8f4",v:"#a83232"},{str:4,end:4},[["Muhafız miğferi",{silver:4,iron:3,jade:2},{end:5,str:2}],["Muhafız zırhı",{iron:5,silver:4,goldore:2},{end:6,str:2}],["Muhafız kılıcı",{silver:4,walnut:3,crystal:2},{str:7,end:1}],["Muhafız kalkanı",{iron:4,oak:3,goldore:2},{end:6,str:1}],["Muhafız pelerini",{deer:4,rose:3,bear:2},{str:4,end:3}],["Çelik kanatlar",{silver:5,ostr:3,obsid:2},{str:4,agi:3}]]],
["buy","run","Rün bilgesi seti",0,{a:"#3a3f9a",b:"#6a5ad0",t:"#d9c27a",g:"#5fe0ff",d:"#3a2a4a",s:"#f2ead2",v:"#3a3f9a"},{int:6,end:2},[["Rün şapkası",{lavan:4,quartz:3,amet:2},{int:6,end:1}],["Rün cübbesi",{lavan:5,deer:3,spirit:2},{int:4,end:4}],["Rün asası",{quartz:4,maple:3,crystal:2},{int:8}],["Rün kitabı",{sage:4,olive:3,amet:2},{int:4,end:3}],["Rün pelerini",{lavan:4,fox:3,orchid:2},{int:5,agi:2}],["Rün kanatları",{quartz:5,ostr:3,crystal:2},{int:4,agi:3}]]],
["okc","gzc","Orman gözcüsü seti",0,{a:"#3f6a3a",b:"#8a5a34",t:"#d9b25a",g:"#b8ff5a",d:"#4a3020",p:"#c9793a",s:"#efe6d0",v:"#3f6a3a"},{agi:6,str:2},[["Gözcü başlığı",{fox:4,ostr:3,leop:2},{agi:6,end:1}],["Gözcü yeleği",{deer:5,snake:3,croc:2},{agi:4,end:4}],["Gözcü yayı",{maple:4,snake:3,cedar:2},{agi:7,str:1}],["Gözcü kolluğu",{thick:4,walnut:3,jade:2},{end:5,agi:2}],["Gözcü pelerini",{fox:4,sage:3,bear:2},{agi:5,end:2}],["Şahin kanatları",{ostr:5,amber:3,leop:2},{agi:6,str:1}]]],
["sif","rah","Şafak rahibi seti",0,{a:"#f0e8d8",b:"#8fc08a",t:"#e6b84a",g:"#ffe27a",d:"#8a6a44",v:"#f0e8d8"},{end:5,int:3},[["Şafak halesi",{rose:4,amber:3,lotus:2},{int:4,end:3}],["Şafak cübbesi",{flower:5,deer:3,lotus:2},{end:6,int:2}],["Şafak asası",{olive:4,amber:3,spirit:2},{int:5,end:3}],["Şafak kalkanı",{palm:4,amber:3,goldore:2},{end:6,int:1}],["Şafak pelerini",{rose:4,sage:3,desert:2},{end:4,int:3}],["Şafak kanatları",{ostr:5,flower:3,spirit:2},{int:4,agi:3}]]],
["sav","asl","Kızıl Aslan seti",1,{a:"#8a1f24",b:"#c8452f",t:"#f0bf4a",g:"#ff8a2a",d:"#2a1216",p:"#e0762a",w:"linear-gradient(#fff2d8,#ffb45a 60%,#e0522a)",v:"linear-gradient(#a32228,#6a1418)"},{str:7,end:4},[["Aslan miğferi",{ruby:2,meteor:1,goldore:4},{str:6,end:5}],["Aslan zırhı",{meteor:2,ruby:1,bear:4},{end:9,str:3}],["Aslan kılıcı",{ruby:2,emberw:1,obsid:4},{str:11,end:1}],["Aslan kalkanı",{meteor:2,emberw:1,cedar:4},{end:9,str:2}],["Aslan pelerini",{flame:2,ruby:1,scale:4},{str:6,agi:4}],["Aslan kanatları",{griff:2,flame:1,goldore:4},{str:6,agi:5}]]],
["buy","aytu","Ay tutulması seti",1,{a:"#1e1a3a",b:"#4a3a8a",t:"#c9d2f0",g:"#b07aff",d:"#14102a",s:"#d9d0f0",v:"linear-gradient(#14102a,#4a2a8a 70%,#b07aff)"},{int:9,end:2},[["Tutulma şapkası",{saph:2,moonw:1,amet:4},{int:10,end:1}],["Tutulma cübbesi",{swolf:2,saph:1,orchid:4},{end:7,int:5}],["Tutulma asası",{moonw:2,saph:1,crystal:4},{int:12}],["Tutulma kitabı",{moonw:2,swolf:1,obsid:4},{int:6,end:5}],["Tutulma pelerini",{swolf:2,snowd:1,amet:4},{int:7,agi:3}],["Tutulma kanatları",{saph:2,snowd:1,crystal:4},{int:7,agi:4}]]],
["okc","gok","Gök avcısı seti",1,{a:"#1f5a6a",b:"#3a8a9a",t:"#e8ecf2",g:"#5affd8",d:"#1a2a34",p:"#f4f8ff",s:"#eafcff",v:"linear-gradient(#1f5a6a,#123440)"},{agi:9,str:2},[["Gök avcısı başlığı",{griff:2,snowd:1,leop:4},{agi:8,str:3}],["Gök avcısı zırhı",{hydra:2,griff:1,croc:4},{end:7,agi:5}],["Gök avcısı yayı",{frostw:2,griff:1,ebony:4},{agi:10,str:2}],["Gök avcısı kolluğu",{hydra:2,frostw:1,jade:4},{end:7,agi:4}],["Gök avcısı pelerini",{griff:2,swolf:1,scale:4},{agi:8,str:2}],["Gök avcısı kanatları",{griff:3,snowd:1,leop:4},{agi:9,str:2}]]],
["sif","hay","Hayat ağacı seti",1,{a:"#2f6a4a",b:"#7fd06a",t:"#d9b25a",g:"#8affc0",d:"#5a3a24",v:"linear-gradient(#2f6a4a,#1a4030)"},{end:7,int:4},[["Hayat ağacı tacı",{mandra:2,frostw:1,lotus:4},{int:6,end:5}],["Hayat ağacı cübbesi",{hydra:2,mandra:1,spirit:4},{end:9,int:3}],["Hayat ağacı asası",{mandra:2,snowd:1,cherry:4},{int:8,end:4}],["Hayat ağacı kalkanı",{frostw:2,hydra:1,jade:4},{end:9,int:2}],["Hayat ağacı pelerini",{snowd:2,mandra:1,orchid:4},{end:6,int:4}],["Hayat ağacı kanatları",{flame:2,snowd:1,lotus:4},{int:6,agi:5}]]]],
KUF=[["helm",kuHelm],["armor",kuArmor],["weapon",kuWeapon],["shield",kuShield],["cape",kuCape],["wings",kuWings]],KULV=[12,20];

/* Her sınıfa başlangıç silahı ve dükkânda satılan ara silahlar: kimlik, sınıf, ad, fiyat, nadirlik, değerler, kalıp, renkler */
[["v1","buy","Çırak asası",30,0,{int:1},0,{g:"#7fb8ff",t:"#b08a5a",d:"#8a5f38"}],["v2","okc","Çırak yayı",30,0,{agi:1},0,{a:"#a8703f",b:"#8a5a34",d:"#5a3a1e",t:"#c9a77a",g:"#c9a77a",s:"#efe6d0"}],["v3","sif","Filiz asa",30,0,{end:1},0,{g:"#8fd06a",b:"#5fa84a",t:"#a07a4a",d:"#7a5230"}],
["v4","okc","Avcı yayı",150,1,{agi:4},0,{a:"#7a3a24",b:"#a8522e",d:"#2e2622",t:"#9aa5b1",g:"#d8dee6",s:"#ffffff"}],["v5","sif","Şifacı değneği",150,1,{int:2,end:2},0,{g:"#ff9ad5",b:"#6fcf63",t:"#e8dfc8",d:"#8a6a44"}],
["v6","okc","Rüzgâr yayı",410,2,{agi:6,str:1},0,{a:"#3a9a8a",b:"#6fd8c0",d:"#1f4a4a",t:"#e8ecf2",g:"#9fffe8",s:"#eafff8"}],["v7","sif","Ay ışığı asası",410,2,{int:4,end:3},0,{g:"#cfe0ff",b:"#8a90c0",t:"#d9e2ee",d:"#4a4a7a"}],
["v8","okc","Ejder kemiği yayı",590,3,{agi:8,str:2},1,{a:"#e8dfc8",b:"#cfc5ab",d:"#5a1c1c",t:"#b5302a",g:"#ff6a3a",s:"#ffd8b0"}],["v9","sif","Güneş asası",590,3,{int:6,end:4},1,{g:"#ffd54a",b:"#ffb03d",t:"#f4e6c0",d:"#8a4a2a"}]
].forEach(function(q){IT.push({id:q[0],s:"weapon",n:q[2],c:q[3],r:q[4],b:q[5],cl:[q[1]],m:kuWeapon(q[1],q[7],q[6])})});
var KUST={sav:"w1",buy:"v1",okc:"v2",sif:"v3"};
KUS.forEach(function(q,n){var S={id:q[1],n:q[2],c:q[4].g,b:q[5],nr:1,cl:q[0],it:q[6].map(function(p,j){return{id:"v"+(10+n*6+j),s:KUF[j][0],n:p[0],r:2+q[3],c:0,wk:1,nr:1,lv:KULV[q[3]],cl:[q[0]],hair:j===0&&q[0]==="sif"?1:undefined,cr:p[1],b:p[2],m:KUF[j][1](q[0],q[4],q[3])}})};
ZNS.push(S);S.it.forEach(function(i){IT.push(i)});SETS.push({id:S.id,n:S.n,c:S.c,b:S.b,it:S.it.map(function(i){return i.id})})});

/* Eski eşyaların sınıfı ve seviyesi. Seviye nadirlikten gelir, aynı nadirlikte güçlü olan biraz daha yüksek seviye ister */
for(var clk in CLI)CLI[clk].split(" ").forEach(function(id){B(id).cl=clk.split(" ")});
var ILV=[1,4,10,18,28],ILS=[0,3,5,9,13];
IT.forEach(function(i){if(i.s==="pet"||i.lv)return;var n=0;for(var k in i.b)n+=i.b[k];i.lv=i.r?ILV[i.r]+clamp(n-ILS[i.r],0,4):1});

/* ---- Kural ---- */
function itCl(i){return !i.cl||(data.cls?i.cl.indexOf(data.cls)>=0:!i.r)}
function itLv(i){return !i.lv||lvlInfo(data.xp).l>=i.lv}
/* Takılamıyorsa nedeni, takılabiliyorsa boş */
function itNo(i){if(!i||i.s==="pet")return"";if(!itCl(i))return data.cls?"🔒 "+i.n+" senin sınıfına uygun değil. Takabilen: "+itWho(i):"🔒 "+i.n+" için önce sınıfını seçmelisin";return itLv(i)?"":"🔒 "+i.n+" için "+i.lv+". seviye olmalısın"}
/* Takımın yalnızca takılabilen parçaları */
function itEq(e){var o={};for(var k in e)if(e[k]&&!itNo(B(e[k])))o[k]=e[k];return o}
function itWho(i){return i.cl?i.cl.map(function(k){return CLS[k].n}).join(", "):"Her sınıf"}
/* Yakında takılabilecek eşya: sınıfı uygun, seviyesi en çok 4 üstte */
function itSoon(i){return i.s==="pet"||itCl(i)&&(!i.lv||i.lv<=lvlInfo(data.xp).l+4)}
/* Ganimet havuzunu çoğu zaman oyuncunun sınıfına daraltır. Kalanlar pazarda satılabilir */
function itBias(L){var F=L.filter(itCl);return F.length&&Math.random()<.7?F:L}
function itReq(i){var d=el("div","ireq");if(i.s==="pet"||!i.lv)return d;d.appendChild(el("span",itCl(i)?"y":"n",(i.cl?i.cl.map(function(k){return CLS[k].e}).join("")+" ":"👥 ")+itWho(i)));d.appendChild(el("span",itLv(i)?"y":"n","Sv "+i.lv));if(i.nr)d.appendChild(el("span","r","💠 Nadir malzeme"));return d}
/* Kurala uymayanları çıkarır, boşalan yuvaya çantadaki en iyi uygun eşyayı takar. Çıkanları döndürür, hiçbir eşya silinmez */
function itFix(){var out=[];for(var s in SL){var i=data.eq[s]&&B(data.eq[s]);if(!i||!itNo(i))continue;out.push(i);data.eq[s]="";var P=data.owned.map(B).filter(function(x){return x&&x.s===s&&!itNo(x)}).sort(function(a,b){return petSum(b)-petSum(a)});if(P[0])data.eq[s]=P[0].id}return out}
/* Sınıfının hiç silahı yoksa başlangıç silahını verir */
function itStart(){var id=KUST[data.cls];if(!id||data.owned.some(function(x){var i=B(x);return i&&i.s==="weapon"&&!itNo(i)}))return null;if(data.owned.indexOf(id)<0)data.owned.push(id);if(!data.eq.weapon||itNo(B(data.eq.weapon)))data.eq.weapon=id;return B(id)}
function clsCost(){return data.cfr?0:CLSG}

/* ---- Oyunun kendi işlevlerine eklenenler ---- */
betterThan=(function(f){return function(i,b){return !itNo(i)&&f(i,b)}})(betterThan);
setTri=(function(f){return function(S){return f({it:S.it.filter(function(x){return !itNo(B(x))})})}})(setTri);
bagTile=(function(f){return function(i,s,u){var b=f(i,s,u),no=itNo(i);if(no){b.classList.add("lck");b.appendChild(el("i","bgn lk",itCl(i)?"Sv "+i.lv:"🔒"))}return b}})(bagTile);
bagTip=(function(f){return function(i){var d=f(i);if(i.s!=="pet")d.querySelector(".inm").after(itReq(i));return d}})(bagTip);
tipHtml=(function(f){return function(i){var d=f(i);if(i.s!=="pet")d.querySelector(".inm").after(itReq(i));return d}})(tipHtml);
onTip=(function(f){return function(s,m){var d=f(s,m),i=!onQt(s.id)&&B(s.id);if(i)d.querySelector(".inm").after(itReq(i));return d}})(onTip);
itemCard=(function(f){return function(i,m){var c=f(i,m),e=c.querySelector(".ef");if(e&&i.s!=="pet")e.after(itReq(i));return c}})(itemCard);
shopCard=(function(f){return function(i){var c=f(i),e=c.querySelector(".ef");if(e&&i.s!=="pet")e.after(itReq(i));return c}})(shopCard);
dgPool=(function(f){return function(r){return itBias(f(r))}})(dgPool);
lvlNews=(function(f){return function(l){var L=f(l),n=data.owned.map(B).filter(function(i){return i&&i.s!=="pet"&&i.lv===l&&itCl(i)}).length;if(n)L.push(["🎒",n+" eşyanı artık takabilirsin"]);return L}})(lvlNews);
clsPick=(function(f){return function(k){var o=data.cls;f(k);if(data.cls===o)return;bagUn=null;var W=itStart(),O=itFix();save();buildHero(data.eq);if(W)pushRw("🎁 "+CLS[k].n+" silahın",[{it:W.id,t:W.n,r:1}]);if(O.length)toast("🎒 "+O.length+" eşya yeni sınıfına uymadığı için çantana kondu")}})(clsPick);

/* Eski kayıt bir kez kurala geçirilir. Çantadaki her şey kalır, sınıfını yeni kurala göre seçebilsin diye bir değişiklik bedavadır */
(function(){if(data.krl)return;data.krl=1;if(!data.owned.length){save();return}if(data.cls)data.cfr=1;var W=itStart(),O=itFix();save();if(!O.length&&!W&&!data.cfr)return;
popQ.push(function(){var o=sheet("⚔️","Yeni kuşanma kuralları","Her silah artık bir sınıfın. Güçlü eşyalar da seviye ister. Eşyaların çantanda duruyor, hiçbiri silinmedi."),b=o.bx;
if(O.length){b.appendChild(el("div","sec2","Çantana kondu"));var g=el("div","tpus");O.forEach(function(i){var c=el("div","tpu");c.style.setProperty("--rc",RAR[i.r][1]);c.appendChild(preview(i));c.appendChild(el("small",null,i.n));c.appendChild(el("small",null,itCl(i)?"Sv "+i.lv:itWho(i)));g.appendChild(c)});b.appendChild(g)}
if(W)b.appendChild(el("p","muted","🎁 Başlangıç silahın: "+W.n));
if(data.cfr)b.appendChild(el("p","muted","🎖️ Sınıfını bir kez bedava değiştirebilirsin."));
var x=el("button","btn p wide","Tamam");x.type="button";x.onclick=o.cl;b.appendChild(x);if(data.cfr){var y=el("button","btn wide","🎖️ Sınıflara bak");y.type="button";y.onclick=function(){o.cl();openPanel("cls")};b.appendChild(y)}})})();

ekAch("nrs_1","Koleksiyon","💠","Nadir zanaatkâr","Yalnızca nadir malzemeyle üretilen bir seti tamamla",function(){return ZNS.filter(function(S){return S.nr&&S.it.every(function(i){return data.owned.indexOf(i.id)>=0})}).length},1,1500);
LES.i.s.push({v:5,on:"tab:i",at:vq(".bgl"),h:"🔒 Sınıf ve seviye",p:["Silahlar sınıfa bağlıdır: savaşçı kılıç, büyücü asa, okçu yay kullanır. Güçlü eşyalar seviye de ister.","Kilitli eşyaya basılı tut, kimin kaçıncı seviyede takabildiğini gör."]});
LES.cr.s.push({v:5,on:"tab:cr",at:vq('[data-v="cf:rare"]'),h:"💠 Nadir setler",p:["Her sınıfın iki özel seti var: biri 12., biri 20. seviye için. Tariflerinde sıradan malzeme yoktur."]});
