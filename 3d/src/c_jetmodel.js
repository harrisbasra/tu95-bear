/* ---------- detailed jet models ---------- */
// The business jets (spec.hd) use this finer builder. It reads the same spec fields as the airliner builder and
// returns the same contact points, so the flight model is unchanged; only the look differs:
// - a lofted fuselage: drooped radome, creased windscreen, belly fairing, upswept tail cone ending in the APU exhaust;
// - wings with proper sections, flush Fowler flaps that slide aft as they lower, spoilers, polished leading edges
//   and blended winglets;
// - nacelles with a polished intake lip, fan blades, a spinner, a lobed exhaust nozzle and a core plug;
// - a fin with a dorsal fillet and a bullet fairing at the T-tail, trailing-link gear with chrome oleos,
//   pitot probes, antennas and static wicks.
// Paint is clear-coated. Panel lines, rivets, window recesses and door seams come from normal maps drawn when the
// model is first built; roughness and metalness maps make glass and polished metal read differently from paint.
// Shapes follow the published dimensions and three-view drawings; small details are representative, not exact.
let HD_LOD=null; // set while building hangar thumbnails, which need less detail
const HDQ=()=>HD_LOD!==null?HD_LOD:({low:0,medium:1,high:2}[progress.quality]??2);
const sminP=(a,b,k)=>{const h=clamp(0.5+0.5*(b-a)/k,0,1);return lerp(b,a,h)-k*h*(1-h);},smaxP=(a,b,k)=>-sminP(-a,-b,k);

/* ---- maps ---- */
function hdCanvas(w,h,draw,read){const cv=document.createElement('canvas');cv.width=w;cv.height=h;draw(cv.getContext('2d',read?{willReadFrequently:true}:undefined),w,h);return cv;}
function hdTex(cv,linear){const t=new THREE.CanvasTexture(cv);t.anisotropy=maxAniso;t.encoding=linear?THREE.LinearEncoding:THREE.sRGBEncoding;return t;}
// tangent-space normals from a height canvas (bright is high), wrapping at the edges
function hdNormal(cv,str){const w=cv.width,h=cv.height,s=cv.getContext('2d').getImageData(0,0,w,h).data,o=document.createElement('canvas');o.width=w;o.height=h;
  const oc=o.getContext('2d'),od=oc.createImageData(w,h),d=od.data;
  for(let y=0;y<h;y++){const yu=((y+h-1)%h)*w,yd=((y+1)%h)*w,yr=y*w;for(let x=0;x<w;x++){const xl=x?x-1:w-1,xr=x<w-1?x+1:0;
    const dx=(s[(yr+xr)*4]-s[(yr+xl)*4])*str/255,dy=(s[(yd+x)*4]-s[(yu+x)*4])*str/255,l=Math.sqrt(dx*dx+dy*dy+1),i=(yr+x)*4;
    d[i]=(-dx/l*0.5+0.5)*255;d[i+1]=(dy/l*0.5+0.5)*255;d[i+2]=(0.5/l+0.5)*255;d[i+3]=255;}}
  oc.putImageData(od,0,0);return hdTex(o,true);}
// Each map is drawn three times by the same function: m=0 colour, m=1 roughness (green) and metalness (blue), m=2 height.
const hdK=(m,col,r,mt,h)=>m===0?col:m===1?`rgb(0,${r},${mt})`:`rgb(${h},${h},${h})`;
// The roughness and height maps are drawn at half size on the highest setting: they need less detail, and this
// keeps the build quick (the normal map is worked out pixel by pixel).
function hdMaps(W,H,draw,nrm){const sub=HDQ()===2&&W>=2048?2:1,half=(c,m)=>{c.scale(1/sub,1/sub);draw(c,m);};
  const out={map:hdTex(hdCanvas(W,H,c=>draw(c,0))),orm:hdTex(hdCanvas(W/sub,H/sub,c=>half(c,1)),true)};
  if(HDQ()>0&&nrm)out.nrm=hdNormal(hdCanvas(W/sub,H/sub,c=>half(c,2),true),nrm/sub);return out;}
const HD_CACHE={};
const hdCached=(key,f)=>HD_CACHE[key+':'+HDQ()]||(HD_CACHE[key+':'+HDQ()]=f());

/* ---- geometry helpers ---- */
// a surface through rows of points (each row the same length); u,v from uvf. closed: the first and last point of each
// row meet (a body of revolution), so their normals are averaged.
function hdGrid(rows,uvf,closed,flip){const n=rows.length,m=rows[0].length,pos=new Float32Array(n*m*3),uv=new Float32Array(n*m*2),idx=[];
  for(let i=0;i<n;i++)for(let j=0;j<m;j++){const p=rows[i][j],k=i*m+j;pos[k*3]=p[0];pos[k*3+1]=p[1];pos[k*3+2]=p[2];const t=uvf?uvf(i,j,p):[i/(n-1),j/(m-1)];uv[k*2]=t[0];uv[k*2+1]=t[1];}
  for(let i=0;i<n-1;i++)for(let j=0;j<m-1;j++){const a=i*m+j,b=a+m;flip?idx.push(a,a+1,b,b,a+1,b+1):idx.push(a,b,a+1,b,b+1,a+1);}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('uv',new THREE.BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();
  if(closed){const N=g.attributes.normal;for(let i=0;i<n;i++){const a=i*m,b=a+m-1,x=N.getX(a)+N.getX(b),y=N.getY(a)+N.getY(b),z=N.getZ(a)+N.getZ(b),l=Math.hypot(x,y,z)||1;N.setXYZ(a,x/l,y/l,z/l);N.setXYZ(b,x/l,y/l,z/l);}}
  return g;}
// an aerofoil ring from the trailing edge over the top to the leading edge and back underneath: [x/chord, y/chord]
function hdFoil(n,t){const f=x=>5*t*(0.2969*Math.sqrt(x)-0.126*x-0.3516*x*x+0.2843*x*x*x-0.1036*x*x*x*x),out=[];
  for(let i=0;i<=n;i++){const x=(1+Math.cos(Math.PI*i/n))/2;out.push([x,f(x)*1.12]);}
  for(let i=1;i<=n;i++){const x=(1-Math.cos(Math.PI*i/n))/2;out.push([x,-f(x)*0.88]);}return out;}
const hdFoilUp=(x,t)=>5*t*(0.2969*Math.sqrt(x)-0.126*x-0.3516*x*x+0.2843*x*x*x-0.1036*x*x*x*x)*1.12;
// a lofted lifting surface through sections {le:[x,y,z], c: chord (towards -x), t: thickness ratio, up: thickness direction}.
// A section with t:0 closes the end. flip reverses the faces (for surfaces lofted upwards, such as the fin).
function hdLoft(secs,uvf,flip,n){n=n||[6,9,13][HDQ()];
  return hdGrid(secs.map(s=>hdFoil(n,s.t).map(([x,y])=>[s.le[0]-x*s.c+s.up[0]*y*s.c,s.le[1]+s.up[1]*y*s.c,s.le[2]+s.up[2]*y*s.c])),uvf,false,flip);}
const hdEnd=s=>Object.assign({},s,{t:0});
// a body of revolution along x through [radius, x] points from front to back; rf(i,a) scales a ring's radius
function hdLathe(pts,seg,rf){let L=0;const acc=[0];for(let i=1;i<pts.length;i++){L+=Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]);acc.push(L);}
  return hdGrid(pts.map(([r,x],i)=>{const ring=[];for(let j=0;j<=seg;j++){const a=j/seg*Math.PI*2,rr=r*(rf?rf(i,a):1);ring.push([x,Math.cos(a)*rr,Math.sin(a)*rr]);}return ring;}),(i,j)=>[j/seg,1-acc[i]/(L||1)],true);}

