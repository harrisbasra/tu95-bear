/* ---------- helicopters ---------- */
// Three helicopters; the flight model is in e_heli.js. Published figures, with sources:
//   H125 (AS350 B3e): EASA TCDS R.008 (rotor, weights, installed power limits, VNE) and Airbus technical data (hover
//     ceilings, fast cruise, range). Rotor rpm is an estimate inside the TCDS limits.
//   AW139: EASA TCDS R.006 (rotor, MTOW, transmission power limits, VNE, fuel) and AgustaWestland/Leonardo data (cruise,
//     range, hover ceiling, climb). Empty weight from secondary sources; rotor rpm is an estimate.
//   CH-47F: US Army and Boeing fact sheets (weights, rotors, power, cruise, ceiling). Maximum continuous power, rotor
//     rpm, the hover ceiling and the rotor spacing are estimates; range is twice the published mission radius.
// Shapes are approximate, from published three-views. Paint is invented; there are no operator markings or logos.
// Geometry: metres, x forward, y up, z right, origin under the main rotor mast (between the rotors for the CH-47).
// body: stations [x, top, bottom, half-width]; sq: squareness of the cross-section (2 is round, 4 is boxy).
const HELIS=[
 {id:'h125',name:'H125',family:'Airbus H125',nick:'Écureuil',role:'Light single-engine helicopter',heli:true,
  feel:'Light, nimble and quick to answer the controls. The best first helicopter, and it climbs like a lift.',
  mtow:2370,oew:1295,fuelCap:425,payload:650,pax:5,engines:1,power:535e3,mcp:497e3,
  rotor:{D:10.69,blades:3,rpm:390,chord:0.35},tailRotor:{D:1.86,blades:2},vneKt:155,cruiseKt:136,hoge:3871,rangeKm:630,roc:8.5,
  gear:'skids',gearH:1.25,len:12.94,rotorY:1.85,maxPitch:0.35,maxBank:0.6,yawRate:1.0,cyclicRate:0.75,
  eye:[1.45,0.45,0.36],
  model:{sq:2.3,body:[[2.85,0.1,-0.4,0.05],[2.65,0.62,-0.62,0.5],[2.2,0.95,-0.74,0.76],[1.5,1.08,-0.8,0.86],[0.4,1.1,-0.8,0.88],[-0.7,1.04,-0.76,0.85],[-1.5,0.88,-0.52,0.66],[-2.3,0.7,-0.12,0.42],[-3.1,0.5,0.15,0.22],[-7.6,0.42,0.22,0.13],[-8.1,0.4,0.25,0.08]],
   canopy:{x0:2.85,x1:1.05,low:0.42,chin:true},cabinWin:[[0.95,-0.25],[-0.35,-0.95]],
   cowl:{x0:0.2,x1:-2.5,y0:0.95,y1:1.45,hw:0.52},exhaust:[-2.45,1.05,-0.25],
   hub:{x:0,y:1.85},tailRotor:{x:-8.05,y:1.0,z:-0.32,side:-1},fin:{x:-7.2,root:1.0,tip:0.55,up:1.35,down:0.65,sweep:30},stab:{x:-6.0,y:0.38,span:1.1,chord:0.55},
   skids:{z:1.15,x0:-1.55,x1:1.75,cross:[0.95,-1.05]},
   paint:{base:'#f2f2ef',lower:'#b3202a',stripe:'#1b1b1d',split:0.31}}},
 {id:'aw139',name:'AW139',family:'Leonardo AW139',nick:'Twin',role:'Medium twin-engine helicopter',heli:true,gear:'retract',
  feel:'Fast, smooth and powerful, with retractable wheels and a big cabin. Remember the gear (G) before you land.',
  mtow:6400,oew:3622,fuelCap:1250,payload:1500,pax:12,engines:2,power:1640e3,mcp:1492e3,
  rotor:{D:13.8,blades:5,rpm:297,chord:0.6},tailRotor:{D:2.7,blades:4},vneKt:167,cruiseKt:165,hoge:2478,rangeKm:1061,roc:10.9,
  gearH:1.3,len:16.66,rotorY:2.15,maxPitch:0.32,maxBank:0.55,yawRate:0.8,cyclicRate:0.6,gearT:6,
  eye:[3.05,0.55,0.5],
  model:{sq:2.6,body:[[4.75,0.0,-0.55,0.06],[4.5,0.55,-0.75,0.55],[3.9,0.95,-0.9,0.95],[3.0,1.15,-0.95,1.08],[1.0,1.2,-0.95,1.12],[-1.6,1.15,-0.92,1.1],[-2.5,0.95,-0.5,0.8],[-3.3,0.75,0.05,0.42],[-4.0,0.62,0.22,0.26],[-8.2,0.55,0.3,0.16],[-8.8,0.55,0.35,0.1]],
   canopy:{x0:4.75,x1:2.65,low:0.5,chin:true},cabinWin:[[2.1,1.05],[0.7,-0.3],[-0.6,-1.4]],
   cowl:{x0:1.2,x1:-2.9,y0:1.1,y1:1.72,hw:0.78},exhaust:[-2.85,1.4,-0.55],exhaust2:[-2.85,1.4,0.55],
   hub:{x:0,y:2.15},tailRotor:{x:-8.75,y:1.95,z:-0.4,side:-1},fin:{x:-7.9,root:1.4,tip:0.75,up:2.1,down:0.3,sweep:35},stab:{x:-7.6,y:1.45,span:1.6,chord:0.7,onFin:true},
   wheels:{nose:{x:3.3,r:0.27,twin:true},mains:{x:-1.05,z:1.5,r:0.33},sponson:{x0:0.4,x1:-2.0,y:-0.55,z:1.18}},
   paint:{base:'#d9dde1',lower:'#24384f',stripe:'#7fd1e0',split:0.31}}},
 {id:'ch47',name:'CH-47F Chinook',family:'Boeing CH-47',nick:'Chinook',role:'Heavy-lift tandem-rotor helicopter',heli:true,tandem:true,gear:'wheels',
  feel:'Huge and very stable, with two counter-rotating rotors and no tail rotor. Slow to roll, so start turns early.',
  mtow:22680,oew:11148,fuelCap:3270,payload:8000,pax:33,engines:2,power:7124e3,mcp:6000e3,
  rotor:{D:18.3,blades:3,rpm:225,chord:0.81,n:2,overlap:0.88},vneKt:170,cruiseKt:157,hoge:3000,rangeKm:612,roc:7.7,
  gearH:1.85,len:30.1,rotorY:3.0,maxPitch:0.25,maxBank:0.45,yawRate:0.45,cyclicRate:0.4,
  eye:[6.55,0.75,0.62],
  model:{sq:4.2,body:[[7.9,0.15,-0.7,0.1],[7.6,0.95,-0.95,1.05],[6.9,1.35,-1.25,1.35],[5.6,1.5,-1.3,1.42],[-3.6,1.5,-1.3,1.42],[-5.6,1.45,-0.65,1.36],[-7.2,1.4,0.0,1.2],[-7.75,1.35,0.25,1.05]],
   canopy:{x0:7.9,x1:6.2,low:0.15,chin:true},cabinWin:[[4.6,4.15],[3.0,2.55],[1.4,0.95],[-0.2,-0.65],[-1.8,-2.25]],winH:0.07,
   pylons:[{x0:7.1,x1:4.6,top:2.25,hw:0.75},{x0:-3.2,x1:-7.8,top:3.45,hw:0.95}],
   hubs:[{x:5.97,y:2.55,dir:1},{x:-5.97,y:3.7,dir:-1}],
   engines:[{x:-5.6,y:1.75,z:1.55,len:3.1,r:0.55}],sponson:{x0:4.2,x1:-4.6,y:-0.75,z:1.5,hw:0.45,h:0.9},
   wheels:{legs:[{x:3.43,z:1.6,r:0.45,twin:true},{x:-3.43,z:1.6,r:0.45}]},
   paint:{base:'#4b5430',lower:'#4b5430',stripe:null,split:0.4,matte:true}}}
];
for(const a of HELIS)AIRCRAFT.push(a);

