/* ---------- detailed helicopter models ---------- */
// The helicopters' look, from the shapes in c_helis.js (sp.model): a smooth body lofted through the stations,
// clear-coated paint with panel lines, door seams and rivets in a normal map, glazing that reflects the sky, a rotor
// head with swashplate, pitch links and blade grips, aerofoil blades with tip caps and abrasion strips, a tail rotor
// with its gearbox, bent-tube skids or proper wheels, intakes, exhausts, antennas and lights.
// The contact points are those of the simpler model this replaced, so the flight model is unchanged.

// a smooth curve through [x, y] points that never overshoots (monotone cubic), for lofting through stations
function hdMono(pts){const P=pts.slice().sort((a,b)=>a[0]-b[0]),n=P.length,xs=P.map(p=>p[0]),ys=P.map(p=>p[1]),d=[],m=[];
  for(let i=0;i<n-1;i++)d.push((ys[i+1]-ys[i])/((xs[i+1]-xs[i])||1e-6));
  m[0]=d[0];m[n-1]=d[n-2];for(let i=1;i<n-1;i++)m[i]=d[i-1]*d[i]<=0?0:(d[i-1]+d[i])/2;
  for(let i=0;i<n-1;i++){if(d[i]===0){m[i]=m[i+1]=0;continue;}const a=m[i]/d[i],b=m[i+1]/d[i],s=a*a+b*b;if(s>9){const t=3/Math.sqrt(s);m[i]=t*a*d[i];m[i+1]=t*b*d[i];}}
  return x=>{if(x<=xs[0])return ys[0];if(x>=xs[n-1])return ys[n-1];let i=0;while(x>xs[i+1])i++;const h=xs[i+1]-xs[i],t=(x-xs[i])/h,t2=t*t,t3=t2*t;
    return(2*t3-3*t2+1)*ys[i]+(t3-2*t2+t)*h*m[i]+(-2*t3+3*t2)*ys[i+1]+(t3-t2)*h*m[i+1];};}
// a body lofted through stations [x, top, bottom, half-width]: rounded where it is narrow (the tail boom), squarer
// (sq) where it is wide, and closed at both ends
function heliLoft(st,sq,N,ring){const x0=Math.max(...st.map(s=>s[0])),x1=Math.min(...st.map(s=>s[0])),L=x0-x1;
  const T=hdMono(st.map(s=>[s[0],s[1]])),B=hdMono(st.map(s=>[s[0],s[2]])),HW=hdMono(st.map(s=>[s[0],s[3]]));
  const sp=(v,e)=>Math.sign(v)*Math.pow(Math.abs(v),e),xs=[x0+0.005];for(let i=0;i<=N;i++)xs.push(lerp(x0,x1,i/N));xs.push(x1-0.005);
  const rows=xs.map((x,i)=>{const top=T(x),bot=B(x),cy=(top+bot)/2,end=i===0||i===xs.length-1,ry=end?0:Math.max(0.01,(top-bot)/2),hw=end?0:Math.max(0.01,HW(x));
    const e=2/(hw>0.45?sq:lerp(2,sq,clamp((hw-0.2)/0.25,0,1))),r=[];for(let j=0;j<=ring;j++){const a=j/ring*Math.PI*2;r.push([x,cy+sp(Math.cos(a),e)*ry,sp(Math.sin(a),e)*hw]);}return r;});
  const g=hdGrid(rows,(i,j)=>[clamp((x0-xs[i])/L,0,1),1-j/ring],true),Nn=g.attributes.normal,m=ring+1;
  for(let j=0;j<m;j++){Nn.setXYZ(j,1,0,0);Nn.setXYZ((xs.length-1)*m+j,-1,0,0);}return g;}