/* ---- fuselage ---- */
// Half-height above and below a centre line, half-width and the lower-half squareness at any x, from the published
// length and section, the nose length, the windscreen line (G.ws: base and top as fractions of the nose length, and
// the base height as a fraction of the half-height) and the tail cone. G.fair adds the belly fairing under the wing.
// The bottom line matches airlinerStations, which the flight model uses for contact and the tail-strike angle.
function hdProfile(sp){const G=sp.geo,X0=G.nose,L=sp.len,nL=G.noseL,tL=G.tailL,R=G.D/2,RH=G.H/2,cyN=(G.cyNose||-0.2)*RH*1.4,ws=G.ws||[0.42,0.84,0.34];
  return x=>{const d=X0-x;let top=RH,bot=-RH,hw=R;
    if(d<nL){const t=Math.max(0,d/nL);hw=R*Math.pow(1-Math.pow(1-t,2.1),0.62);bot=cyN+(-RH-cyN)*Math.pow(1-Math.pow(1-t,2.1),0.6);
      const r=cyN+(ws[2]*RH-cyN)*Math.pow(1-Math.pow(1-Math.min(t/ws[0],1),1.8),0.78),w=ws[2]*RH+(t-ws[0])/(ws[1]-ws[0])*(1-ws[2])*RH;
      top=sminP(smaxP(r,w,0.08*RH),RH,0.1*RH);}
    else if(d>L-tL){const t=Math.min(1,(d-L+tL)/tL);bot=-RH+1.58*RH*Math.pow(t,1.25);top=RH-0.17*RH*Math.pow(t,1.9);hw=R*(1-0.86*Math.pow(t,1.15));}
    const c=(top+bot)/2;let n=2;const F=G.fair;if(F){const k=smooth((F.x0-x)/F.ramp)*smooth((x-F.x1)/F.ramp);bot-=F.h*k;n=2+F.sq*k;}
    return{c,hu:top-c,hl:c-bot,hw,n,top,bot};};}
// a point on the section at angle a from the crown (a quarter turn is the right side): [y, z]
function hdRingPt(s,a){const ca=Math.cos(a),sa=Math.sin(a);if(ca>=0)return[s.c+s.hu*ca,s.hw*sa];const e=2/s.n;return[s.c-s.hl*Math.pow(-ca,e),s.hw*Math.sign(sa)*Math.pow(Math.abs(sa),e)];}
function hdBodyGeo(sp,P){const G=sp.geo,X0=G.nose,L=sp.len,q=HDQ(),ring=[28,48,72][q],xs=[];
  const nN=[30,50,70][q];for(let i=0;i<=nN;i++)xs.push(X0-Math.pow(i/nN,1.8)*G.noseL*1.1);
  const xb=X0-L+G.tailL,step=[0.6,0.4,0.25][q];for(let x=xs[xs.length-1]-step;x>xb;x-=step)xs.push(x);
  const nT=[20,36,50][q];for(let i=0;i<=nT;i++)xs.push(xb-i/nT*G.tailL);
  const g=hdGrid(xs.map(x=>{const s=P(x),r=[];for(let j=0;j<=ring;j++){const p=hdRingPt(s,j/ring*Math.PI*2);r.push([x,p[0],p[1]]);}return r;}),(i,j)=>[(X0-xs[i])/L,1-j/ring],true);
  const N=g.attributes.normal;for(let j=0;j<=ring;j++)N.setXYZ(j,1,0,0);return g;}
