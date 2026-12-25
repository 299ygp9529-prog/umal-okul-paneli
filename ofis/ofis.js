/* 25 Aralık 2026 (Ahmet: "Kodla ve hazır işleri de yayınla"): Atlas Ofisi, öğrenci sürümü. Ahmet'in Atlas Ofisi 3B sayfasının hafifletilmiş hâli; iç not yok,
   her bölümün yayındaki bir yeniliği. ?mod=tahta: tahta (sağ üstte sayfanın kendi Kapat düğmesi; tahta uygulaması da ders/teneffüs sonunda kapatır). ?sade=1 ya da yavaş cihaz/yazılımla çizim: gölgesiz, hareketsiz, yalnız değişince çizer.
   Yük: 24 kare/sn sınırı, sabit parçalar birleştirilmiş (~260 çizim çağrısı). Supabase'e istek yok. three.js r160 bu klasörde (MIT). */
import * as T from './three.module.min.js?v=160';
function kur(T,tuval,DIK){
function RBG(w,h,d,sg,r){sg=sg*2+1;r=Math.min(w/2,h/2,d/2,r);const b=new T.BoxGeometry(1,1,1,sg,sg,sg).toNonIndexed();b.deleteAttribute('uv');
 const P=b.attributes.position.array,N=b.attributes.normal.array,hs=.5/sg,bx=[w/2-r,h/2-r,d/2-r],n=new T.Vector3();
 for(let i=0;i<P.length;i+=3){n.set(P[i]-Math.sign(P[i])*hs,P[i+1]-Math.sign(P[i+1])*hs,P[i+2]-Math.sign(P[i+2])*hs).normalize();
  P[i]=bx[0]*Math.sign(P[i])+n.x*r;P[i+1]=bx[1]*Math.sign(P[i+1])+n.y*r;P[i+2]=bx[2]*Math.sign(P[i+2])+n.z*r;N[i]=n.x;N[i+1]=n.y;N[i+2]=n.z}return b}
function MG(l){let c=0;l.forEach(g=>c+=g.attributes.position.count);const P=new Float32Array(c*3),N=new Float32Array(c*3);let o=0;
 l.forEach(g=>{P.set(g.attributes.position.array,o);N.set(g.attributes.normal.array,o);o+=g.attributes.position.count*3});
 const r=new T.BufferGeometry();r.setAttribute('position',new T.BufferAttribute(P,3));r.setAttribute('normal',new T.BufferAttribute(N,3));return r}
const S=new T.Scene();S.background=new T.Color('#070d18');
S.add(new T.HemisphereLight('#bcd4ff','#3a2a1c',1.35));
const gun=new T.DirectionalLight('#ffe3bd',2.0);gun.position.set(14,26,16);gun.castShadow=true;gun.shadow.mapSize.set(1024,1024);
Object.assign(gun.shadow.camera,{left:-24,right:24,top:24,bottom:-24,near:1,far:80});gun.shadow.bias=-.0006;S.add(gun);
const MC=new Map(),mat=(c,o)=>{const k=c+JSON.stringify(o||{});if(!MC.has(k))MC.set(k,new T.MeshLambertMaterial({color:c,...o}));return MC.get(k)};
const GC=new Map(),geo=(k,f)=>{if(!GC.has(k))GC.set(k,f());return GC.get(k)};
function mesh(g,m,x,y,z,p=S,golge=true){const o=new T.Mesh(g,m);o.position.set(x,y,z);o.castShadow=golge;o.receiveShadow=true;p.add(o);return o}
const kutu=(w,h,d,c,x,y,z,p,r=.04,o)=>mesh(geo('b'+[w,h,d,r],()=>new RBG(w,h,d,1,Math.min(r,w/2.1,h/2.1,d/2.1))),mat(c,o),x,y,z,p);
const sil=(a,b,h,c,x,y,z,p,o)=>mesh(geo('c'+[a,b,h],()=>new T.CylinderGeometry(a,b,h,12)),mat(c,o),x,y,z,p);
const top=(r,c,x,y,z,p,o)=>mesh(geo('s'+r,()=>new T.SphereGeometry(r,12,9)),mat(c,o),x,y,z,p);
function doku(w,h,f){const c=tuval(w,h);const g=c.getContext('2d');f(g,w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t}
let tohum=7;const rs=()=>(tohum=(tohum*16807)%2147483647)/2147483647;
const SUT=DIK?3:4,SAT=Math.ceil(12/SUT),HW=7,HD=6.4,W=SUT*HW+1,D=SAT*HD+1;
const yer=i=>[(i%SUT-(SUT-1)/2)*HW,(Math.floor(i/SUT)-(SAT-1)/2)*HD];
const parke=doku(512,512,(g,w)=>{for(let y=0;y<16;y++){let x=-rs()*120;while(x<w){const u=90+rs()*130,l=34+rs()*11;g.fillStyle='hsl(28 34% '+l+'%)';g.fillRect(x,y*32,u,32);g.fillStyle='rgba(0,0,0,.28)';g.fillRect(x,y*32,1.5,32);x+=u}g.fillStyle='rgba(0,0,0,.25)';g.fillRect(0,y*32,w,1)}});
parke.wrapS=parke.wrapT=T.RepeatWrapping;parke.repeat.set(W/8,D/8);
mesh(new T.BoxGeometry(W,.5,D),new T.MeshLambertMaterial({map:parke}),0,-.25,0,S,false);
kutu(W+.3,.7,D+.3,'#16243a',0,-.85,0);
const sehir=doku(512,256,(g,w,h)=>{const d=g.createLinearGradient(0,0,0,h);d.addColorStop(0,'#14275a');d.addColorStop(.6,'#8a4f86');d.addColorStop(1,'#f2a25c');g.fillStyle=d;g.fillRect(0,0,w,h);
 for(let x=0;x<w;){const u=18+rs()*34,y=h-30-rs()*110;g.fillStyle='#0c1526';g.fillRect(x,y,u,h-y);g.fillStyle='#ffd98a';for(let i=x+4;i<x+u-4;i+=8)for(let j=y+6;j<h-6;j+=11)if(rs()<.3)g.fillRect(i,j,3,4);x+=u+2}});
const cam=new T.MeshBasicMaterial({map:sehir,toneMapped:false});
function duvar(uz,x,z,aci){const G=new T.Group();G.position.set(x,0,z);G.rotation.y=aci;S.add(G);kutu(uz,4.4,.3,'#27395a',0,2.2,-.15,G,.03);
 const n=Math.floor(uz/6.4);for(let i=0;i<n;i++){const cx=(i-(n-1)/2)*(uz/n);mesh(geo('pc',()=>new T.PlaneGeometry(4.2,2.3)),cam,cx,2.25,.02,G,false);
  [[0,1.18,4.36,.09],[0,-1.18,4.36,.09],[-2.14,0,.09,2.36],[2.14,0,.09,2.36],[0,0,.06,2.3]].forEach(([a,b,w,h])=>kutu(w,h,.1,'#c9d4e4',cx+a,2.25+b,.05,G,.02))}return G}
const arka=duvar(W,0,-D/2,0);duvar(D,-W/2,0,Math.PI/2);
const levha=doku(1024,192,(g,w,h)=>{g.fillStyle='#0a1426';g.fillRect(0,0,w,h);g.fillStyle='#e8c35a';g.font='700 128px Georgia,serif';g.textAlign='center';g.textBaseline='middle';g.fillText('Atlas',w/2,h/2+6)});
kutu(6.3,1.3,.16,'#0a1426',0,4.55,.08,arka);mesh(new T.PlaneGeometry(6,1.12),new T.MeshBasicMaterial({map:levha,toneMapped:false}),0,4.55,.17,arka,false);
const ekran=(c,tur)=>doku(256,150,(g,w,h)=>{g.fillStyle='#0b1526';g.fillRect(0,0,w,h);g.fillStyle=c;g.fillRect(0,0,w,14);
 if(tur===0)for(let y=26;y<h-6;y+=12){let x=10+Math.floor(rs()*3)*14;for(let k=0;k<3&&x<w-30;k++){const u=14+rs()*56;g.fillStyle=['#7ee0ff','#ff9fd0','#c8f27a','#e8eef8'][Math.floor(rs()*4)];g.fillRect(x,y,u,5);x+=u+7}}
 else if(tur===1){for(let i=0;i<8;i++){const u=20+rs()*90;g.fillStyle=c;g.fillRect(18+i*28,h-12-u,18,u)}}
 else{for(let i=0;i<6;i++){g.fillStyle=i%2?'#1d2f4d':c;g.fillRect(10+(i%3)*80,26+Math.floor(i/3)*60,70,50)}}});
const TEN=['#f0c8a4','#e0b08a','#c68e66','#9c6a48','#f5d5ba','#b07a55'],SAC=['#1f1611','#4a2f1d','#121212','#6e5130','#2e2018','#8c8680','#a3713f'];
const GOM=['#e9edf2','#cfd9e6','#f2e6d6','#9fb4c9','#d9d2e6','#bfcfbf'],CEK=['#2b3a52','#3b3f47','#5a4a3c','#24324a','#4b5563'],KAZ=['#4f6d8a','#7a4b4b','#4e6b52','#8a7a5a','#5c5470','#2f4858'],PAN=['#1f2633','#2c3e5a','#454b55','#7d6c55','#33475e'],AYK=['#161616','#3a2819','#4b3424'];
const V=(x,y,z)=>new T.Vector3(x,y,z),YU=V(0,1,0);
function uzuv(p1,p2,r,c,p){const d=new T.Vector3().subVectors(p2,p1),L=d.length();const m=mesh(geo('k'+r.toFixed(3)+'_'+L.toFixed(2),()=>new T.CapsuleGeometry(r,Math.max(.001,L),3,10)),mat(c),(p1.x+p2.x)/2,(p1.y+p2.y)/2,(p1.z+p2.z)/2,p);m.quaternion.setFromUnitVectors(YU,d.normalize());return m}
const GV=()=>geo('gv',()=>{const g=new T.LatheGeometry([[0,0],[.16,0],[.18,.06],[.165,.22],[.19,.4],[.22,.52],[.215,.6],[.15,.66],[.06,.68]].map(q=>new T.Vector2(q[0],q[1])),14);g.scale(1,1,.62);return g});
const GV2=()=>geo('gv2',()=>{const g=GV().clone();g.scale(1.07,1.01,1.1);return g});
const kisiler=[];
function kafa(bas,i,ten,sac,renk){const h=mesh(geo('kf',()=>new T.SphereGeometry(.14,16,12)),mat(ten),0,0,0,bas);h.scale.set(.9,1.12,1);
 top(.024,ten,0,-.015,-.135,bas);[-1,1].forEach(s=>{const k=top(.04,ten,s*.128,-.005,.005,bas);k.scale.set(.4,1,.7);top(.016,'#1a1410',s*.047,.03,-.121,bas);kutu(.05,.012,.014,sac,s*.05,.066,-.118,bas,.005)});
 const st=i%5,kap=mesh(geo('sc'+(st==3?1:0),()=>new T.SphereGeometry(.152,16,10,0,Math.PI*2,0,Math.PI*(st==3?.42:.56))),mat(sac),0,.015,.012,bas);kap.scale.set(.93,1.12,1.04);kap.rotation.x=.32;
 if(st==1){kutu(.25,.3,.07,sac,0,-.13,.1,bas,.03)}
 if(st==2){top(.06,sac,0,.09,.13,bas)}
 if(st==4){[[-.07,.1,-.06],[0,.13,-.05],[.07,.1,-.06],[-.11,.04,.02],[.11,.04,.02],[0,.12,.06]].forEach(q=>top(.045,sac,q[0],q[1],q[2],bas))}
 if(i%6==2){const t=mesh(geo('kl',()=>new T.TorusGeometry(.162,.014,6,18,Math.PI)),mat('#15181d'),0,.02,0,bas);[-1,1].forEach(s=>kutu(.04,.08,.07,'#15181d',s*.155,-.01,0,bas,.015))}}
function kisi(x,z,renk,i,aci,oturan=true){const G=new T.Group();G.position.set(x,0,z);G.rotation.y=aci;S.add(G);
 const ten=TEN[(i*3)%TEN.length],sac=SAC[(i*5+1)%SAC.length],ceket=i%3==0,gom=GOM[i%GOM.length],ust=ceket?CEK[i%CEK.length]:(i%2?KAZ[i%KAZ.length]:gom),pan=PAN[(i*7)%PAN.length],ayk=AYK[i%AYK.length];
 function giysi(y0,zz,egil,p){const g=mesh(ceket?GV2():GV(),mat(ust),0,y0,zz,p);g.rotation.x=egil;
  const yk=mesh(geo('yk',()=>new T.TorusGeometry(.062,.017,6,14)),mat(ceket?gom:ust),0,y0+.655,zz-.005+egil*.6,p);yk.rotation.x=Math.PI/2;
  if(ceket){const v=kutu(.1,.21,.012,gom,0,y0+.5,zz-.138+egil*.5,p,.004);v.rotation.x=egil;if(i%2==0){const k=kutu(.034,.19,.014,['#7a2e2e','#2e4a7a','#3d3d3d'][i%3],0,y0+.49,zz-.146+egil*.5,p,.005);k.rotation.x=egil}}
  const r=kutu(.045,.06,.012,renk,.085,y0+.43,zz-.118+egil*.45,p,.005);r.rotation.x=egil}
 const kol=[],bac=[];let bas;
 if(oturan){const zo=-.15;
  kutu(.6,.11,.58,'#20293a',0,.6,zo+.06,G,.05);kutu(.56,.72,.1,'#20293a',0,1.06,zo+.4,G,.05);sil(.035,.035,.46,'#8b97aa',0,.32,zo+.08,G);
  for(let k=0;k<5;k++){const a=k*1.2566,l=kutu(.34,.035,.05,'#2a3040',Math.sin(a)*.16,.06,zo+.08+Math.cos(a)*.16,G,.015);l.rotation.y=a+Math.PI/2;top(.03,'#15181d',Math.sin(a)*.32,.03,zo+.08+Math.cos(a)*.32,G)}
  [-1,1].forEach(s=>{const H=V(s*.1,.74,zo+.1),D_=V(s*.11,.72,zo-.42),A_=V(s*.11,.14,zo-.47);uzuv(H,D_,.078,pan,G);uzuv(D_,A_,.062,pan,G);kutu(.11,.08,.27,ayk,s*.11,.055,zo-.54,G,.035)});
  giysi(.7,zo+.1,-.07,G);sil(.052,.058,.1,ten,0,1.41,zo+.06,G);
  bas=new T.Group();bas.position.set(0,1.6,zo+.04);G.add(bas);bas.userData.canli=1;kafa(bas,i,ten,sac,renk);
  [-1,1].forEach(s=>{const Sh=V(s*.215,1.29,zo+.07),E=V(s*.25,1.04,zo-.13),H=V(s*.14,1.08,zo-.47);uzuv(Sh,E,.056,ust,G);uzuv(E,H,.046,ust,G);const e=top(.045,ten,s*.13,1.074,zo-.53,G);e.scale.set(.85,.55,1.3);kol.push({A:null,on:null})})}
 else{G.userData.canli=1;
  [-1,1].forEach(s=>{const B=new T.Group();B.position.set(s*.1,1.0,0);G.add(B);uzuv(V(0,0,0),V(0,-.47,0),.078,pan,B);uzuv(V(0,-.47,0),V(0,-.9,.03),.062,pan,B);kutu(.11,.08,.27,ayk,0,-.95,-.05,B,.035);bac.push(B)});
  giysi(.96,0,0,G);sil(.052,.058,.1,ten,0,1.67,-.005,G);
  bas=new T.Group();bas.position.set(0,1.86,-.01);G.add(bas);kafa(bas,i,ten,sac,renk);
  [-1,1].forEach(s=>{const A=new T.Group();A.position.set(s*.225,1.55,0);G.add(A);uzuv(V(0,0,0),V(s*.01,-.31,0),.056,ust,A);uzuv(V(s*.01,-.31,0),V(s*.01,-.58,-.07),.046,ust,A);const e=top(.045,ten,s*.01,-.64,-.08,A);e.scale.set(.6,1.3,.9);kol.push({A,on:A})})}
 const o={G,bas,kol,bac,i,oturan};kisiler.push(o);return o}
function masa(x,z,renk,i){kutu(2,.09,1.05,'#e9dfcf',x,.98,z,S,.035);
 [[-.9,-.44],[.9,-.44],[-.9,.44],[.9,.44]].forEach(([a,b])=>sil(.04,.04,.95,'#8b97aa',x+a,.48,z+b,S));
 kutu(.34,.03,.24,'#2a3346',x,1.04,z-.28);kutu(.07,.3,.05,'#2a3346',x,1.18,z-.32);kutu(1.02,.62,.06,'#141b29',x,1.56,z-.3);
 mesh(geo('ek',()=>new T.PlaneGeometry(.95,.55)),new T.MeshBasicMaterial({map:ekran(renk,i%3),toneMapped:false}),x,1.56,z-.265,S,false);
 kutu(.66,.035,.22,'#384258',x-.05,1.04,z+.2);kutu(.11,.04,.16,'#384258',x+.45,1.045,z+.21);sil(.075,.065,.16,renk,x-.74,1.1,z+.18);
 if(i%2){[0,1,2].forEach(k=>kutu(.34,.045,.26,['#e05d5d','#4a90d9','#f2c14e'][k],x+.68,1.05+k*.047,z-.18,S,.012))}
 else{sil(.04,.11,.04,'#2a3346',x+.7,1.05,z-.2);sil(.016,.016,.42,'#2a3346',x+.7,1.27,z-.2);sil(.08,.15,.14,'#f2c14e',x+.7,1.5,z-.2,S,{emissive:'#ffcf6a',emissiveIntensity:.8})}}
function bitki(x,z,b=1){sil(.3*b,.22*b,.55*b,'#c97a4a',x,.28*b,z);for(let k=0;k<11;k++){const a=k*2.4,r=(.1+rs()*.3)*b;const y=top(.24,['#2f8f55','#3fa866','#267a47'][k%3],x+Math.cos(a)*r,(.75+rs()*.6)*b,z+Math.sin(a)*r);y.scale.setScalar(b*(.65+rs()*.5))}}
const RN=['#9b7bff','#3d9bff','#ff8a4c','#2ed3c6','#4fd17a','#ff5fb0','#ffc53d','#7d8cff','#d9a066','#38c0f0','#ff6b6b'];
RN.forEach((renk,i)=>{const[x,z]=yer(i);
 kutu(HW-.7,.05,HD-.8,'#'+new T.Color(renk).lerp(new T.Color('#14233b'),.52).getHexString(),x,.02,z,S,.02);
 kutu(HW-.7,.06,.09,renk,x,.035,z+(HD-.8)/2,S,.02,{emissive:renk,emissiveIntensity:.55});
 [-1.35,1.35].forEach((a,j)=>{masa(x+a,z-.55,renk,i+j);kisi(x+a,z+.45,renk,i*2+j,0)});
 kutu(3.4,.95,.14,'#31476c',x,.48,z-HD/2+.55);[-1.1,0,1.1].forEach((a,j)=>kutu(.62,.45,.03,['#fdf3c4','#d3ecff',renk][(i+j)%3],x+a,.55,z-HD/2+.635,S,.01));
 bitki(x+(i%2?-1:1)*(HW/2-.75),z+(i%3?1.9:-1.9),.8+(i%3)*.12)});
{const[x,z]=yer(11);kutu(HW-.7,.05,HD-.8,'#22324f',x,.02,z,S,.02);sil(1.45,1.45,.1,'#a9743f',x,.95,z,S);sil(.13,.4,.9,'#2a3346',x,.45,z);
 [0,1,2,3].forEach(k=>{const a=k*Math.PI/2+Math.PI/4;kisi(x+Math.sin(a)*1.9,z+Math.cos(a)*1.9,['#3d9bff','#ff5fb0','#4fd17a','#ffc53d'][k],k*3+2,a)});
 [0,1,2].forEach(k=>kutu(.5,.03,.36,'#e8eef8',x+Math.cos(k*2.1)*.7,1.02,z+Math.sin(k*2.1)*.7))}
[[-1,-1],[1,-1],[-1,1],[1,1]].forEach(([a,c])=>bitki(a*(W/2-.6),c*(D/2-.6),1.25));
const gez=[0,1].map(k=>{const o=kisi(0,0,['#2ed3c6','#ff8a4c'][k],k*5+4,0,false);o.z=yer(SUT*(k+1))[1]-HD/2;o.f=k*9;o.G.traverse(m=>{if(m.isMesh)m.castShadow=false});return o});
function birlestir(kok,yerel){const st=new Map(),at=[];kok.updateMatrixWorld(true);const ters=new T.Matrix4().copy(kok.matrixWorld).invert();
 kok.traverse(o=>{if(!o.isMesh||o.material.map)return;if(!yerel){let p=o;while(p){if(p.userData.canli)return;p=p.parent}}else{let p=o.parent;while(p&&p!==kok){if(p.userData.canli&&p!==kok)return;p=p.parent}}
  const g=(o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone());g.applyMatrix4(yerel?new T.Matrix4().multiplyMatrices(ters,o.matrixWorld):o.matrixWorld);
  const k=o.material.uuid+(o.castShadow?'g':'');if(!st.has(k))st.set(k,{m:o.material,c:o.castShadow,l:[]});st.get(k).l.push(g);at.push(o)});
 at.forEach(o=>o.parent.remove(o));st.forEach(v=>{const m=new T.Mesh(MG(v.l),v.m);m.castShadow=v.c;m.receiveShadow=true;kok.add(m);v.l.forEach(x=>x.dispose())})}
kisiler.forEach(o=>{if(o.oturan)birlestir(o.bas,true)});
birlestir(S,false);
return{S,gun,kisiler,gez,yer,W,D,HW,HD,SUT}}
const Y=[
['Yönetim','Yorumlarına cevap geliyor','Atlas için yazdığın yorumlara okul yönetimi cevap yazabiliyor.','Öğrenci uygulaması'],
['Yazılım','Atlas daha hızlı açılıyor','Giriş ekranının hız puanı 75\'ten 91\'e çıktı.','Telefon ve bilgisayar'],
['Kalite ve Güvenlik','Her ekranda tek Geri düğmesi','Geri\'ye basınca bir üst ekrana dönersin.','Bütün ekranlar'],
['Destek','Atlas\'ı tanı videosu','Atlas\'ı 3 dakikada anlatan video ana sayfada.','Ana sayfa'],
['Akıllı Tahta','Satrançta bilgisayara karşı oyna','Maçtan sonra hamlelerin analiz edilir, doğruluk yüzden çıkar.','Tahta › Eğlence › Satranç'],
['Oyun','Dünya Laboratuvarı açıldı','Konum Avı, Rota Yarışı ve Tarih Haritası seni bekliyor.','Eğlence › Dünya Laboratuvarı'],
['Sanat','Altın Atlas açılışı','Açılışta Atlas yazısı yazılır ve sol üste altın olarak yerleşir.','Bütün bölümler'],
['Okul İşleyişi','Sınav biletin cebinde','Sınav haftası yaklaşınca ana sayfada biletin çıkar.','Ana sayfa › Biletimi göster'],
['Rehberlik','Meslek Yolum','İlgi alanlarına göre meslek yolunu keşfettiğin anket.','Öğrenci uygulaması'],
['Öğretmen Masası','Atlas Sınıf takvimi','Ödevler ve sınavlar günlere dizildi, bitirince Yaptım\'a bas.','Atlas Sınıf'],
['Yayın Evi','Keşif yarışmaları','Şehirler ve Başkentler, Müzeler, Camiler: her bölümde 400 soru.','Bilgi Yarışması › Keşif']];
const RN=['#9b7bff','#3d9bff','#ff8a4c','#2ed3c6','#4fd17a','#ff5fb0','#ffc53d','#7d8cff','#d9a066','#38c0f0','#ff6b6b'];
const P_=new URLSearchParams(location.search),TAHTA=P_.get('mod')==='tahta';
const gl=document.getElementById('gl'),uc=document.getElementById('ust'),g=uc.getContext('2d');
const azs=matchMedia('(prefers-reduced-motion: reduce)').matches;
let SADE=P_.get('sade')==='1'||azs||(navigator.deviceMemory>0&&navigator.deviceMemory<=2)||(navigator.hardwareConcurrency>0&&navigator.hardwareConcurrency<=2);
let R=null,O=null,MOD='',DIK=false,L=null,cw=0,ch=0,tam=40,pr=1,degis=true,golge=0,ust_=0,alt_=0;
try{R=new T.WebGLRenderer({canvas:gl,antialias:!SADE});R.shadowMap.type=T.PCFShadowMap;R.shadowMap.autoUpdate=false;R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=1.15;
 try{const c=R.getContext(),e=c.getExtension('WEBGL_debug_renderer_info');if(e&&/swiftshader|llvmpipe|softpipe|software/i.test(String(c.getParameter(e.UNMASKED_RENDERER_WEBGL)||'')))SADE=true}catch(x){}}catch(e){R=null}
const K=new T.PerspectiveCamera(36,1,.5,300);
const tuval=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
function at(){if(!O)return;O.S.traverse(o=>{if(o.isMesh){o.geometry.dispose();(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>{if(m.map)m.map.dispose();m.dispose()})}});O=null}
function guvenli(){const d=document.getElementById('guv');if(!d)return;const s=getComputedStyle(d);ust_=parseFloat(s.paddingTop)||0;alt_=parseFloat(s.paddingBottom)||0}
function duzen(){const W=innerWidth||1280,H=innerHeight||720,t=!TAHTA&&W<H*.9;guvenli();
 if(t){const w=390,h=w*H/W,su=ust_*w/W,sa=alt_*w/W,ky=h-284-12-sa;return{t:1,w,h,su,ky,bx:[8,382,70+su,ky-12],ox:0,oy:Math.max(0,h/2-(70+su+ky-12)/2),fs:12,a:0,e:1.02}}
 const w=1280,h=w*H/W,su=ust_*w/W;return{t:0,w,h,su,ky:112+su,bx:[16,972,96+su,h-12],ox:150,oy:0,fs:14,a:.38,e:.9}}
function yap(){at();if(R){try{O=kur(T,tuval,DIK);if(SADE)O.gun.castShadow=false;R.shadowMap.enabled=!SADE}catch(e){O=null}}golge=0;boyut();git(-1);simdi.copy(hedef);u_=uzak;a_=aci;e_=egim}
function boyut(){const yeni=duzen(),m=yeni.t?'telefon':'yatay';L=yeni;if(m!==MOD){MOD=m;DIK=!!yeni.t;if(O||R){yap();return}}
 cw=innerWidth||1280;ch=innerHeight||720;pr=SADE?1:Math.min(devicePixelRatio||1,TAHTA?1:1.5);uc.width=Math.round(cw*pr);uc.height=Math.round(ch*pr);
 K.aspect=cw/ch;K.setViewOffset(cw,ch,L.ox/L.w*cw,L.oy/L.h*ch,cw,ch);K.updateProjectionMatrix();if(R){R.setPixelRatio(pr);R.setSize(cw,ch,false)}
 if(!O){degis=true;return}const C=[[-O.W/2,0,-O.D/2],[O.W/2,0,-O.D/2],[-O.W/2,0,O.D/2],[O.W/2,0,O.D/2],[-O.W/2,4.6,-O.D/2],[O.W/2,4.6,-O.D/2],[-O.W/2,4.6,O.D/2]],q=new T.Vector3(),b=L.bx;
 for(let d=15;d<260;d+=1.5){K.position.set(Math.sin(L.a)*Math.cos(L.e)*d,Math.sin(L.e)*d,Math.cos(L.a)*Math.cos(L.e)*d);K.lookAt(0,0,0);K.updateMatrixWorld();
  if(C.every(c=>{q.set(c[0],c[1],c[2]).project(K);const x=(q.x+1)/2*L.w,y=(1-q.y)/2*L.h;return x>b[0]&&x<b[1]&&y>b[2]&&y<b[3]})){tam=d;break}}if(sec<0)uzak=tam;degis=true}
const hedef=new T.Vector3(),simdi=new T.Vector3();let aci=.38,egim=.9,uzak=tam,u_=tam,a_=aci,e_=egim,sec=-1;
function git(i){sec=i;degis=true;if(i<0||!O){hedef.set(0,0,0);uzak=tam;egim=L.e;aci=L.a}else{const[x,z]=O.yer(i),t=L.t;hedef.set(x,.4,z+(t?1.6:1.2));uzak=t?17:13.5;egim=.72;aci=(i%2?-1:1)*.32}
 uc.setAttribute('aria-label','Atlas Ofisi, '+(i<0?'genel görünüm':Y[i][0]+' bölümü: '+Y[i][1]+'. '+Y[i][2]))}
function rr(x,y,w,h,r){g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath()}
function sar(t,x,y,mw,lh){let k=t.split(' '),s='',n=0;k.forEach(w=>{const d=s?s+' '+w:w;if(g.measureText(d).width>mw&&s){g.fillText(s,x,y+n*lh);n++;s=w}else s=d});g.fillText(s,x,y+n*lh);return n+1}
const v=new T.Vector3();
function etiket(){if(!O)return;const dolu=[],b=L.bx,sira=[...Y.keys()].sort((a,c)=>(a!==sec)-(c!==sec));g.font='500 '+L.fs+'px system-ui,sans-serif';g.textAlign='center';g.textBaseline='middle';
 for(const i of sira){const[x,z]=O.yer(i);v.set(x,2.9,z-1).project(K);const ad=Y[i][0].split(' ve ')[0],w=g.measureText(ad).width+L.fs*2.2,h=L.fs+12,px=(v.x+1)/2*L.w-w/2,py=(1-v.y)/2*L.h-h/2;
  if(v.z>1||py<b[2]-6||py+h>b[3]+10||px<b[0]-4||px+w>b[1]+4)continue;if(dolu.some(r=>px<r[0]+r[2]+6&&px+w+6>r[0]&&py<r[1]+r[3]+6&&py+h+6>r[1]))continue;dolu.push([px,py,w,h]);
  const s=i===sec;g.fillStyle=s?'rgba(232,195,90,.96)':'rgba(8,16,30,.86)';rr(px,py,w,h,h/2);g.fill();g.strokeStyle=s?'#e8c35a':'#27415f';g.lineWidth=1;g.stroke();
  g.fillStyle=s?'#0d1726':RN[i];g.beginPath();g.arc(px+L.fs*.95,py+h/2,L.fs*.32,0,7);g.fill();g.fillStyle=s?'#0d1726':'#ffffff';g.fillText(ad,px+w/2+L.fs*.35,py+h/2+1)}}
function geriKutu(){if(TAHTA)return null;return L.t?[12,14+L.su,96,42]:[40,34+L.su,110,46]}
function geriCiz(r){const[x,y,w,h]=r;g.fillStyle='rgba(14,26,44,.82)';rr(x,y,w,h,12);g.fill();g.strokeStyle='#27415f';g.lineWidth=1;g.stroke();g.strokeStyle='#e8eef5';g.lineWidth=2;g.lineCap='round';g.lineJoin='round';
 const cy=y+h/2;g.beginPath();g.moveTo(x+24,cy-9);g.lineTo(x+16,cy);g.lineTo(x+24,cy+9);g.stroke();g.fillStyle='#ffffff';g.font='500 '+(L.t?16:18)+'px system-ui,sans-serif';g.textAlign='left';g.textBaseline='middle';g.fillText('Geri',x+36,cy+1)}
function kapatKutu(){return TAHTA?[1104,34+L.su,140,52]:null}   // 25 Aralık 2026: tahtada sayfanın kendi Kapat düğmesi (sağ üst, kartın hizasında)
function kapatCiz(r){const[x,y,w,h]=r;g.fillStyle='rgba(14,26,44,.9)';rr(x,y,w,h,14);g.fill();g.strokeStyle='#3a5a80';g.lineWidth=1.5;g.stroke();g.strokeStyle='#e8eef5';g.lineWidth=2.4;g.lineCap='round';
 const cx=x+30,cy=y+h/2;g.beginPath();g.moveTo(cx-8,cy-8);g.lineTo(cx+8,cy+8);g.moveTo(cx+8,cy-8);g.lineTo(cx-8,cy+8);g.stroke();g.fillStyle='#ffffff';g.font='500 20px system-ui,sans-serif';g.textAlign='left';g.textBaseline='middle';g.fillText('Kapat',x+50,cy+1)}
function kapat(){try{window.close()}catch(e){}}   // tahta uygulaması Chrome'u tek sekmeyle açar; sekme kapanınca Atlas öne gelir
function ust(){const r=geriKutu();if(r)geriCiz(r);const kr=kapatKutu();if(kr)kapatCiz(kr);g.textAlign='left';g.textBaseline='alphabetic';
 const x0=r?r[0]+r[2]+(L.t?16:24):40,yb=L.t?45+L.su:72+L.su;g.fillStyle='#e8c35a';g.font='700 '+(L.t?28:40)+'px Georgia,serif';g.fillText('Atlas',x0,yb);const w=g.measureText('Atlas').width;g.fillStyle='#ffffff';g.font='400 '+(L.t?20:26)+'px system-ui,sans-serif';g.fillText('Ofisi',x0+w+(L.t?8:12),yb-1)}
function kutu(){const t=L.t,x=t?12:990,y=L.ky,w=t?366:254,h=t?284:Math.max(420,L.h-y-68),p=t?18:24,ts=t?22:26,tl=t?28:34,ds=t?15:18,dl=t?21:27;
 g.fillStyle='rgba(11,22,39,.8)';rr(x,y,w,h,18);g.fill();g.strokeStyle='#27415f';g.lineWidth=1;g.stroke();g.textAlign='left';g.textBaseline='alphabetic';
 const ad=sec<0?'Bölümler':Y[sec][0],bas=sec<0?'Atlas\'ı hazırlayan ekip':Y[sec][1],ac=sec<0?(t?'Bir bölüme dokun, o bölümün son yeniliği açılsın.':'Her bölümün yayına giren son yeniliği sırayla gösterilir.'):Y[sec][2],yer=sec<0?'11 bölüm':Y[sec][3];
 g.fillStyle=sec<0?'#e8c35a':RN[sec];g.beginPath();g.arc(x+p+8,y+(t?32:46),7,0,7);g.fill();g.fillStyle='#9fb3cc';g.font='500 '+(t?16:19)+'px system-ui,sans-serif';g.fillText(ad,x+p+24,y+(t?38:53));
 const cy=y+(t?56:78);g.strokeStyle='#27415f';g.beginPath();g.moveTo(x+p,cy);g.lineTo(x+w-p,cy);g.stroke();
 g.fillStyle='#ffffff';g.font='700 '+ts+'px system-ui,sans-serif';const n=sar(bas,x+p,cy+(t?34:44),w-2*p,tl);g.fillStyle='#c3d3e8';g.font='400 '+ds+'px system-ui,sans-serif';sar(ac,x+p,cy+(t?34:44)+n*tl+(t?6:14),w-2*p,dl);
 const kh=t?40:46,ky=y+h-(t?88:100);g.fillStyle='rgba(7,13,24,.6)';rr(x+p,ky,w-2*p,kh,12);g.fill();g.strokeStyle='rgba(232,195,90,.45)';g.stroke();g.fillStyle='#e8c35a';let fs=t?15:16;do{g.font='500 '+fs+'px system-ui,sans-serif';fs--}while(g.measureText(yer).width>w-2*p-32&&fs>11);g.textBaseline='middle';g.fillText(yer,x+p+16,ky+kh/2);
 const gp=(w-2*p)/10;for(let i=0;i<11;i++){g.fillStyle=i===sec?'#e8c35a':'#27415f';g.beginPath();g.arc(x+p+i*gp,y+h-(t?22:26),i===sec?6:4.5,0,7);g.fill()}}
function ortu(){g.setTransform(uc.width/L.w,0,0,uc.height/L.h,0,0);g.clearRect(0,0,L.w,L.h);
 if(!O){g.fillStyle='#070d18';g.fillRect(0,0,L.w,L.h);g.fillStyle='#c3d3e8';g.font='400 18px system-ui,sans-serif';g.textAlign='center';g.fillText('Üç boyutlu görünüm bu cihazda açılamadı.',L.t?L.w/2:490,L.t?L.ky/2:L.h/2)}else etiket();ust();kutu()}
let once=performance.now(),t=0,son=0,dur=performance.now();
function kare(n){requestAnimationFrame(kare);if(document.hidden||n-son<41)return;const dt=Math.min(.1,(n-once)/1000);once=n;son=n;if(!SADE)t+=dt;
 if(n-dur>(sec<0?4000:7000)){git(sec>=10?-1:sec+1);dur=n}
 const k=SADE?1:1-Math.pow(.02,dt);simdi.lerp(hedef,k);u_+=(uzak-u_)*k;a_+=(aci-a_)*k;e_+=(egim-e_)*k;
 if(SADE&&!degis)return;degis=false;
 K.position.set(simdi.x+Math.sin(a_)*Math.cos(e_)*u_,simdi.y+Math.sin(e_)*u_,simdi.z+Math.cos(a_)*Math.cos(e_)*u_);K.lookAt(simdi);
 if(R&&O){if(!SADE){for(const o of O.kisiler)if(o.oturan){o.bas.rotation.y=Math.sin(t*.5+o.i*2)*.28;o.bas.rotation.x=Math.sin(t*.8+o.i)*.06}
   O.gez.forEach(o=>{const Lg=O.W-3,s=((t*1.5+o.f)%(2*Lg)),ileri=s<Lg;o.G.position.set(-Lg/2+(ileri?s:2*Lg-s),Math.abs(Math.sin(t*6))*.05,o.z);o.G.rotation.y=ileri?-Math.PI/2:Math.PI/2;
    const a=Math.sin(t*6)*.55;o.bac[0].rotation.x=a;o.bac[1].rotation.x=-a;o.kol[0].A.rotation.x=-a*.7;o.kol[1].A.rotation.x=a*.7})}
  if(golge<2&&!SADE){R.shadowMap.needsUpdate=true;golge++}R.render(O.S,K)}ortu()}
function geri(){try{if(history.length>1&&document.referrer&&new URL(document.referrer).origin===location.origin){history.back();return}}catch(e){}location.href='ogrenci/'}
const ray=new T.Raycaster(),duz=new T.Plane(new T.Vector3(0,1,0),-.8),nk=new T.Vector3();
gl.addEventListener('click',e=>{const lx=e.clientX/cw*L.w,ly=e.clientY/ch*L.h,r=geriKutu();if(r&&lx>=r[0]-6&&lx<=r[0]+r[2]+6&&ly>=r[1]-6&&ly<=r[1]+r[3]+6){geri();return}
 const kr=kapatKutu();if(kr&&lx>=kr[0]-10&&lx<=kr[0]+kr[2]+10&&ly>=kr[1]-10&&ly<=kr[1]+kr[3]+10){kapat();return}
 if(!O)return;ray.setFromCamera(new T.Vector2(e.clientX/cw*2-1,1-e.clientY/ch*2),K);if(!ray.ray.intersectPlane(duz,nk))return;
 let s=-1;Y.forEach((b,i)=>{const[x,z]=O.yer(i);if(Math.abs(nk.x-x)<O.HW/2&&Math.abs(nk.z-z)<O.HD/2)s=i});git(s===sec?-1:s);dur=performance.now()+8000});
addEventListener('keydown',e=>{if(e.key==='Escape'){if(TAHTA)kapat();else geri()}});
addEventListener('resize',()=>boyut());boyut();if(!O&&R)yap();requestAnimationFrame(kare);