/* ---- paint ---- */
// u runs from the nose (0) to the tail (1); v round the body from the crown (0), the right side (0.25), the belly (0.5)
// and the left side (0.75), as on the jets
function heliMaps(sp){const M=sp.model,P=M.paint,st=M.body,x0=Math.max(...st.map(s=>s[0])),x1=Math.min(...st.map(s=>s[0])),L=x0-x1,q=HDQ(),W=[1024,2048,4096][q],H=W/4,k=W/2048,U=x=>(x0-x)/L*W;
  const matte=!!P.matte,pr=matte?205:72,sides=[0.25,0.75];
  // a fixed pseudo-random sequence, so the panel shading is the same every time
  let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
  return hdMaps(W,H,(c,m)=>{const K=(col,r,mt,h)=>hdK(m,col,r,mt,h);seed=7;
    c.fillStyle=K(P.base,pr,6,128);c.fillRect(0,0,W,H);
    if(matte&&m===0){// military paint weathers unevenly: panels in slightly different shades
      for(let x=x0;x>x1;x-=1.7)for(let v=0;v<1;v+=0.125){c.fillStyle=`rgba(${rnd()<0.5?'0,0,0':'255,255,240'},${0.008+rnd()*0.014})`;c.fillRect(U(x),v*H,U(x0-1.7)+1,0.125*H+1);}}
    if(P.lower!==P.base){c.fillStyle=K(P.lower,pr,8,128);c.fillRect(0,P.split*H,W,(1-2*P.split)*H);}
    if(P.stripe){c.fillStyle=K(P.stripe,60,20,128);for(const s of [P.split,1-P.split])c.fillRect(0,s*H-(s<0.5?H*0.014:-H*0.004),W,H*0.01);}
    // exhaust soot along the top behind the engines
    if(m===0&&!matte){const ex=M.exhaust||(M.engines&&[M.engines[0].x-M.engines[0].len/2]);if(ex){const g=c.createLinearGradient(U(ex[0]),0,U(ex[0]-4),0);g.addColorStop(0,'rgba(50,44,38,.22)');g.addColorStop(1,'rgba(50,44,38,0)');c.fillStyle=g;c.fillRect(U(ex[0]),0,U(x0-4),H*0.16);c.fillRect(U(ex[0]),H*0.84,U(x0-4),H*0.16);}}
    // panel lines and rivets
    const line=(xa,ya,xb,yb)=>{c.beginPath();c.moveTo(xa,ya);c.lineTo(xb,yb);c.stroke();};
    c.strokeStyle=K(matte?'rgba(0,0,0,.18)':'rgba(30,36,42,.12)',pr+20,6,72);c.lineWidth=1.3*k;const fr=[];
    for(let x=x0-0.7;x>x1+0.2;x-=(st.find(s=>s[0]<=x)||st[0])[3]>0.5?0.85:0.6)fr.push(x);
    for(const x of fr)line(U(x),0,U(x),H);for(const v of [0.12,0.38,0.62,0.88])line(U(x0-0.5),v*H,W,v*H);
    if(m===2&&q===2){c.fillStyle='rgb(100,100,100)';for(const x of fr)for(let y=2;y<H;y+=6*k)c.fillRect(U(x)+2.5*k,y,1.2*k,1.2*k);}
    // glazing round the nose, with frames, and the chin windows
    const C=M.canopy,glass=(x,y)=>{if(m===0){const g=c.createLinearGradient(x,0,x+U(x0-1.4),0);g.addColorStop(0,'#16222c');g.addColorStop(0.7,'#26343f');g.addColorStop(1,'#33424e');return g;}return K('',5,0,112);};
    for(const s of [0,1]){const f=v=>s?(1-v)*H:v*H;c.beginPath();c.moveTo(U(C.x0),f(0));c.lineTo(U(C.x1),f(0));c.lineTo(U(C.x1+0.25),f(C.low*0.5));c.lineTo(U(C.x0-0.05),f(C.low*0.55));c.closePath();
      c.fillStyle=glass(U(C.x0));c.fill();c.strokeStyle=K(matte?'#2c3220':'#30373d',150,0,70);c.lineWidth=4*k;c.stroke();
      c.lineWidth=5*k;line(U(lerp(C.x0,C.x1,0.45)),f(0),U(lerp(C.x0,C.x1,0.45)+0.1),f(C.low*0.52));}
    c.strokeStyle=K(matte?'#2c3220':'#30373d',150,0,70);c.lineWidth=6*k;line(U(C.x0-0.08),0,U(C.x0-0.08),H*0.05);line(U(C.x0-0.08),H,U(C.x0-0.08),H*0.95);
    if(C.chin)for(const s of [0.4,0.6]){c.beginPath();c.ellipse(U(C.x0-0.55),s*H,U(x0-0.45),H*0.05,0,0,7);c.fillStyle=glass(U(C.x0-0.9));c.fill();c.lineWidth=3*k;c.stroke();}
    // cabin windows, each in a door (the crew door only on military types), with a step below
    M.cabinWin.forEach(([a,b],i)=>{for(const s of sides){const wh=M.winH||0.14,xa=U(a),xb=U(b),y0=(s<0.5?s-0.11:s-0.03)*H,y1=y0+H*wh,rr=4*k;
      if(!matte||i===0){c.strokeStyle=K('rgba(20,24,28,.4)',150,6,50);c.lineWidth=2*k;const dy0=y0-H*0.02,dy1=(s<0.5?s+0.1:s+0.13)*H;c.beginPath();c.roundRect?c.roundRect(xa-U(x0-0.15),dy0,xb-xa+2*U(x0-0.15),dy1-dy0,6*k):c.rect(xa,dy0,xb-xa,dy1-dy0);c.stroke();
        c.fillStyle=K('#9aa0a5',90,200,140);c.fillRect(xb-U(x0-0.1)-U(x0-0.12),y1+H*0.03,U(x0-0.12),H*0.012);}
      c.fillStyle=K(matte?'#2c3220':'#3a4046',150,0,96);c.beginPath();c.roundRect?c.roundRect(xa-3*k,y0-3*k,xb-xa+6*k,y1-y0+6*k,rr+2*k):c.rect(xa-3,y0-3,xb-xa+6,y1-y0+6);c.fill();
      c.fillStyle=m===0?(()=>{const g=c.createLinearGradient(0,y0,0,y1);g.addColorStop(0,'#3d4f5e');g.addColorStop(1,'#121a22');return g;})():K('',6,0,110);c.beginPath();c.roundRect?c.roundRect(xa,y0,xb-xa,y1-y0,rr):c.rect(xa,y0,xb-xa,y1-y0);c.fill();}});
    // static ports and a small access hatch on each side
    for(const s of sides){c.fillStyle=K('#b9bfc4',60,220,110);c.beginPath();c.arc(U(C.x1-0.3),(s<0.5?s+0.02:s-0.02)*H,2.4*k,0,7);c.fill();
      c.strokeStyle=K('rgba(20,24,28,.3)',150,6,60);c.lineWidth=1.5*k;c.strokeRect(U(x1+L*0.42),(s<0.5?s-0.06:s+0.02)*H,U(x0-0.5),H*0.04);}
  },2.2);}