// The fuselage paint. u runs from the nose (0) to the tail (1); v is the angle round the body from the crown
// (0.25 the right side, 0.5 the belly, 0.75 the left side), so shapes drawn in angle follow the real curvature.
function hdBodyMaps(sp,P,xWing){const G=sp.geo,L=sp.len,LV=sp.livery,q=HDQ(),W=[1024,2048,4096][q],H=W/4,k=W/2048,X0=G.nose,nL=G.noseL;
  const U=d=>d/L*W,circ=d=>{const s=P(X0-d);return Math.PI*Math.sqrt(2*(s.hw*s.hw+Math.pow((s.hu+s.hl)/2,2)));},A=(m,d)=>m/circ(d)*H;
  const base=LV?LV.base:'#f5f6f7',sides=[0.25,0.75],sv=(side,dv)=>(side<0.5?side-dv:side+dv)*H;
  const rrect=(c,x,y,w,h,r)=>{c.beginPath();c.roundRect?c.roundRect(x-w/2,y-h/2,w,h,r):c.rect(x-w/2,y-h/2,w,h);};
  return hdMaps(W,H,(c,m)=>{const K=(col,r,mt,h)=>hdK(m,col,r,mt,h);
    c.fillStyle=K(base,70,8,128);c.fillRect(0,0,W,H);
    if(LV){// the scheme: a coloured sweep along the lower body that rises toward the tail, edged with pinstripes
      const N=128,e=t=>(lerp(LV.e0,LV.e1,smooth(t/0.8))+smooth((t-0.8)/0.2)*LV.e2)*smooth((t-LV.from)/0.14),T=i=>lerp(LV.from,1,i/N);
      c.fillStyle=K(LV.sweep,62,10,128);c.beginPath();for(let i=0;i<=N;i++)c.lineTo(T(i)*W,(0.5-e(T(i)))*H);for(let i=N;i>=0;i--)c.lineTo(T(i)*W,(0.5+e(T(i)))*H);c.closePath();c.fill();
      for(const ln of LV.lines)for(const d of [-1,1]){c.strokeStyle=K(ln.col,62,60,128);c.lineWidth=A(ln.w,L*0.4);c.beginPath();
        for(let i=0;i<=N;i++){const t=T(i),ee=e(t);if(ee<0.01)continue;c.lineTo(t*W,(0.5+d*(ee+A(ln.gap,L*0.4)/H*smooth((t-LV.from)/0.14)))*H);}c.stroke();}}
    if(m===0){// weathering: a little grime on the belly behind the gear, and soot on the tail cone behind the engines
      const gb=c.createLinearGradient(0,0.38*H,0,0.5*H);gb.addColorStop(0,'rgba(70,64,56,0)');gb.addColorStop(1,'rgba(70,64,56,.10)');c.fillStyle=gb;
      c.fillRect(U(G.nose-sp.mainX),0.38*H,W,0.12*H);c.save();c.scale(1,-1);c.translate(0,-H);c.fillRect(U(G.nose-sp.mainX),0.38*H,W,0.12*H);c.restore();
      const gs=c.createLinearGradient(U(L-G.tailL*0.55),0,W,0);gs.addColorStop(0,'rgba(60,55,50,0)');gs.addColorStop(1,'rgba(60,55,50,.12)');c.fillStyle=gs;c.fillRect(U(L-G.tailL*0.55),0,W,H);}
    // panel lines: frames round the body, laps along it, and rivet rows (height map only)
    const line=(x0,y0,x1,y1)=>{c.beginPath();c.moveTo(x0,y0);c.lineTo(x1,y1);c.stroke();};
    c.strokeStyle=K('rgba(30,36,42,.10)',120,8,70);c.lineWidth=1.3*k;
    const frames=[nL*0.3,nL*1.02];for(let d=nL+2.2;d<L-G.tailL;d+=2.4)frames.push(d);frames.push(L-G.tailL,L-G.tailL*0.5,L-G.tailL*0.12);
    for(const d of frames)line(U(d),0,U(d),H);
    for(const side of sides)for(const dv of [-0.085,0.07,0.16])line(U(nL),sv(side,dv),U(L-G.tailL*0.5),sv(side,dv));
    if(m===2&&q===2){c.fillStyle='rgb(100,100,100)';for(const d of frames)for(let y=3;y<H;y+=7*k){c.fillRect(U(d)+3*k,y,1.2*k,1.2*k);c.fillRect(U(d)-4*k,y,1.2*k,1.2*k);}}
    // belly: nose and main gear doors, and an avionics hatch
    c.strokeStyle=K('rgba(30,36,42,.18)',130,8,55);c.lineWidth=1.6*k;
    const dn=X0-sp.noseX;rrect(c,U(dn-0.35),0.5*H,U(1.6),A(0.62,dn),3*k);c.stroke();line(U(dn-1.15),0.5*H,U(dn+0.45),0.5*H);
    const dm=X0-sp.mainX;for(const s of [-1,1]){rrect(c,U(dm+0.2),(0.5+s*A(0.62,dm)/H)*H,U(1.7),A(0.8,dm),4*k);c.stroke();}
    rrect(c,U(nL*0.75),0.5*H,U(0.6),A(0.45,nL*0.75),2*k);c.stroke();
    // baggage door, aft on the left
    const db=L-G.tailL-0.6;rrect(c,U(db),sv(0.75,-0.035),U(0.9),A(0.85,db),5*k);c.stroke();c.fillStyle=K('rgba(30,36,42,.3)',130,8,60);c.fillRect(U(db)-U(0.1),sv(0.75,-0.035)+A(0.3,db),U(0.2),A(0.05,db));
    // cabin windows: a recessed seal round each glass
    const WN=G.win,pitch=(WN.to-WN.from)/(WN.n-1);
    let exit=0;{let best=1e9;for(let i=0;i<WN.n;i++){const dd=Math.abs((X0-(WN.from+i*pitch))-xWing+1.2);if(dd<best){best=dd;exit=i;}}}
    for(const side of sides)for(let i=0;i<WN.n;i++){const d=WN.from+i*pitch,px=U(d),vy=sv(side,WN.v||0.03),rw=U(WN.w)/2,rh=A(WN.h,d)/2;
      if(side===0.25&&i===exit){c.strokeStyle=K('rgba(30,36,42,.22)',130,8,50);c.lineWidth=1.6*k;rrect(c,px,vy+A(0.12,d),U(0.56),A(0.96,d),12*k);c.stroke();}
      c.fillStyle=K('#9aa1a6',120,0,118);c.beginPath();c.ellipse(px,vy,rw*1.22,rh*1.18,0,0,7);c.fill();
      c.fillStyle=K('#4c545a',150,0,106);c.beginPath();c.ellipse(px,vy,rw*1.08,rh*1.06,0,0,7);c.fill();
      if(m===0){const gr=c.createLinearGradient(px,vy-rh,px+rw*0.4,vy+rh);gr.addColorStop(0,'#41525f');gr.addColorStop(0.45,'#111a22');gr.addColorStop(1,'#202c36');c.fillStyle=gr;}else c.fillStyle=K('',8,0,110);
      c.beginPath();c.ellipse(px,vy,rw,rh,0,0,7);c.fill();}
    // the airstair door forward on the left: seam, hinge line and handle
    for(const dd of G.doors||[]){const d=dd*L,px=U(d),vy=sv(0.75,0.0);c.strokeStyle=K('rgba(30,36,42,.25)',130,8,45);c.lineWidth=1.8*k;rrect(c,px,vy+A(0.08,d),U(0.92),A(1.78,d),10*k);c.stroke();
      c.fillStyle=K('#a7adb2',60,200,150);c.fillRect(px+U(0.28),vy+A(0.1,d),U(0.16),A(0.06,d));}
    // flight deck glazing, in (distance from the nose as a fraction of the nose length, angle from the crown)
    const ws=G.ws||[0.42,0.84,0.34],b0=ws[0],b1=ws[1];
    const CP=G.cpw||[[[b0+0.01,0.014],[b1-0.07,0.016],[b1-0.045,0.095],[b0+0.055,0.122]],[[b0+0.075,0.136],[b1-0.035,0.108],[b1+0.11,0.122],[b1+0.09,0.19],[b0+0.15,0.205]]];
    for(const side of sides)for(const pane of CP){const pts=pane.map(([t,a])=>[U(t*nL),(side<0.5?side-(0.25-a):side+(0.25-a))*H]);
      c.beginPath();for(const p of pts)c.lineTo(p[0],p[1]);c.closePath();
      if(m===0){const gr=c.createLinearGradient(pts[0][0],0,pts[2][0],0);gr.addColorStop(0,'#0c141b');gr.addColorStop(0.6,'#1c2833');gr.addColorStop(1,'#33434f');c.fillStyle=gr;}else c.fillStyle=K('',6,0,100);c.fill();
      c.strokeStyle=K('#3d454b',150,0,45);c.lineWidth=3*k;c.stroke();}
    // static ports behind the flight deck
    for(const side of sides){c.fillStyle=K('#b9bfc4',60,220,110);c.beginPath();c.arc(U(nL*1.18),sv(side,-0.05),2.4*k,0,7);c.fill();}
  },2.4);}