/* ---- paint: base colour, a darker lower body with a pinstripe, glazing, cabin windows and doors ---- */
// Texture u runs from the nose (0) to the tail (1), v round the body from the crown (0) down the right side (0.25),
// the belly (0.5) and up the left side (0.75), as on the airliners.
function heliTex(sp,rough){const M=sp.model,P=M.paint,st=M.body,x0=st[0][0],x1=st[st.length-1][0],L=x0-x1,W=progress.quality==='low'?1024:2048,Hh=W/4;
  const K=(col,r)=>rough?`rgb(${r},${r},${r})`:col,U=x=>(x0-x)/L*W;
  const t=tex(W,Hh,c=>{const mt=P.matte?200:90;c.fillStyle=K(P.base,mt);c.fillRect(0,0,W,Hh);
    // lower body colour below a line along the side, with a pinstripe
    if(P.lower!==P.base){c.fillStyle=K(P.lower,mt);c.fillRect(0,(0.5-(0.5-P.split))*Hh,W,(0.5-P.split)*2*Hh);}
    if(P.stripe){c.fillStyle=K(P.stripe,80);for(const s of [P.split,1-P.split])c.fillRect(0,s*Hh-(s<0.5?Hh*0.012:-Hh*0.004),W,Hh*0.008);}
    // glazing: the windscreen and canopy round the nose, down to `low` on each side, plus chin windows
    const C=M.canopy,glass=rough?K('',15):'#17222c';c.fillStyle=glass;
    c.beginPath();c.moveTo(U(C.x0),0);c.lineTo(U(C.x1),0);c.lineTo(U(C.x1+0.25),(C.low*0.5)*Hh);c.lineTo(U(C.x0-0.05),(C.low*0.55)*Hh);c.closePath();c.fill();
    c.beginPath();c.moveTo(U(C.x0),Hh);c.lineTo(U(C.x1),Hh);c.lineTo(U(C.x1+0.25),(1-C.low*0.5)*Hh);c.lineTo(U(C.x0-0.05),(1-C.low*0.55)*Hh);c.closePath();c.fill();
    if(C.chin){for(const s of [0.4,0.6]){c.beginPath();c.ellipse(U(C.x0-0.55),s*Hh,U(x0-0.45)*1.0,Hh*0.05,0,0,Math.PI*2);c.fill();}}
    // window frames: a centre post and a door post
    c.strokeStyle=K(P.matte?'#2c3220':'#2a2f33',120);c.lineWidth=W/700;c.beginPath();c.moveTo(U(C.x0-0.1),0);c.lineTo(U(C.x0-0.1),Hh*0.08);c.stroke();
    // cabin windows on both sides
    for(const [a,b] of M.cabinWin)for(const s of [0.25,0.75]){const wh=M.winH||0.14,xa=U(a),xb=U(b),y0=(s<0.5?s-0.11:s-0.03)*Hh,y1=y0+Hh*wh;
      c.fillStyle=K(P.matte?'#2c3220':'#3a4046',120);c.fillRect(xa-3,y0-3,xb-xa+6,y1-y0+6);
      const gr=rough?null:c.createLinearGradient(0,y0,0,y1);if(gr){gr.addColorStop(0,'#3b4c5c');gr.addColorStop(1,'#141c24');}c.fillStyle=rough?K('',15):gr;c.fillRect(xa,y0,xb-xa,y1-y0);}
    // panel lines
    c.strokeStyle=K('rgba(0,0,0,.12)',140);c.lineWidth=W/1600;for(let x=x0-1;x>x1;x-=1.4){c.beginPath();c.moveTo(U(x),0);c.lineTo(U(x),Hh);c.stroke();}});
  if(rough)t.encoding=THREE.LinearEncoding;t.anisotropy=maxAniso;return t;}