// the main rotor blades: dark paint, a polished abrasion strip on the leading edge, and painted tip caps
function heliBladeMaps(tip){return hdCached('blade'+tip,()=>hdMaps(64,512,(c,m)=>{c.fillStyle=hdK(m,'#25282b',150,20,128);c.fillRect(0,0,64,512);
  c.fillStyle=hdK(m,'#a9b0b6',50,230,128);c.fillRect(26,0,12,512);
  c.fillStyle=hdK(m,tip,90,10,128);c.fillRect(0,0,64,14);c.fillStyle=hdK(m,'#f2f2ee',90,10,128);c.fillRect(0,14,64,10);},0));}

function buildHeliHD(sp){
  const S=shared(),M=sp.model,P=M.paint,gh=sp.gearH,q=HDQ(),matte=!!P.matte,DS=THREE.DoubleSide;
  const g=new THREE.Group(),parts={props:[],flaps:[],gear:[],swing:[],ab:[],lights:{},discs:[],blades:[],rotors:[],exhaust:[]};
  const add=(geo,m,parent,rs)=>{const me=new THREE.Mesh(geo,m);me.castShadow=true;me.receiveShadow=!!rs;(parent||g).add(me);return me;};
  const pm=o=>q>0&&!matte?new THREE.MeshPhysicalMaterial(Object.assign({clearcoat:1,clearcoatRoughness:0.07},o)):new THREE.MeshStandardMaterial(o);
  const T=hdCached('heli'+sp.id,()=>heliMaps(sp));
  const bodyM=pm({color:'#ffffff',map:T.map,roughnessMap:T.orm,metalnessMap:T.orm,normalMap:T.nrm||null,normalScale:new THREE.Vector2(0.8,0.8),roughness:1,metalness:1});
  const solid=pm({color:P.base,roughness:matte?0.82:0.32,metalness:0.05}),lowerM=pm({color:P.lower,roughness:matte?0.82:0.32,metalness:0.05});
  solid.color.convertSRGBToLinear();lowerM.color.convertSRGBToLinear(); // match the painted body, whose colours come through an sRGB texture
  const metalM=stdMat('#a7adb2',{metalness:0.9,roughness:0.28}),chrome=stdMat('#eef1f3',{metalness:1,roughness:0.07}),darkM=stdMat('#24282c',{metalness:0.4,roughness:0.5,side:DS});
  const hotM=stdMat('#5c544c',{metalness:0.7,roughness:0.5,side:DS}),grilleM=stdMat('#151719',{metalness:0.2,roughness:0.8}),tubeM=stdMat(matte?'#2f351d':'#c9cdd0',{metalness:matte?0.1:0.75,roughness:matte?0.7:0.3});
  const tyreM=stdMat('#161718',{metalness:0,roughness:0.86,side:DS}),hubM=stdMat(matte?'#4b5430':'#bfc4c8',{metalness:matte?0.2:0.85,roughness:matte?0.6:0.28,side:DS});
  const bladeT=heliBladeMaps(matte?'#d8c23a':'#e8c22a'),bladeM=stdMat('#ffffff',{map:bladeT.map,roughnessMap:bladeT.orm,metalnessMap:bladeT.orm,roughness:1,metalness:1,side:DS});
  const N=[60,110,170][q],ring=[24,40,56][q];
  add(heliLoft(M.body,M.sq,N,ring),bodyM,g,true);
  const BT=hdMono(M.body.map(s=>[s[0],s[1]])),BB=hdMono(M.body.map(s=>[s[0],s[2]])),BW=hdMono(M.body.map(s=>[s[0],s[3]]));
  // a fairing between x0 (front) and x1, sitting on y0 and rising to y1, rounded at both ends
  const box=(x0,x1,y0,y1,hw,m,sq)=>{const L=x0-x1,h=y1-y0;return add(heliLoft([[x0,y0+h*0.45,y0,hw*0.35],[x0-L*0.15,y0+h*0.92,y0,hw*0.9],[x0-L*0.3,y1,y0,hw],[x1+L*0.2,y1,y0,hw],[x1,y0+h*0.55,y0,hw*0.45]],sq||3,[16,24,36][q],[16,24,32][q]),m,g,true);};
  // engine and gearbox cowlings with intake grilles, pylons, sponsons
  if(M.cowl){const c=M.cowl;box(c.x0,c.x1,c.y0-0.2,c.y1,c.hw,solid);
    for(const z of [1,-1]){const gr=new THREE.Mesh(new THREE.SphereGeometry(1,16,8),grilleM);gr.scale.set(0.42,0.17,0.04);gr.position.set(lerp(c.x0,c.x1,0.32),lerp(c.y0,c.y1,0.55),z*c.hw*0.93);g.add(gr);}
    const lo=new THREE.Mesh(new THREE.BoxGeometry(0.9,0.05,c.hw*1.1),grilleM);lo.position.set(lerp(c.x0,c.x1,0.6),c.y1+0.005,0);g.add(lo);}
  for(const py of M.pylons||[])box(py.x0,py.x1,0.9,py.top,py.hw,solid,4);
  if(M.pylons&&M.pylons.length>1){const a=M.pylons[0],b=M.pylons[1];box(a.x1+0.6,b.x0-0.6,BT(0)-0.15,BT(0)+0.32,0.42,solid,3);} // the drive-shaft tunnel along the top
  if(M.sponson){const s=M.sponson;for(const z of [1,-1]){const b=box(s.x0,s.x1,s.y-s.h/2,s.y+s.h/2,s.hw,lowerM,4);b.position.z=s.z*z;}}
  if(M.wheels&&M.wheels.sponson){const s=M.wheels.sponson;for(const z of [1,-1]){const b=box(s.x0,s.x1,s.y-0.35,s.y+0.3,0.32,lowerM);b.position.z=s.z*z;}}
  // the Chinook's engines on the aft pylon: intake with a screen, cowl, exhaust
  for(const e of M.engines||[])for(const z of [1,-1]){const r=e.r,L=e.len,ng=new THREE.Group();ng.position.set(e.x+L/2,e.y,e.z*z);g.add(ng);
    add(hdLathe([[r*0.82,-0.25],[r*0.86,0],[r,-0.2],[r*1.02,-L*0.35],[r*0.92,-L*0.8],[r*0.78,-L]],[14,20,28][q]),solid,ng);
    const sc=new THREE.Mesh(new THREE.CircleGeometry(r*0.82,[14,20,28][q]),grilleM);sc.rotation.y=Math.PI/2;sc.position.x=-0.12;ng.add(sc);
    add(hdLathe([[r*0.78,-L],[r*0.7,-L-0.25],[r*0.62,-L-0.3]],[14,20,28][q]),hotM,ng);
    const sh=new THREE.Mesh(new THREE.CircleGeometry(r*0.6,14),darkM);sh.rotation.y=-Math.PI/2;sh.position.x=-L-0.1;ng.add(sh);
    parts.exhaust.push([e.x-L/2,e.y,e.z*z]);}
  for(const ex of [M.exhaust,M.exhaust2])if(ex){const p=add(hdLathe([[0.17,0.3],[0.18,0],[0.21,-0.3],[0.2,-0.34]],[12,16,20][q]),hotM);p.position.set(ex[0],ex[1],ex[2]);p.rotation.y=Math.sign(ex[2]||-1)*0.25;parts.exhaust.push(ex);}
  // fin and tailplane, with end plates on the light single
  const tl=M.body[M.body.length-1];
  if(M.fin){const F=M.fin,tn=Math.tan(F.sweep*D2R),yb=tl[1];
    add(hdLoft([{le:[F.x,yb-F.down,0],c:F.root,t:0.13,up:[0,0,1]},{le:[F.x-(F.up+F.down)*tn,yb+F.up,0],c:F.tip,t:0.12,up:[0,0,1]},{le:[F.x-(F.up+F.down)*tn,yb+F.up,0],c:F.tip,t:0,up:[0,0,1]}],null,true),solid,g,true);}
  if(M.stab){const Tt=M.stab,sg=hdLoft([{le:[Tt.x,Tt.y,0],c:Tt.chord,t:0.13,up:[0,1,0]},{le:[Tt.x-0.15,Tt.y,Tt.span],c:Tt.chord*0.85,t:0.11,up:[0,1,0]},{le:[Tt.x-0.15,Tt.y,Tt.span],c:Tt.chord*0.85,t:0,up:[0,1,0]}]);
    for(const z of [1,-1]){const s=add(sg,solid,g,true);s.scale.z=z;
      if(!Tt.onFin){const ep=add(hdLoft([{le:[Tt.x-0.05,Tt.y-0.2,0],c:Tt.chord*0.85,t:0.1,up:[0,0,1]},{le:[Tt.x-0.25,Tt.y+0.3,0],c:Tt.chord*0.65,t:0.1,up:[0,0,1]},{le:[Tt.x-0.25,Tt.y+0.3,0],c:Tt.chord*0.65,t:0,up:[0,0,1]}],null,true),solid);ep.position.z=Tt.span*z;}}}
  // main rotor: mast, swashplate (fixed and turning rings), hub with arms, blade grips and pitch links, aerofoil blades
  const rotor=(x,y,dir,R,nb,chord)=>{const k=Math.max(0.8,R/5.35);
    add(new THREE.CylinderGeometry(0.09*k,0.13*k,0.8*k,[10,14,18][q]),metalM).position.set(x,y-0.38*k,0);
    const sw=add(new THREE.CylinderGeometry(0.3*k,0.3*k,0.05*k,[14,20,28][q]),metalM);sw.position.set(x,y-0.5*k,0);
    const rg=new THREE.Group();rg.position.set(x,y,0);g.add(rg);
    const sw2=add(new THREE.CylinderGeometry(0.27*k,0.27*k,0.05*k,[14,20,28][q]),darkM,rg);sw2.position.y=-0.44*k;
    add(new THREE.CylinderGeometry(0.2*k,0.24*k,0.2*k,[12,18,24][q]),darkM,rg);
    const cap=add(new THREE.SphereGeometry(0.17*k,[12,16,20][q],8,0,Math.PI*2,0,Math.PI/2),metalM,rg);cap.position.y=0.1*k;
    const bg=hdLoft([{le:[0.4*chord,0,0.62*k],c:chord*0.8,t:0.16,up:[0,1,0]},{le:[0.5*chord,0,0.85*k],c:chord,t:0.12,up:[0,1,0]},{le:[0.5*chord,0,R*0.6],c:chord,t:0.12,up:[0,1,0]},
      {le:[0.5*chord,0,R*0.94],c:chord,t:0.115,up:[0,1,0]},{le:[0.32*chord,0,R],c:chord*0.68,t:0.09,up:[0,1,0]},{le:[0.32*chord,0,R],c:chord*0.68,t:0,up:[0,1,0]}],(i,j,p)=>[j/(2*[6,9,13][q]),1-p[2]/R],false,[5,7,9][q]);
    bg.rotateY(-Math.PI/2);
    for(let b=0;b<nb;b++){const bl=new THREE.Group();bl.rotation.y=b*Math.PI*2/nb;rg.add(bl);
      const arm=add(new THREE.BoxGeometry(0.55*k,0.08*k,0.17*k),darkM,bl);arm.position.x=0.3*k;
      const grip=add(new THREE.CylinderGeometry(0.075*k,0.085*k,0.42*k,[8,10,12][q]),metalM,bl);grip.rotation.z=Math.PI/2;grip.position.x=0.68*k;
      const pl=add(new THREE.CylinderGeometry(0.018*k,0.018*k,0.42*k,6),chrome,bl);pl.position.set(0.3*k,-0.24*k,0.14*k*dir);
      const m=add(bg,bladeM,bl);m.rotation.x=0.06*dir;m.rotation.z=-0.012;}
    const dm=new THREE.MeshBasicMaterial({color:'#2a2d30',transparent:true,opacity:0,side:DS,depthWrite:false});
    const disc=new THREE.Mesh(new THREE.CircleGeometry(R,64),dm);disc.rotation.x=-Math.PI/2;disc.position.y=0.02;rg.add(disc);
    parts.rotors.push({g:rg,dir,w:sp.rotor.rpm*2*Math.PI/60*0.55,disc:dm});};
  if(M.hubs)for(const h of M.hubs)rotor(h.x,h.y,h.dir,sp.rotor.D/2,sp.rotor.blades,sp.rotor.chord);else rotor(M.hub.x,M.hub.y,1,sp.rotor.D/2,sp.rotor.blades,sp.rotor.chord);
  // tail rotor on its gearbox, the blades spanning the disc in the x-y plane
  if(M.tailRotor&&sp.tailRotor){const Tr=M.tailRotor,R=sp.tailRotor.D/2,c=Math.max(0.12,R*0.15),tg=new THREE.Group();tg.position.set(Tr.x,Tr.y,Tr.z);g.add(tg);
    const gb=add(hdLathe([[0,0.12],[0.12,0.08],[0.15,-0.1],[0.1,-0.28],[0,-0.32]],[10,14,18][q]),solid);gb.rotation.y=Math.PI/2*Tr.side;gb.position.set(Tr.x,Tr.y,Tr.z-0.02*Tr.side);
    const bg=hdLoft([{le:[c*0.5,0,0.12],c,t:0.13,up:[0,1,0]},{le:[c*0.5,0,R*0.95],c,t:0.11,up:[0,1,0]},{le:[c*0.35,0,R],c:c*0.7,t:0.09,up:[0,1,0]},{le:[c*0.35,0,R],c:c*0.7,t:0,up:[0,1,0]}],(i,j,p)=>[j/(2*[6,9,13][q]),1-p[2]/R],false,[4,6,8][q]);
    bg.rotateX(-Math.PI/2);
    for(let b=0;b<sp.tailRotor.blades;b++){const m=add(bg,bladeM,tg);m.rotation.z=b*Math.PI*2/sp.tailRotor.blades;}
    const hub=add(new THREE.CylinderGeometry(0.1,0.12,0.16,12),darkM,tg);hub.rotation.x=Math.PI/2;
    const dm=new THREE.MeshBasicMaterial({color:'#2a2d30',transparent:true,opacity:0,side:DS,depthWrite:false});const disc=new THREE.Mesh(new THREE.CircleGeometry(R,32),dm);tg.add(disc);
    parts.rotors.push({g:tg,dir:1,w:sp.rotor.rpm*2*Math.PI/60*0.55*5,disc:dm,axis:'z',max:0.25});}
  // landing gear: bent-tube skids with cross tubes and steps, or wheels on oleo legs (retractable on the AW139)
  const gearAll=new THREE.Group();g.add(gearAll);const gearPts=[];
  const tube=(pts,r)=>add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p=>new THREE.Vector3(...p))),[24,40,64][q],r,[6,8,12][q],false),tubeM,gearAll);
  if(M.skids){const kk=M.skids,yS=-gh+0.1; // the tubes sit a hand above the contact points, clear of the runway surface
    for(const z of [1,-1]){tube([[kk.x0,yS,kk.z*z],[lerp(kk.x0,kk.x1,0.5),yS,kk.z*z],[kk.x1-0.15,yS,kk.z*z],[kk.x1+0.18,yS+0.1,kk.z*z],[kk.x1+0.36,yS+0.36,kk.z*z]],0.045);
      const shoe=add(new THREE.BoxGeometry(0.5,0.02,0.07),metalM,gearAll);shoe.position.set(kk.x0+0.5,yS-0.045,kk.z*z);
      gearPts.push([kk.x0+0.1,-gh,kk.z*z,'main'],[kk.x1-0.1,-gh,kk.z*z,'main']);}
    for(const cx of kk.cross){const yb=BB(cx)+0.03;tube([[cx,yS,-kk.z],[cx,yS+0.18,-kk.z*0.99],[cx,lerp(yS,yb,0.75),-kk.z*0.86],[cx,yb-0.02,-kk.z*0.5],[cx,yb,0],[cx,yb-0.02,kk.z*0.5],[cx,lerp(yS,yb,0.75),kk.z*0.86],[cx,yS+0.18,kk.z*0.99],[cx,yS,kk.z]],0.04);
      for(const z of [1,-1]){const stp=add(new THREE.BoxGeometry(0.16,0.02,0.32),metalM,gearAll);stp.position.set(cx,lerp(yS,yb,0.5),kk.z*0.92*z);}}}
  const WM={tyre:tyreM,hub:hubM,cap:chrome};
  const leg=(x,z,r,twin,topY,retract)=>{const Lg=new THREE.Group();Lg.position.set(x,0,z);gearAll.add(Lg);const yA=-gh+r,H=Math.max(0.2,topY-yA);
    const s1=add(new THREE.CylinderGeometry(0.075,0.075,H*0.55,[8,10,12][q]),tubeM,Lg);s1.position.y=topY-H*0.275;
    const s2=add(new THREE.CylinderGeometry(0.05,0.05,H*0.5,[8,10,12][q]),chrome,Lg);s2.position.y=yA+H*0.3;
    const w=r*0.62;for(const oz of twin?[-r*0.7,r*0.7]:[0])hdWheel(Lg,0,yA,oz,r,w,WM);
    if(twin){const ax=add(new THREE.CylinderGeometry(0.035,0.035,r*1.4+w,8),tubeM,Lg);ax.rotation.x=Math.PI/2;ax.position.y=yA;}
    if(retract)parts.gear.push({leg:Lg,up:Math.max(0,gh-r-0.3)});gearPts.push([x,-gh,z,twin&&!z?'nose':'main']);};
  if(M.wheels&&M.wheels.nose){const Wh=M.wheels;leg(Wh.nose.x,0,Wh.nose.r,true,-0.6,true);for(const z of [1,-1])leg(Wh.mains.x,Wh.mains.z*z,Wh.mains.r,false,-0.6,true);
    // two contact points per main wheel so the helicopter sits level
    gearPts.push([Wh.nose.x,-gh,0.3,'nose'],[Wh.nose.x,-gh,-0.3,'nose']);}
  if(M.wheels&&M.wheels.legs)for(const l of M.wheels.legs)for(const z of [1,-1])leg(l.x,l.z*z,l.r,l.twin,-1.0,false);
  parts.gearAll=gearAll;
  // pitot probe on the nose, antennas on the cabin roof and belly
  const x0=M.body[0][0],top=Math.max(...M.body.map(s=>s[1]));
  {const px=x0-0.45,pp=add(new THREE.CylinderGeometry(0.012,0.016,0.32,6),chrome);pp.rotation.z=Math.PI/2;pp.position.set(px+0.1,BT(px)+0.04,0.12);}
  const blade=(x,up,h,c)=>{const y0=up?BT(x)-0.02:BB(x)+0.02,d=up?1:-1;add(hdLoft([{le:[x,y0,0],c,t:0.12,up:[0,0,1]},{le:[x-h*0.6,y0+d*h,0],c:c*0.45,t:0.12,up:[0,0,1]},{le:[x-h*0.6,y0+d*h,0],c:c*0.45,t:0,up:[0,0,1]}],null,up,4),up?solid:darkM);};
  const ax=M.cowl?M.cowl.x0+0.5:M.body[2][0]-0.6;blade(ax,true,0.2,0.26);blade(M.body[2][0]-1.0,false,0.18,0.24);
  // lights: navigation, a red beacon on top and below, a white tail light
  const lm=c=>new THREE.MeshBasicMaterial({color:c}),hw=Math.max(...M.body.map(s=>s[3]));
  const lr=new THREE.Mesh(new THREE.SphereGeometry(0.07,8,6),lm('#ff3020')),lg=lr.clone();lg.material=lm('#30ff60');
  const sx=M.stab?M.stab.x-0.3:M.body[2][0];const sy=M.stab?M.stab.y:0,sz=M.stab?M.stab.span:hw;lr.position.set(sx,sy,-sz-0.05);lg.position.set(sx,sy,sz+0.05);g.add(lr,lg);
  const lt=new THREE.Mesh(new THREE.SphereGeometry(0.07,8,6),lm('#ffffff'));lt.position.set(tl[0]-0.05,(tl[1]+tl[2])/2,0);g.add(lt);
  const bc=new THREE.Mesh(new THREE.SphereGeometry(0.1,8,6),lm('#ff2a1a'));bc.position.set(M.cowl?M.cowl.x1+0.3:-2,(M.cowl?M.cowl.y1:top)+0.08,0);g.add(bc);
  const bc2=bc.clone();bc2.position.set(0,Math.min(...M.body.map(s=>s[2]))-0.08,0);g.add(bc2);
  parts.lights={red:lr,green:lg,tail:lt,beacon:bc,beacon2:bc2};
  // contact points for crashes: the tail, the belly and the rotor tips
  const body=[[tl[0],tl[2]-(M.fin?M.fin.down:0),0,'tail'],[M.body[1][0],M.body[1][2],0,'belly']];
  for(const h of M.hubs||[M.hub])for(let i=0;i<8;i++){const a=i/8*Math.PI*2,R=sp.rotor.D/2;body.push([h.x+Math.cos(a)*R,h.y-0.25,Math.sin(a)*R,'rotor']);}
  return{g,parts,pts:{gear:gearPts,body}};
}