/* ---- lifting surfaces ---- */
// maps for a wing or tailplane drawn in plan view: u from the root leading edge aft, v from the root outboard
function hdPlanMaps(o){const q=HDQ(),W=[512,1024,2048][q],H=W/2,sx=W/(o.xmax-o.xmin),sz=H/o.b,X=x=>(o.xmax-x)*sx,Z=z=>z*sz;
  const span=(z0,z1,f0,f1,n=12)=>{const a=[];for(let i=0;i<=n;i++){const z=lerp(z0,z1,i/n);a.push([o.LE(z)-f0*o.C(z),z]);}for(let i=n;i>=0;i--){const z=lerp(z0,z1,i/n);a.push([o.LE(z)-f1*o.C(z),z]);}return a;};
  return hdMaps(W,H,(c,m)=>{const k=W/1024,poly=pts=>{c.beginPath();for(const [x,z] of pts)c.lineTo(X(x),Z(z));c.closePath();};
    c.fillStyle=hdK(m,o.base,90,30,128);c.fillRect(0,0,W,H);
    if(o.le){c.fillStyle=hdK(m,'#cdd2d6',48,240,128);poly(span(0,o.b*1.05,-0.08,o.le));c.fill();} // polished leading edge (bleed-air anti-icing)
    c.lineWidth=2*k;c.strokeStyle=hdK(m,'rgba(30,36,42,.28)',140,30,45);
    for(const [z0,z1] of o.flaps||[]){poly(span(z0,z1,0.745,1.03));c.stroke();}
    for(const [z0,z1,f] of o.ail||[]){poly(span(z0,z1,f||0.74,1.03));c.stroke();poly(span(lerp(z0,z1,0.15),lerp(z0,z1,0.4),0.9,1.03,3));c.stroke();}
    for(const [z0,z1,n] of o.spoil||[])for(let i=0;i<n;i++){poly(span(lerp(z0,z1,i/n)+0.04,lerp(z0,z1,(i+1)/n)-0.04,0.56,0.72,3));c.stroke();}
    if(o.slats){for(let i=0;i<o.slats;i++){poly(span(lerp(o.b*0.1,o.b*0.97,i/o.slats)+0.03,lerp(o.b*0.1,o.b*0.97,(i+1)/o.slats)-0.03,-0.08,0.14,4));c.stroke();}}
    c.lineWidth=1.4*k;c.strokeStyle=hdK(m,'rgba(30,36,42,.18)',130,30,70);
    for(let i=0;i<(o.panels||0);i++){const z=lerp(o.b*0.15,o.b*0.82,i/Math.max(1,o.panels-1)),x=o.LE(z)-0.4*o.C(z);c.beginPath();c.ellipse(X(x),Z(z),0.17*sx,0.09*sz,0,0,7);c.stroke();}
    if(o.fuel){const z=o.b*0.72,x=o.LE(z)-0.45*o.C(z);c.fillStyle=hdK(m,'#a3aab0',50,220,100);c.beginPath();c.ellipse(X(x),Z(z),0.07*sx,0.07*sz,0,0,7);c.fill();}
  },1.8);}

/* ---- engines ---- */
// spinner with the white swirl that shows ground crews the fan is turning
let HD_SPIN=null;
function hdSpinTex(){return HD_SPIN||(HD_SPIN=hdTex(hdCanvas(128,128,(c,w,h)=>{c.fillStyle='#2c3034';c.fillRect(0,0,w,h);c.strokeStyle='#e9eaea';c.lineWidth=w*0.07;c.beginPath();for(let i=0;i<=24;i++){const v=i/24;c.lineTo((0.1+v*0.45)*w,v*h);}c.stroke();})));}
function hdCowlMaps(col){return hdCached('cowl'+col,()=>{const q=HDQ(),W=[256,512,1024][q],H=W/2;return hdMaps(W,H,(c,m)=>{const k=W/512;
  c.fillStyle=hdK(m,col,62,8,128);c.fillRect(0,0,W,H);
  if(m===0){const g=c.createLinearGradient(0,H*0.78,0,H);g.addColorStop(0,'rgba(70,62,52,0)');g.addColorStop(1,'rgba(70,62,52,.4)');c.fillStyle=g;c.fillRect(0,H*0.78,W,H*0.22);}
  c.strokeStyle=hdK(m,'rgba(30,36,42,.22)',140,8,45);c.lineWidth=2*k;
  for(const v of [0.36,0.66]){c.beginPath();c.moveTo(0,v*H);c.lineTo(W,v*H);c.stroke();}
  for(const u of [0.004,0.5]){c.beginPath();c.moveTo(u*W,0.02*H);c.lineTo(u*W,0.66*H);c.stroke();}
  c.fillStyle=hdK(m,'rgba(30,36,42,.35)',140,8,70);for(let i=0;i<4;i++)c.fillRect(0.475*W,(0.08+i*0.14)*H,0.05*W,0.025*H);},1.6);});}