const HELI_PAINT={};
function heliPaint(sp){const k=sp.id+':'+progress.quality;return HELI_PAINT[k]||(HELI_PAINT[k]={map:heliTex(sp,false),rough:heliTex(sp,true)});}
// a body of revolution through the stations, with a squarish cross-section when sq > 2
function heliBodyGeo(st,sq){const S=st.slice().sort((a,b)=>b[0]-a[0]),x0=S[0][0],x1=S[S.length-1][0],N=progress.quality==='low'?60:110,ring=progress.quality==='low'?24:40;
  const sample=x=>{for(let i=0;i<S.length-1;i++){const a=S[i],b=S[i+1];if(x<=a[0]&&x>=b[0]){const t=(a[0]-x)/((a[0]-b[0])||1);return[lerp(a[1],b[1],t),lerp(a[2],b[2],t),lerp(a[3],b[3],t)];}}const l=S[S.length-1];return[l[1],l[2],l[3]];};
  const e=2/(sq||2),pw=v=>Math.sign(v)*Math.pow(Math.abs(v),e),pos=[],uv=[],idx=[];
  for(let i=0;i<=N;i++){const x=lerp(x0,x1,i/N),[top,bot,hw]=sample(x),cy=(top+bot)/2,ry=Math.max(0.02,(top-bot)/2);
    for(let j=0;j<=ring;j++){const a=j/ring*Math.PI*2;pos.push(x,cy+pw(Math.cos(a))*ry,pw(Math.sin(a))*Math.max(0.02,hw));uv.push((x0-x)/(x0-x1),1-j/ring);}}
  for(let i=0;i<N;i++)for(let j=0;j<ring;j++){const a=i*(ring+1)+j,b=a+ring+1;idx.push(a,b,a+1,b,b+1,a+1);}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();return g;}