function hdFanGeo(n,r0,r1,ch){const pos=[],idx=[],K=4;
  for(let b=0;b<n;b++){const a0=b/n*Math.PI*2,base=pos.length/3;
    for(let k=0;k<=K;k++){const r=lerp(r0,r1,k/K),tw=lerp(1.05,0.5,k/K),c=ch*lerp(0.75,1.2,k/K);
      for(const s of [-0.5,0.5]){const a=a0+s*c*Math.cos(tw)/r;pos.push(s*c*Math.sin(tw),Math.cos(a)*r,Math.sin(a)*r);}}
    for(let k=0;k<K;k++){const p=base+k*2;idx.push(p,p+2,p+1,p+1,p+2,p+3);}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();return g;}
// a nacelle, front at x=0, pointing forward along +x; returns the group, and the fan to spin
function hdNacelle(e,M,intake){const d=e.d,L=e.len,g=new THREE.Group(),seg=[18,32,48][HDQ()],P=a=>a.map(([r,x])=>[r*d,x*L]);
  const add=(geo,m)=>{const me=new THREE.Mesh(geo,m);me.castShadow=true;g.add(me);return me;};
  const nl=e.lobes||0,cowl=P([[0.48,-0.035],[0.496,-0.1],[0.5,-0.24],[0.497,-0.44],[0.48,-0.64],[0.447,-0.81],[0.414,-0.93],[0.398,-0.985]]);
  add(hdLathe(P([[0.37,-0.3],[0.39,-0.16],[0.4,-0.06],[0.415,-0.015],[0.44,0],[0.465,-0.008],[0.48,-0.035]]),seg),M.lip);
  if(!intake){add(hdLathe(cowl,seg,nl?(i,a)=>1+(i>=cowl.length-2?0.014*Math.cos(a*nl)*(i-cowl.length+3)/2:0):null),M.cowl).material=M.cowl;
  add(hdLathe(P([[0.398,-0.985],[0.37,-0.94],[0.33,-0.86]]),seg),M.duct);
  add(hdLathe(P([[0.3,-0.86],[0.295,-0.97],[0.275,-1.03],[0.262,-1.05]]),seg),M.hot);
  add(hdLathe(P([[0.0,-0.88],[0.22,-0.9],[0.215,-0.97],[0.17,-1.04],[0.08,-1.09],[0.0,-1.1]]),seg),M.hot);}
  const back=new THREE.Mesh(new THREE.CircleGeometry(0.41*d,seg),M.dark);back.rotation.y=Math.PI/2;back.position.x=-0.3*L;g.add(back);
  const fan=new THREE.Group();fan.position.x=-0.2*L;g.add(fan);
  const blades=new THREE.Mesh(hdFanGeo(e.blades||22,0.12*d,0.385*d,0.085*d),M.fan);fan.add(blades);
  const sp=new THREE.Mesh(hdLathe(P([[0,0.085],[0.04,0.07],[0.085,0.035],[0.115,0],[0.125,-0.04]]),seg),M.spin);fan.add(sp);
  return{g,fan};}

/* ---- wheels ---- */
// a tyre with a rounded shoulder, the wheel hub and its cap; the axle runs along z
function hdWheel(parent,x,y,z,r,w,M){const q=HDQ(),tl=[[0.6*r,0.5*w],[0.86*r,0.5*w],[0.96*r,0.43*w],[r,0.24*w],[r,-0.24*w],[0.96*r,-0.43*w],[0.86*r,-0.5*w],[0.6*r,-0.5*w]];
  const ty=new THREE.Mesh(hdLathe(tl,[14,20,28][q]),M.tyre);ty.rotation.y=Math.PI/2;ty.position.set(x,y,z);ty.castShadow=true;parent.add(ty);
  const hb=new THREE.Mesh(new THREE.CylinderGeometry(r*0.6,r*0.6,w*0.86,[12,16,20][q]),M.hub);hb.rotation.x=Math.PI/2;hb.position.set(x,y,z);parent.add(hb);
  const cap=new THREE.Mesh(new THREE.CylinderGeometry(r*0.22,r*0.26,w*0.96,10),M.cap);cap.rotation.x=Math.PI/2;cap.position.set(x,y,z);parent.add(cap);}

/* ---- the builder ---- */
function buildJetHD(sp){
  const S=shared(),G=sp.geo,W=G.wing,q=HDQ(),LV=sp.livery,X0=G.nose,L=sp.len,x1=X0-L,RH=G.H/2,DS=THREE.DoubleSide;
  const g=new THREE.Group();const parts={props:[],flaps:[],gear:[],swing:[],ab:[],lights:{},discs:[],blades:[],spoilers:[],rev:[]};
  const add=(geo,m,parent,rs)=>{const me=new THREE.Mesh(geo,m);me.castShadow=true;me.receiveShadow=!!rs;(parent||g).add(me);return me;};
  // the wing planform, placed as in the airliner builder so the centre of lift is where the flight model expects it
  const tanLE=Math.tan(W.LE*D2R),dih=Math.sin(W.dih*D2R),zk=W.r0+(W.b-W.r0)*W.zk;
  const mac=(W.cr+W.ck*1.2+W.ct)/3.2,zm=W.r0+(W.b-W.r0)*0.38;W.x0=0.6+0.25*mac+(zm-W.r0)*tanLE;
  const LEx=z=>W.x0-(z-W.r0)*tanLE,Wy=z=>W.y+(z-W.r0)*dih,chordAt=z=>z<=zk?lerp(W.cr,W.ck,clamp((z-W.r0)/(zk-W.r0),0,1)):lerp(W.ck,W.ct,(z-zk)/(W.b-zk));
  const tR=z=>W.t*(z<zk?1:lerp(1,0.78,(z-zk)/(W.b-zk)));
  G.fair={x0:LEx(0)+0.6,x1:LEx(0)-W.cr*1.12,ramp:1.8,h:RH*0.09,sq:1.2};
  const P=hdProfile(sp);
  // materials: clear-coated paint on the body, wings and nacelles; chrome, rubber, glass and hot metal elsewhere
  const pm=o=>q>0?new THREE.MeshPhysicalMaterial(Object.assign({clearcoat:1,clearcoatRoughness:0.06},o)):new THREE.MeshStandardMaterial(o);
  const mapped=(T,o)=>pm(Object.assign({color:'#ffffff',map:T.map,roughnessMap:T.orm,metalnessMap:T.orm,normalMap:T.nrm||null,normalScale:new THREE.Vector2(0.8,0.8),roughness:1,metalness:1},o||{}));
  const base=LV?LV.base:'#f5f6f7',accent=LV?LV.sweep:'#16294a';
  const bodyM=mapped(hdCached('body'+sp.id,()=>hdBodyMaps(sp,P,LEx(0))));
  const paintM=pm({color:base,roughness:0.3,metalness:0.05}),accentM=pm({color:accent,roughness:0.3,metalness:0.1});
  paintM.color.convertSRGBToLinear();accentM.color.convertSRGBToLinear(); // match the painted body, whose colours come through an sRGB texture
  const chrome=stdMat('#eef1f3',{metalness:1,roughness:0.07}),bright=stdMat('#d3d8dc',{metalness:1,roughness:0.16}),strutM=stdMat('#d8dbde',{metalness:0.3,roughness:0.42});
  const darkM=stdMat('#1d2125',{metalness:0.3,roughness:0.55,side:DS}),tyreM=stdMat('#161718',{metalness:0,roughness:0.86,side:DS}),hubM=stdMat('#bfc4c8',{metalness:0.85,roughness:0.28,side:DS});
  const hotM=stdMat('#5a534c',{metalness:0.7,roughness:0.55}),fanM=stdMat('#8f969c',{metalness:0.9,roughness:0.3,side:DS}),spinM=stdMat('#ffffff',{map:hdSpinTex(),metalness:0.4,roughness:0.35});
  const blackM=stdMat('#202326',{metalness:0.1,roughness:0.6});

  // fuselage, and the APU exhaust (or the Falcon's centre engine nozzle) at the end of the tail cone
  add(hdBodyGeo(sp,P),bodyM,g,true);let hump=null;const tri=G.eng.some(e=>e.centre);
  {const s=P(x1+0.001),r=Math.min(s.hw,(s.hu+s.hl)/2)*0.92;const apu=add(hdLathe(tri?[[r*1.04,x1+0.05],[r*0.98,x1-0.25],[r*0.9,x1-0.3]]:[[r,x1+0.05],[r*0.97,x1-0.12],[r*0.8,x1-0.14]],[12,18,24][q]),hotM);
    if(tri){const pl=add(hdLathe([[0,x1],[r*0.6,x1-0.05],[r*0.5,x1-0.35],[0,x1-0.6]],[10,14,18][q]),hotM);pl.position.y=s.c;}const cap=new THREE.Mesh(new THREE.CircleGeometry(r*0.8,16),darkM);cap.rotation.y=-Math.PI/2;cap.position.set(x1-0.1,s.c,0);g.add(cap);apu.position.y=s.c;}

  // wings: right side built once, the left is its mirror image
  const flapZ0=W.r0+0.12,flapZ1=W.r0+(W.b-W.r0)*0.68,tipZ=W.b,CUT=0.75;
  const flapPanels=zk>flapZ0+0.4&&zk<flapZ1-0.4?[[flapZ0,zk-0.01],[zk+0.01,flapZ1]]:[[flapZ0,flapZ1]];
  const xmax=LEx(0)+0.2,xmin=Math.min(LEx(0)-W.cr*1.05,LEx(tipZ)-chordAt(tipZ))-0.2;
  const wingT=hdCached('wing'+sp.id,()=>hdPlanMaps({LE:LEx,C:chordAt,b:tipZ,xmin,xmax,base:'#e3e6e9',le:0.05,flaps:flapPanels,ail:[[flapZ1+0.05,tipZ*0.97]],spoil:flapPanels.map(([a,b])=>[a,b,2]),panels:6,fuel:true,slats:G.slats||0}));
  const wingM=mapped(wingT,{clearcoat:0.5}),uvW=(i,j,p)=>[(xmax-p[0])/(xmax-xmin),1-p[2]/tipZ];
  const sec=(z,cut)=>({le:[LEx(z),Wy(z),z],c:(z===0?W.cr*1.05:chordAt(z))*(cut?CUT:1),t:tR(z)/(cut?CUT:1),up:[0,1,0]});
  const zc=[];for(let i=0;i<=6;i++)zc.push(lerp(flapZ0,flapZ1,i/6));if(zk>flapZ0&&zk<flapZ1)zc.push(zk);zc.sort((a,b)=>a-b);
  const secs=[sec(0),sec(W.r0*0.6),sec(W.r0),sec(flapZ0-0.003)].concat(zc.map(z=>sec(z,true)),[sec(flapZ1+0.003)]);
  for(let i=1;i<=8;i++)secs.push(sec(lerp(flapZ1,tipZ,i/8)));
  const nW=secs.length,tc=chordAt(tipZ),tx=LEx(tipZ),ty=Wy(tipZ);
  if(W.tip==='winglet'){// blended winglet: a tight radius, then a swept, canted blade
    const h=W.tipH,rb=Math.min(0.45,h*0.28),th1=(W.cant||78)*D2R,nA=[3,5,6][q],sw=Math.tan((W.wlSweep||52)*D2R);
    for(let i=1;i<=nA;i++){const th=th1*i/nA;secs.push({le:[tx-rb*Math.sin(th)*0.5,ty+rb*(1-Math.cos(th)),tipZ+rb*Math.sin(th)],c:tc*lerp(1,0.86,i/nA),t:tR(tipZ),up:[0,Math.cos(th),-Math.sin(th)]});}
    const l=secs[secs.length-1],hr=h-rb;
    for(const f of [0.5,1])secs.push({le:[l.le[0]-f*hr*sw,l.le[1]+f*hr*Math.sin(th1),l.le[2]+f*hr*Math.cos(th1)],c:lerp(l.c,tc*0.36,f),t:lerp(tR(tipZ),0.08,f),up:l.up});}
  secs.push(hdEnd(secs[secs.length-1]));
  const wingGeo=hdLoft(secs,uvW),fpr=([6,9,13][q]*2)*6;wingGeo.addGroup(0,(nW-1)*fpr,0);wingGeo.addGroup((nW-1)*fpr,(secs.length-nW)*fpr,1);
  const wingletM=pm({color:base,roughness:0.3,metalness:0.05});wingletM.color.convertSRGBToLinear();
  for(const s of [1,-1]){const side=new THREE.Group();side.scale.z=s;g.add(side);add(wingGeo,[wingM,wingletM],side,true);
    // flaps: hinged at their leading edge, sliding aft and down as they lower
    for(const [za,zb] of flapPanels){const fs=[];for(let i=0;i<=4;i++){const z=lerp(za,zb,i/4),c=chordAt(z),t=tR(z);fs.push({le:[LEx(z)-0.7*c,Wy(z)+0.035*t*c,z],c:0.31*c,t:Math.min(0.2,t*1.6),up:[0,1,0]});}
      const geo=hdLoft([hdEnd(fs[0])].concat(fs,[hdEnd(fs[4])]),uvW),a=fs[0].le,b=fs[4].le,th=Math.atan2(b[0]-a[0],b[2]-a[2]);geo.translate(-a[0],-a[1],-a[2]);geo.rotateY(-th);
      const hinge=new THREE.Group();hinge.rotation.order='YXZ';hinge.position.set(...a);hinge.rotation.y=th;side.add(hinge);add(geo,wingM,hinge);
      hinge.userData={x0:a[0],y0:a[1],slide:0.14*chordAt(za),drop:0.05*chordAt(za)};parts.flaps.push(hinge);
      // two spoiler panels ahead of each flap, shown only when raised
      for(let k=0;k<2;k++){const z0=lerp(za,zb,k/2)+0.05,z1=lerp(za,zb,(k+1)/2)-0.05,ps=[z0,z1].map(z=>{const c=chordAt(z)*CUT,t=tR(z)/CUT;return{le:[LEx(z)-0.56*chordAt(z),Wy(z)+hdFoilUp(0.56/CUT,t)*c-0.004,z],c:0.17*chordAt(z),t:0.05,up:[0,1,0]};});
        const sg=hdLoft([hdEnd(ps[0])].concat(ps,[hdEnd(ps[1])]),uvW),pa=ps[0].le,pth=Math.atan2(ps[1].le[0]-pa[0],ps[1].le[2]-pa[2]);sg.translate(-pa[0],-pa[1],-pa[2]);sg.rotateY(-pth);
        const sh=new THREE.Group();sh.rotation.order='YXZ';sh.position.set(...pa);sh.rotation.y=pth;sh.userData.hide=true;sh.visible=false;side.add(sh);add(sg,wingM,sh);parts.spoilers.push(sh);}}
    // static wicks on the trailing edge near the tip
    for(const f of [0.8,0.88,0.96]){const z=tipZ*f,w=new THREE.Mesh(new THREE.CylinderGeometry(0.006,0.008,0.17,4),blackM);w.rotation.z=Math.PI/2+0.15;w.position.set(LEx(z)-chordAt(z)-0.07,Wy(z),z);side.add(w);}
    // flap track fairings under the trailing edge; they ride down with the flaps
    side.updateMatrixWorld(true);
    for(const z of [flapZ0+0.5,zk,lerp(zk,flapZ1,0.55)]){const c=chordAt(z),ft=new THREE.Mesh(new THREE.SphereGeometry(1,[8,12,16][q],8),paintM);ft.scale.set(c*0.26,c*0.04,0.07);ft.position.set(LEx(z)-c*0.97,Wy(z)-tR(z)*c*0.3-0.02,z);ft.castShadow=true;side.add(ft);
      const hi=flapPanels.findIndex(([a,b])=>z>=a-0.05&&z<=b+0.05);if(hi>=0)parts.flaps[parts.flaps.length-flapPanels.length+hi].attach(ft);}}

  // engines on the rear fuselage on stub pylons; the Falcon's third engine sits in the tail, fed by an S-duct
  const cowlM=mapped(hdCowlMaps(LV&&LV.nacelle||base),{clearcoat:1});
  const NM={lip:bright,cowl:cowlM,duct:darkM,hot:hotM,dark:blackM,fan:fanM,spin:spinM};
  for(const e of G.eng){if(!e.aft)continue;for(const s of e.centre?[0]:[1,-1]){const cz=e.z*s,front=e.x+e.len/2;
      const N=hdNacelle(e,NM,e.centre);N.g.position.set(front,e.centre?P(front).top-0.05:e.y,cz);g.add(N.g);parts.props.push({g:N.fan,dir:1});
      parts.exhaust=(parts.exhaust||[]).concat([e.centre?[x1-0.2,P(x1+0.01).c,0]:[e.x-e.len/2,e.y,cz]]);
      if(e.centre){// the S-duct intake: a hump from the intake lip back into the fin root; the engine exhausts at the tail end
        const yc=P(front).top-0.05,d=e.d;hump={yc,top:yc+0.52*d};
        const h=add(hdLathe([[0.47*d,front-0.03],[0.52*d,front-0.35],[0.53*d,front-1.4],[0.47*d,front-2.6],[0.3*d,front-3.6],[0,front-4.3]],[16,28,40][q]),paintM,g,true);h.position.y=yc;h.scale.z=0.92;}}
    if(!e.centre){const zr=P(e.x).hw*0.7,zt=Math.abs(e.z)-e.d*0.3,ps=[zr,lerp(zr,zt,0.5),zt].map((z,i)=>({le:[e.x+e.len*lerp(0.25,0.12,i/2),e.y-0.02,z],c:e.len*lerp(0.68,0.5,i/2),t:lerp(0.15,0.12,i/2),up:[0,1,0]}));
      const pg=hdLoft(ps,null);for(const s of [1,-1]){const m=add(pg,paintM,g,true);m.scale.z=s;}}}

  // fin with a dorsal fillet, and the tailplane on top in a bullet fairing (or part-way up, as on the Falcon)
  const F=G.fin,ts=Math.tan(F.sweep*D2R),finX=x1+F.cr*0.95+0.6,finY=RH*0.72,yr=P(finX).top-0.12,yt=finY+F.h;
  const finAt=y=>{const f=clamp((y-yr)/(yt-yr),0,1);return[finX-(y-yr)*ts,lerp(F.cr*1.05,F.ct,f)];};
  const fsecs=hump?[{le:[finX+0.3,yr-0.15,0],c:F.cr*1.1,t:0.1,up:[0,0,1]}]:[{le:[finX+F.cr*0.65,yr-0.15,0],c:F.cr*1.6,t:0.05,up:[0,0,1]},{le:[finX+F.cr*0.2,yr+0.22,0],c:F.cr*1.22,t:0.08,up:[0,0,1]}];
  for(const f of [0.12,0.4,0.7,1]){const y=lerp(yr,yt,f),[le,c]=finAt(y);fsecs.push({le:[le,y,0],c,t:lerp(0.11,0.1,f),up:[0,0,1]});}
  fsecs.push(hdEnd(fsecs[fsecs.length-1]));
  let bx0=1e9,bx1=-1e9;for(const s of fsecs){bx0=Math.min(bx0,s.le[0]-s.c);bx1=Math.max(bx1,s.le[0]);}const bb={x0:bx0,x1:bx1,y0:yr-0.15,y1:yt};
  const tailT=hdCached('tail'+sp.id,()=>hdTailMaps(sp,bb,finAt,yr,yt));
  add(hdLoft(fsecs,(i,j,p)=>[(p[0]-bb.x0)/(bb.x1-bb.x0),(p[1]-bb.y0)/(bb.y1-bb.y0)],true),mapped(tailT),g,true);
  for(const f of [0.55,0.8]){const y=lerp(yr,yt,f),[le,c]=finAt(y),w=new THREE.Mesh(new THREE.CylinderGeometry(0.006,0.008,0.16,4),blackM);w.rotation.z=Math.PI/2+0.2;w.position.set(le-c-0.07,y,0);g.add(w);}
  const T=G.stab,of=T.onFin||0,sy=lerp(yr,yt,Math.min(of,1))+(of>=1?0.05:0),[sle,sc]=finAt(sy),rx=sle-Math.max(0,sc-T.cr)*0.35,tsS=Math.tan(T.sweep*D2R);
  const sLE=z=>rx-z*tsS,sC=z=>lerp(T.cr,T.ct,z/T.b),sY=z=>sy+z*Math.sin(T.dih*D2R);
  const sxmax=rx+0.1,sxmin=Math.min(rx-T.cr,sLE(T.b)-T.ct)-0.1;
  const stabT=hdCached('stab'+sp.id,()=>hdPlanMaps({LE:sLE,C:sC,b:T.b,xmin:sxmin,xmax:sxmax,base:'#e3e6e9',le:0.1,ail:[[T.b*0.06,T.b*0.97,0.68]]}));
  const ssecs=[0,0.25,0.6,1].map(f=>({le:[sLE(T.b*f),sY(T.b*f),T.b*f],c:sC(T.b*f),t:lerp(0.1,0.085,f),up:[0,1,0]}));ssecs.push(hdEnd(ssecs[3]));
  const stabG=hdLoft(ssecs,(i,j,p)=>[(sxmax-p[0])/(sxmax-sxmin),1-p[2]/T.b]),stabM=mapped(stabT,{clearcoat:0.5});
  for(const s of [1,-1]){const m=add(stabG,stabM,g,true);m.scale.z=s;
    for(const f of [0.75,0.95]){const z=T.b*f,w=new THREE.Mesh(new THREE.CylinderGeometry(0.006,0.008,0.15,4),blackM);w.rotation.z=Math.PI/2+0.15;w.position.set(sLE(z)-sC(z)-0.06,sY(z),z*s);g.add(w);}}
  if(of>=1){const r=Math.max(0.15,F.ct*0.075),bl=add(hdLathe([[0,rx+0.5],[r*0.6,rx+0.3],[r,rx-0.1],[r,rx-T.cr*0.8],[r*0.55,rx-T.cr*1.05],[0,rx-T.cr*1.15]],[12,18,24][q]),accentM);bl.position.y=sy-0.02;}

  // landing gear: trailing-link mains with twin wheels, a nose leg with twin wheels; doors ride on the legs
  const gearAll=new THREE.Group();g.add(gearAll);const gh=sp.gearH;
  const WM={tyre:tyreM,hub:hubM,cap:chrome},wheel=(leg,x,y,z,r,w)=>hdWheel(leg,x,y,z,r,w,WM);
  const cyl=(leg,r0,r1,ya,yb,x,m,z=0)=>{const me=new THREE.Mesh(new THREE.CylinderGeometry(r0,r1,Math.abs(ya-yb),[8,10,14][q]),m);me.position.set(x,(ya+yb)/2,z);me.castShadow=true;leg.add(me);return me;};
  const bar=(leg,a,b,w,m)=>{const dx=b[0]-a[0],dy=b[1]-a[1],me=new THREE.Mesh(new THREE.BoxGeometry(Math.hypot(dx,dy),w,w),m);me.position.set((a[0]+b[0])/2,(a[1]+b[1])/2,a[2]||0);me.rotation.z=Math.atan2(dy,dx);me.castShadow=true;leg.add(me);};
  const mkGear=(x,z,lay,r,topY,nose)=>{const k=r/0.45,leg=new THREE.Group();leg.position.set(x,0,z);gearAll.add(leg);const yA=-gh+r,trail=nose?0:0.34*k,xs=trail,yP=yA+0.22*k;
    cyl(leg,0.1*k,0.1*k,topY,lerp(yP,topY,0.45),xs,strutM);cyl(leg,0.065*k,0.065*k,lerp(yP,topY,0.5),yP,xs,chrome);
    // torque links on the front of the oleo
    const ym=lerp(yP,topY,0.47);bar(leg,[xs+0.02,ym+0.05],[xs+0.16*k,ym-0.12*k],0.035*k,strutM);bar(leg,[xs+0.16*k,ym-0.12*k],[xs+0.02,yP+0.06],0.035*k,strutM);
    const w=r*0.62,side=lay==='1'?[0]:[-(r*0.7+0.05),r*0.7+0.05];
    if(trail)bar(leg,[xs,yP],[0,yA],0.09*k,strutM);
    const ax=new THREE.Mesh(new THREE.CylinderGeometry(0.045*k,0.045*k,Math.max(0.2,(side[side.length-1]-side[0])+w),8),strutM);ax.rotation.x=Math.PI/2;ax.position.set(0,yA,0);leg.add(ax);
    for(const sz of side)wheel(leg,0,yA,sz,r,w);
    if(nose){const tl=new THREE.Mesh(new THREE.CircleGeometry(0.05,10),new THREE.MeshBasicMaterial({color:'#fff6e0'}));tl.rotation.y=Math.PI/2;tl.position.set(0.11*k,lerp(yP,topY,0.6),0);leg.add(tl);
      for(const s of [-1,1]){const dh=Math.min(0.45,(topY-yP)*0.6),d=new THREE.Mesh(new THREE.BoxGeometry(0.75,dh,0.02),paintM);d.position.set(-0.05,topY-dh/2+0.05,s*0.26);d.castShadow=true;leg.add(d);}}
    else{const sd=Math.sign(z),d=new THREE.Mesh(new THREE.BoxGeometry(0.75*k,(topY-yP)*0.82,0.03),paintM);d.position.set(xs,lerp(yP,topY,0.52),sd*(0.13*k+0.03));d.castShadow=true;leg.add(d);}
    parts.gear.push({leg,up:Math.max(0,gh-r-0.8)});};
  for(const m of G.gear.mains)for(const s of [1,-1])mkGear(m.x,m.z*s,m.bogie,m.r,Math.min(Wy(m.z)-0.1,-RH*0.55),false);
  mkGear(sp.noseX,0,'2',G.gear.noseR,P(sp.noseX).bot+0.15,true);
  parts.gearAll=gearAll;

  // probes and antennas
  const dN=X0-G.noseL*0.48,sN=P(dN);
  for(const s of [1,-1]){const [py,pz]=hdRingPt(sN,Math.PI*0.66);const mast=new THREE.Mesh(new THREE.CylinderGeometry(0.012,0.02,0.14,6),chrome);mast.position.set(dN,py,pz*s+0.06*s);mast.rotation.x=Math.PI/2*s;g.add(mast);
    const pr=new THREE.Mesh(new THREE.CylinderGeometry(0.009,0.013,0.2,6),chrome);pr.rotation.z=Math.PI/2;pr.position.set(dN+0.05,py,pz*s+0.13*s);g.add(pr);
    const [ay,az]=hdRingPt(sN,Math.PI*0.36),aoa=new THREE.Mesh(new THREE.BoxGeometry(0.09,0.05,0.008),blackM);aoa.position.set(dN-0.35,ay,az*s+0.02*s);g.add(aoa);}
  const blade=(x,up,h,c)=>{const s0=P(x),y0=up?s0.top-0.02:s0.bot+0.02,d=up?1:-1;const ag=hdLoft([{le:[x,y0,0],c,t:0.12,up:[0,0,1]},{le:[x-h*0.6,y0+d*h,0],c:c*0.45,t:0.12,up:[0,0,1]},{le:[x-h*0.6,y0+d*h,0],c:c*0.45,t:0,up:[0,0,1]}],null,up,4);add(ag,up?paintM:blackM);};
  blade(X0-L*0.3,true,0.22,0.32);blade(X0-L*0.52,true,0.18,0.26);blade(X0-L*0.36,false,0.18,0.28);blade(X0-L*0.6,false,0.14,0.22);
  // satcom radome on the top of the fuselage, ahead of the fin
  {const xs=finX+F.cr*1.4,s=P(xs),r=add(hdLathe([[0,xs+0.7],[0.22,xs+0.3],[0.26,xs-0.3],[0,xs-0.75]],[10,16,20][q]),paintM);r.scale.y=0.38;r.position.y=s.top-0.02;}

  // lights: navigation (red left, green right), white tail, red beacons and white strobes
  const lm=c=>new THREE.MeshBasicMaterial({color:c});const lx=tx-0.05,lyy=ty+0.02;
  const lr=new THREE.Mesh(new THREE.SphereGeometry(0.07,8,6),lm('#ff3020')),lg=new THREE.Mesh(new THREE.SphereGeometry(0.07,8,6),lm('#30ff60'));
  lr.position.set(lx,lyy,-tipZ-0.04);lg.position.set(lx,lyy,tipZ+0.04);g.add(lr,lg);
  const lt=new THREE.Mesh(new THREE.SphereGeometry(0.07,8,6),lm('#ffffff'));lt.position.set(x1-0.05,P(x1+0.1).c+0.25,0);g.add(lt);
  const bc=new THREE.Mesh(new THREE.SphereGeometry(0.09,8,6),lm('#ff2a1a'));bc.position.set(of>=1?rx-T.cr*0.4:finX-F.h*ts,of>=1?sy+Math.max(0.15,F.ct*0.075)+0.02:yt+0.05,0);g.add(bc);
  const bc2=new THREE.Mesh(new THREE.SphereGeometry(0.09,8,6),lm('#ff2a1a'));bc2.position.set(-1.5,P(-1.5).bot-0.06-RH*0.09,0);g.add(bc2);
  const sl=new THREE.Mesh(new THREE.SphereGeometry(0.08,8,6),lm('#ffffff')),sr=sl.clone();sl.position.set(lx-0.2,lyy,-tipZ-0.05);sr.position.set(lx-0.2,lyy,tipZ+0.05);g.add(sl,sr);
  parts.lights={red:lr,green:lg,tail:lt,beacon:bc,beacon2:bc2,strobes:[sl,sr]};

  // contact points, exactly as for the airliner builder
  const st=airlinerStations(sp),gearPts=[];for(const m of G.gear.mains)for(const s of [1,-1])gearPts.push([m.x,-gh,m.z*s,'main']);gearPts.push([sp.noseX,-gh,0,'nose']);
  const body=[];for(const s of st)body.push([s[0],s[2],0,s[0]<sp.mainX-2?'tail':'belly']);
  for(const s of [1,-1])body.push([LEx(tipZ)-chordAt(tipZ)*0.5,Wy(tipZ),tipZ*s,'wing']);
  return{g,parts,pts:{gear:gearPts,body}};
}
// the fin's maps, projected from the side: the scheme's gradient and stripes, with the rudder and trim tab lines
function hdTailMaps(sp,bb,finAt,yr,yt){const LV=sp.livery,T=LV?LV.tail:{grad:['#16294a','#0a1428'],stripes:[['#ff7a2e',-0.07,0.14],['#14a7c7',0.11,0.045]]},q=HDQ(),W=[256,512,1024][q],H=W;
  const X=x=>(x-bb.x0)/(bb.x1-bb.x0)*W,Y=y=>(1-(y-bb.y0)/(bb.y1-bb.y0))*H;
  return hdMaps(W,H,(c,m)=>{const k=W/512;
    if(m===0){const g=c.createLinearGradient(0,0,W,H);g.addColorStop(0,T.grad[0]);g.addColorStop(1,T.grad[1]);c.fillStyle=g;c.fillRect(0,0,W,H);
      c.save();c.translate(W/2,H/2);c.rotate(-0.5);for(const [col,o,wd] of T.stripes){c.fillStyle=col;c.fillRect(-W,H*o,W*2,H*wd);}c.restore();}
    else{c.fillStyle=hdK(m,'',58,10,128);c.fillRect(0,0,W,H);}
    c.strokeStyle=hdK(m,'rgba(0,0,0,.25)',140,10,45);c.lineWidth=2*k;
    const hl=f=>{const y=lerp(yr+0.4,yt-0.3,f),[le,ch]=finAt(y);return[X(le-ch*0.7),Y(y)];};
    c.beginPath();for(let i=0;i<=8;i++)c.lineTo(...hl(i/8));c.stroke();
    const tab=f=>{const y=lerp(yr+0.4,yt-0.3,f),[le,ch]=finAt(y);return[X(le-ch*0.9),Y(y)];};
    c.beginPath();c.moveTo(...tab(0.05));c.lineTo(...tab(0.35));c.stroke();
  },1.6);}