function buildHeli(sp){
  const S=shared(),M=sp.model,P=M.paint,paint=heliPaint(sp),gh=sp.gearH;
  const bodyM=stdMat('#ffffff',{map:paint.map,roughnessMap:paint.rough,metalness:P.matte?0.05:0.15,roughness:1,envMapIntensity:P.matte?0.3:0.9});
  const solid=stdMat(P.base,{metalness:P.matte?0.05:0.2,roughness:P.matte?0.8:0.4}),lowerM=stdMat(P.lower,{metalness:P.matte?0.05:0.2,roughness:P.matte?0.8:0.4});
  // match the painted body, whose colours come through an sRGB texture
  solid.color.convertSRGBToLinear();lowerM.color.convertSRGBToLinear();
  const darkM=S.dark,metalM=stdMat('#9ea3a6',{metalness:0.85,roughness:0.3}),bladeM=stdMat('#2b2e31',{metalness:0.3,roughness:0.55});
  const g=new THREE.Group(),parts={props:[],flaps:[],gear:[],swing:[],ab:[],lights:{},discs:[],blades:[],rotors:[],exhaust:[]};
  const add=(geo,m,parent)=>{const me=new THREE.Mesh(geo,m);me.castShadow=true;(parent||g).add(me);return me;};
  // a fairing lofted between x0 (front) and x1, sitting on y0 and rising to y1, rounded at both ends
  const box=(x0,x1,y0,y1,hw,m,sq)=>{const L=x0-x1,h=y1-y0;return add(heliBodyGeo([[x0,y0+h*0.45,y0,hw*0.35],[x0-L*0.2,y1,y0,hw],[x1+L*0.15,y1,y0,hw],[x1,y0+h*0.55,y0,hw*0.45]],sq||3),m);};
  add(heliBodyGeo(M.body,M.sq),bodyM);
  // engine and gearbox cowlings, pylons, sponsons
  if(M.cowl){const c=M.cowl;box(c.x0,c.x1,c.y0-0.2,c.y1,c.hw,solid);}
  for(const py of M.pylons||[]){box(py.x0,py.x1,0.9,py.top,py.hw,solid,4);}
  if(M.sponson){const s=M.sponson;for(const z of [1,-1]){const b=box(s.x0,s.x1,s.y-s.h/2,s.y+s.h/2,s.hw,lowerM,4);b.position.z=s.z*z;}}
  if(M.wheels&&M.wheels.sponson){const s=M.wheels.sponson;for(const z of [1,-1]){const b=box(s.x0,s.x1,s.y-0.35,s.y+0.3,0.32,lowerM);b.position.z=s.z*z;}}
  for(const e of M.engines||[])for(const z of [1,-1]){const n=add(nacelleGeo(e.len,e.r*2,1),solid);n.position.set(e.x,e.y,e.z*z);parts.exhaust.push([e.x-e.len/2,e.y,e.z*z]);}
  for(const ex of [M.exhaust,M.exhaust2])if(ex){const pipe=new THREE.Mesh(new THREE.CylinderGeometry(0.16,0.2,0.5,12),darkM);pipe.rotation.z=Math.PI/2;pipe.position.set(...ex);g.add(pipe);parts.exhaust.push(ex);}
  // fin and tailplane
  if(M.fin){const F=M.fin,tn=Math.tan(F.sweep*D2R),yb=M.body[M.body.length-1][1];
    add(planarUV(panelFin([[F.x,yb-F.down,F.root],[F.x-(F.up+F.down)*tn,yb+F.up,F.tip]],0.12)),solid);}
  if(M.stab){const T=M.stab;for(const z of [1,-1])add(panelGeo([[T.x,T.y,0.1*z,T.chord,0.12],[T.x-0.15,T.y,T.span*z,T.chord*0.85,0.1]]),solid);
    if(!T.onFin)for(const z of [1,-1]){const ep=add(new THREE.BoxGeometry(T.chord*0.9,0.45,0.04),solid);ep.position.set(T.x-T.chord*0.45,T.y+0.05,T.span*z);}}
  // rotors: mast, hub and blades in a group that turns; a faint disc shows the blur at speed
  const rotor=(x,y,dir,R,nb,chord)=>{const mast=new THREE.Mesh(new THREE.CylinderGeometry(0.11,0.16,0.7,10),metalM);mast.position.set(x,y-0.3,0);g.add(mast);
    const rg=new THREE.Group();rg.position.set(x,y,0);g.add(rg);const hub=new THREE.Mesh(new THREE.CylinderGeometry(0.28,0.32,0.28,14),darkM);rg.add(hub);
    for(let b=0;b<nb;b++){const bl=new THREE.Group();bl.rotation.y=b*Math.PI*2/nb;rg.add(bl);
      const geo=new THREE.BoxGeometry(R-0.3,0.06,chord);geo.translate((R-0.3)/2+0.3,0,0);const m=new THREE.Mesh(geo,bladeM);m.rotation.x=0.05*dir;m.rotation.z=-0.012;m.castShadow=true;bl.add(m);
      const tip=new THREE.Mesh(new THREE.BoxGeometry(0.35,0.062,chord*1.01),stdMat('#e8e4d8',{roughness:0.5}));tip.position.set(R-0.2,-0.012*(R-0.3),0);bl.add(tip);}
    const dm=new THREE.MeshBasicMaterial({color:'#2a2d30',transparent:true,opacity:0,side:THREE.DoubleSide,depthWrite:false});
    const disc=new THREE.Mesh(new THREE.CircleGeometry(R,48),dm);disc.rotation.x=-Math.PI/2;disc.position.y=0.02;rg.add(disc);
    parts.rotors.push({g:rg,dir,w:sp.rotor.rpm*2*Math.PI/60*0.55,disc:dm});};
  if(M.hubs)for(const h of M.hubs)rotor(h.x,h.y,h.dir,sp.rotor.D/2,sp.rotor.blades,sp.rotor.chord);else rotor(M.hub.x,M.hub.y,1,sp.rotor.D/2,sp.rotor.blades,sp.rotor.chord);
  if(M.tailRotor&&sp.tailRotor){const T=M.tailRotor,R=sp.tailRotor.D/2,tg=new THREE.Group();tg.position.set(T.x,T.y,T.z);g.add(tg);
    for(let b=0;b<sp.tailRotor.blades;b++){const geo=new THREE.BoxGeometry(0.16,R,0.03);geo.translate(0,R/2,0);const m=new THREE.Mesh(geo,bladeM);m.rotation.z=b*Math.PI*2/sp.tailRotor.blades;tg.add(m);}
    const hub=new THREE.Mesh(new THREE.CylinderGeometry(0.1,0.1,0.14,10),darkM);hub.rotation.x=Math.PI/2;tg.add(hub);
    const dm=new THREE.MeshBasicMaterial({color:'#2a2d30',transparent:true,opacity:0,side:THREE.DoubleSide,depthWrite:false});const disc=new THREE.Mesh(new THREE.CircleGeometry(R,24),dm);tg.add(disc);
    parts.rotors.push({g:tg,dir:1,w:sp.rotor.rpm*2*Math.PI/60*0.55*5,disc:dm,axis:'z',max:0.25});}
  // landing gear: skids with cross tubes, or wheels (retractable on the AW139)
  const gearAll=new THREE.Group();g.add(gearAll);const gearPts=[];
  if(M.skids){const k=M.skids;for(const z of [1,-1]){const sk=new THREE.Mesh(new THREE.CylinderGeometry(0.05,0.05,k.x1-k.x0,8),S.strut);sk.rotation.z=Math.PI/2;sk.position.set((k.x0+k.x1)/2,-gh+0.05,k.z*z);gearAll.add(sk);
      const up=new THREE.Mesh(new THREE.CylinderGeometry(0.05,0.05,0.5,8),S.strut);up.position.set(k.x1+0.18,-gh+0.22,k.z*z);up.rotation.z=-0.9;gearAll.add(up);
      gearPts.push([k.x0+0.1,-gh,k.z*z,'main'],[k.x1-0.1,-gh,k.z*z,'main']);}
    for(const cx of k.cross){const geo=new THREE.TorusGeometry(k.z,0.05,6,16,Math.PI);const t=new THREE.Mesh(geo,S.strut);t.position.set(cx,-gh+0.05,0);t.scale.set(1,(gh-0.6)/k.z,1);gearAll.add(t);}}
  const leg=(x,z,r,twin,topY,retract)=>{const L=new THREE.Group();L.position.set(x,0,z);gearAll.add(L);const H=topY+gh-r;
    const s=new THREE.Mesh(new THREE.CylinderGeometry(0.07,0.07,Math.max(0.2,H),8),S.strut);s.position.y=(topY-gh+r)/2;L.add(s);
    for(const oz of twin?[-r*0.7,r*0.7]:[0]){const w=new THREE.Mesh(new THREE.CylinderGeometry(r,r,r*0.6,16),S.tire);w.rotation.x=Math.PI/2;w.position.set(0,-gh+r,oz);w.castShadow=true;L.add(w);}
    if(retract)parts.gear.push({leg:L,up:Math.max(0,gh-r-0.3)});gearPts.push([x,-gh,z,twin&&!z?'nose':'main']);};
  if(M.wheels&&M.wheels.nose){const W=M.wheels;leg(W.nose.x,0,W.nose.r,true,-0.6,true);for(const z of [1,-1])leg(W.mains.x,W.mains.z*z,W.mains.r,false,-0.6,true);
    // two contact points per main wheel so the helicopter sits level
    gearPts.push([W.nose.x,-gh,0.3,'nose'],[W.nose.x,-gh,-0.3,'nose']);}
  if(M.wheels&&M.wheels.legs)for(const l of M.wheels.legs)for(const z of [1,-1])leg(l.x,l.z*z,l.r,l.twin,-1.0,false);
  parts.gearAll=gearAll;
  // lights: navigation, a red beacon on top and below, a white tail light
  const lm=c=>new THREE.MeshBasicMaterial({color:c}),top=Math.max(...M.body.map(s=>s[1]));const hw=Math.max(...M.body.map(s=>s[3]));
  const lr=new THREE.Mesh(new THREE.SphereGeometry(0.09,8,6),lm('#ff3020')),lg=lr.clone();lg.material=lm('#30ff60');
  const sx=M.stab?M.stab.x-0.3:M.body[2][0];const sy=M.stab?M.stab.y:0,sz=M.stab?M.stab.span:hw;lr.position.set(sx,sy,-sz-0.05);lg.position.set(sx,sy,sz+0.05);g.add(lr,lg);
  const tl=M.body[M.body.length-1];const lt=new THREE.Mesh(new THREE.SphereGeometry(0.08,8,6),lm('#ffffff'));lt.position.set(tl[0]-0.05,(tl[1]+tl[2])/2,0);g.add(lt);
  const bc=new THREE.Mesh(new THREE.SphereGeometry(0.12,8,6),lm('#ff2a1a'));bc.position.set(M.cowl?M.cowl.x1+0.3:-2,(M.cowl?M.cowl.y1:top)+0.08,0);g.add(bc);
  const bc2=bc.clone();bc2.position.set(0,Math.min(...M.body.map(s=>s[2]))-0.08,0);g.add(bc2);
  parts.lights={red:lr,green:lg,tail:lt,beacon:bc,beacon2:bc2};
  // contact points for crashes: the tail, the belly and the rotor tips
  const body=[[tl[0],tl[2]-(M.fin?M.fin.down:0),0,'tail'],[M.body[1][0],M.body[1][2],0,'belly']];
  for(const h of M.hubs||[M.hub])for(let i=0;i<8;i++){const a=i/8*Math.PI*2,R=sp.rotor.D/2;body.push([h.x+Math.cos(a)*R,h.y-0.25,Math.sin(a)*R,'rotor']);}
  return{g,parts,pts:{gear:gearPts,body}};
}
