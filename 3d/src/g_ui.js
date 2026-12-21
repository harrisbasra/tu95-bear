
/* ---------- units ---------- */
// The game panel uses km/h and metres by default; "aviation units" switches it to knots and feet, as real cockpits use.
const spdText=kmh=>progress.units==='aviation'?`${Math.round(kmh/KT)} kt`:`${Math.round(kmh)} km/h`;
const altText=m=>progress.units==='aviation'?`${Math.round(m/FT/10)*10} ft`:`${Math.round(m)} m`;
/* ---------- screen ---------- */
const hud=$('#hud'),hx=hud.getContext('2d');
let W=0,H=0,DPR=1,PH=120,viewH=0,HUDC=false;const SAFE={t:0,r:0,b:0,l:0};
function readSafe(){const cs=getComputedStyle($('#safe-probe'));SAFE.t=parseFloat(cs.paddingTop)||0;SAFE.r=parseFloat(cs.paddingRight)||0;SAFE.b=parseFloat(cs.paddingBottom)||0;SAFE.l=parseFloat(cs.paddingLeft)||0;}
function resize(){readSafe();W=innerWidth;H=innerHeight;DPR=Math.min(devicePixelRatio||1,2);
  renderer.setPixelRatio(Math.min(DPR,qual().dpr));renderer.setSize(W,H,false);hud.width=Math.round(W*DPR);hud.height=Math.round(H*DPR);
  camera.aspect=W/H;camera.updateProjectionMatrix();LIGHT_U.scale.value=H*renderer.getPixelRatio()/(2*Math.tan(camera.fov*Math.PI/360));// phones (touch, short side up to 600 px) drop the instrument panel for a small readout on the left, so the view gets the screen; desktops and tablets keep the panel
  HUDC=(NATIVE||matchMedia('(pointer: coarse)').matches)&&Math.min(W,H)<=600;document.documentElement.classList.toggle('hudc',HUDC);
  PH=HUDC?SAFE.b:Math.round(clamp(H*0.2,96,140))+SAFE.b;viewH=H-PH;document.documentElement.style.setProperty('--panel-h',PH+'px');}
/* ---------- audio ---------- */
const AU={ac:null,on:progress.sound!==false,
  init(){if(this.ac){if(this.ac.state==='suspended')this.ac.resume();return;}const A=window.AudioContext||window.webkitAudioContext;if(!A)return;
    try{const ac=this.ac=new A();const master=this.master=ac.createGain();master.gain.value=this.on?0.5:0;master.connect(ac.destination);
      const nb=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate);const d=nb.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;this.nb=nb;
      const lp=ac.createBiquadFilter();lp.type='lowpass';lp.frequency.value=300;const am=ac.createGain();am.gain.value=0.7;const eg=ac.createGain();eg.gain.value=0;
      const mk=(type,f,v)=>{const o=ac.createOscillator();o.type=type;o.frequency.value=f;const g=ac.createGain();g.gain.value=v;o.connect(g).connect(lp);o.start();return o;};
      const o1=mk('sawtooth',46,0.5),o2=mk('sawtooth',70,0.32),o3=mk('triangle',93,0.22);lp.connect(am);am.connect(eg);eg.connect(master);
      const lfo=ac.createOscillator();lfo.frequency.value=8;const lg=ac.createGain();lg.gain.value=0.3;lfo.connect(lg).connect(am.gain);lfo.start();this.lg=lg;
      const ns=ac.createBufferSource();ns.buffer=nb;ns.loop=true;const bp=ac.createBiquadFilter();bp.type='bandpass';bp.frequency.value=700;bp.Q.value=0.5;const wg=ac.createGain();wg.gain.value=0;ns.connect(bp).connect(wg).connect(master);ns.start();
      const jn=ac.createBufferSource();jn.buffer=nb;jn.loop=true;const jf=ac.createBiquadFilter();jf.type='lowpass';jf.frequency.value=900;const jg=ac.createGain();jg.gain.value=0;jn.connect(jf).connect(jg).connect(master);jn.start();
      const wh=ac.createOscillator();wh.type='sine';wh.frequency.value=800;const whg=ac.createGain();whg.gain.value=0;wh.connect(whg).connect(master);wh.start();
      const so=ac.createOscillator();so.type='square';so.frequency.value=610;const sf=ac.createBiquadFilter();sf.type='lowpass';sf.frequency.value=1500;const sg=ac.createGain();sg.gain.value=0;so.connect(sf).connect(sg).connect(master);so.start();
      Object.assign(this,{o1,o2,o3,lp,eg,lfo,wg,bp,jf,jg,wh,whg,sg});}catch(e){this.ac=null;}},
  setOn(v){this.on=v;progress.sound=v;save();if(this.ac)this.master.gain.setTargetAtTime(v?0.5:0,this.ac.currentTime,0.05);},
  // bpf: a helicopter's blade-passing frequency at 100% rotor speed, for the rotor's chop over the turbine whine
  update(rpm,speed,warn,active,jet,ab,bpf){if(!this.ac)return;const t=this.ac.currentTime,f=36+rpm*36;
    this.o1.frequency.setTargetAtTime(f,t,0.25);this.o2.frequency.setTargetAtTime(f*1.52,t,0.25);this.o3.frequency.setTargetAtTime(f*2.03,t,0.25);this.lp.frequency.setTargetAtTime(200+rpm*950,t,0.25);this.lfo.frequency.setTargetAtTime(3+rpm*11,t,0.3);
    this.eg.gain.setTargetAtTime(active&&!jet?0.03+rpm*0.24:0,t,0.2);this.jg.gain.setTargetAtTime(active&&jet?0.04+rpm*0.32+ab*0.3:0,t,0.25);this.jf.frequency.setTargetAtTime(350+rpm*1500+ab*600,t,0.3);
    this.wh.frequency.setTargetAtTime(500+rpm*1900,t,0.4);this.whg.gain.setTargetAtTime(active&&jet?rpm*0.022:0,t,0.3);
    this.wg.gain.setTargetAtTime(active?clamp(speed/240,0,1)*0.16:0,t,0.3);this.bp.frequency.setTargetAtTime(300+speed*4,t,0.3);
    this.sg.gain.setTargetAtTime(active&&warn&&(Math.floor(t*5)%2===0)?0.045:0,t,0.01);
    if(bpf){this.lfo.frequency.setTargetAtTime(bpf*rpm,t,0.2);this.lg.gain.setTargetAtTime(0.65,t,0.3);this.eg.gain.setTargetAtTime(active?rpm*0.26:0,t,0.2);this.lp.frequency.setTargetAtTime(160+rpm*260,t,0.25);
      this.jg.gain.setTargetAtTime(active?rpm*0.08:0,t,0.25);this.whg.gain.setTargetAtTime(active?rpm*0.014:0,t,0.3);}else this.lg.gain.setTargetAtTime(0.3,t,0.3);},
  noise(dur,freq,vol,type){if(!this.ac)return;const ac=this.ac,t=ac.currentTime;const s=ac.createBufferSource();s.buffer=this.nb;const f=ac.createBiquadFilter();f.type=type||'lowpass';f.frequency.value=freq;const g=ac.createGain();g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(0.001,t+dur);s.connect(f).connect(g).connect(this.master);s.start(t,Math.random());s.stop(t+dur+0.05);},
  boom(){this.noise(2.6,260,1);},clunk(){this.noise(0.16,700,0.3,'bandpass');},
  blip(fq){if(!this.ac)return;const ac=this.ac,t=ac.currentTime;const o=ac.createOscillator();o.frequency.value=fq||880;const g=ac.createGain();g.gain.setValueAtTime(0.0001,t);g.gain.exponentialRampToValueAtTime(0.1,t+0.01);g.gain.exponentialRampToValueAtTime(0.0001,t+0.22);o.connect(g).connect(this.master);o.start(t);o.stop(t+0.25);}};
/* ---------- approach guidance ---------- */
function approach(g){
  const p=g.plane;let best=null;const ph=V().set(Math.sin(p.hdg),0,-Math.cos(p.hdg));
  for(const e of ENDS){const rx=p.pos.x-e.T.x,rz=p.pos.z-e.T.z;const along=-(rx*e.dx+rz*e.dz),lat=rx*(-e.dz)+rz*e.dx;
    if(along<-e.rw.len||along>30000)continue;if(Math.abs(lat)>Math.max(0,along)*0.4+600)continue;if(ph.x*e.dx+ph.z*e.dz<0.35)continue;
    const pref=g.M.dest===e.name?-5000:0;if(!best||along+pref<best.score){best={e,along,lat,score:along+pref};}}
  if(!best)return null;const gy=p.pos.y-p.spec.gearH;
  best.gs=Math.atan2(gy,Math.max(1,best.along+300))*R2D-3;best.loc=Math.atan2(best.lat,best.along+best.e.rw.len)*R2D;return best;}
// show each runway's centreline lights for the direction the camera is looking along it
function updateRunwayLights(g){if(!W3.cl||!W3.cl.length)return;const fx=Math.sin(g.plane.hdg),fz=-Math.cos(g.plane.hdg);for(const c of W3.cl)c.pts.visible=(fx*c.end.dx+fz*c.end.dz)>0;}
function updatePapi(g){const p=g.plane;for(const P of W3.papi){const e=P.end;const ax=e.T.x+e.dx*300,az=e.T.z+e.dz*300;const dist=(ax-p.pos.x)*e.dx+(az-p.pos.z)*e.dz;
  const ang=dist>0?Math.atan2(Math.max(0,p.pos.y-p.spec.gearH+2),dist)*R2D:0;let wn=0;for(const t of [2.5,2.83,3.17,3.5])if(ang>t)wn++;
  const ca=P.pts.geometry.attributes.color;for(let i=0;i<4;i++){const white=i>=4-wn;ca.setXYZ(i,1,white?1:0.18,white?1:0.12);}ca.needsUpdate=true;}
  const seq=Math.floor((g.t*2)%1*30);for(const r of W3.rabbit){const n=r.geometry.attributes.position.count;r.geometry.setDrawRange(n-1-(seq%n),1);}}
/* ---------- HUD ---------- */
function rr(c,x,y,w,h,r){c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath();}
function circ(c,x,y,r){c.beginPath();c.arc(x,y,Math.max(0.01,r),0,Math.PI*2);}
function lamp(x,y,r,on,col){hx.fillStyle='#05080f';circ(hx,x,y,r+1.5);hx.fill();if(on){const g=hx.createRadialGradient(x,y,0,x,y,r*2.2);g.addColorStop(0,`rgba(${col},.55)`);g.addColorStop(1,`rgba(${col},0)`);hx.fillStyle=g;circ(hx,x,y,r*2.2);hx.fill();hx.fillStyle=`rgb(${col})`;}else hx.fillStyle='#1d2940';circ(hx,x,y,r);hx.fill();}
function dialFace(x,y,r){const c=hx;c.fillStyle='#05080f';circ(c,x,y,r+5);c.fill();const fg=c.createRadialGradient(x,y-r*0.3,r*0.1,x,y,r);fg.addColorStop(0,'#141f33');fg.addColorStop(1,'#070b14');c.fillStyle=fg;circ(c,x,y,r);c.fill();}
function dial(x,y,r,o){const c=hx;dialFace(x,y,r);const ang=v=>o.a0+(clamp(v,o.min,o.max)-o.min)/(o.max-o.min)*(o.a1-o.a0);
  if(o.arcs)for(const a of o.arcs){c.strokeStyle=a[2];c.lineWidth=Math.max(2,r*0.07);c.beginPath();c.arc(x,y,r*0.86,ang(a[0]),ang(a[1]));c.stroke();}
  c.strokeStyle='#e9f1ff';for(let v=o.min;v<=o.max+1e-6;v+=o.minor){const a=ang(v);const mj=Math.abs((v-o.min)/o.major-Math.round((v-o.min)/o.major))<1e-6;const r0=mj?r*0.74:r*0.82;c.lineWidth=mj?2:1;c.beginPath();c.moveTo(x+Math.cos(a)*r0,y+Math.sin(a)*r0);c.lineTo(x+Math.cos(a)*r*0.94,y+Math.sin(a)*r*0.94);c.stroke();
    if(mj&&o.labels&&r>30){const lv=o.labels(v);if(lv!==null){c.fillStyle='#e9f1ff';c.font=`700 ${Math.round(r*0.2)}px ${FONT}`;c.textAlign='center';c.textBaseline='middle';c.fillText(lv,x+Math.cos(a)*r*0.56,y+Math.sin(a)*r*0.56);}}}
  c.textBaseline='alphabetic';
  if(o.read){c.fillStyle='#0a0b08';const tw=r*0.98,th=r*0.32;c.fillRect(x-tw/2,y+r*0.3,tw,th);c.fillStyle='#3ee6ff';c.font=`700 ${Math.round(r*0.27)}px ${FONT}`;c.textAlign='center';c.fillText(o.read,x,y+r*0.3+th*0.8);}
  if(o.needle2!==undefined){const a=o.a0+o.needle2*(o.a1-o.a0);c.strokeStyle='#e9f1ff';c.lineWidth=Math.max(3,r*0.09);c.lineCap='round';c.beginPath();c.moveTo(x,y);c.lineTo(x+Math.cos(a)*r*0.48,y+Math.sin(a)*r*0.48);c.stroke();}
  const a=ang(o.val);c.strokeStyle='#ff8a3d';c.lineWidth=Math.max(2,r*0.05);c.lineCap='round';c.beginPath();c.moveTo(x-Math.cos(a)*r*0.12,y-Math.sin(a)*r*0.12);c.lineTo(x+Math.cos(a)*r*0.84,y+Math.sin(a)*r*0.84);c.stroke();
  c.fillStyle='#1d2940';circ(c,x,y,r*0.09);c.fill();label(x,y+r+19,o.label);}
function label(x,y,t){hx.fillStyle='rgba(214,228,255,.75)';hx.font=`700 12px ${FONT}`;hx.textAlign='center';hx.fillText(t,x,y);}
function adi(x,y,r,p){const c=hx;dialFace(x,y,r);c.save();circ(c,x,y,r);c.clip();c.translate(x,y);c.rotate(-p.bank);const ppd=r/30;const off=p.pitch*R2D*ppd;
  c.fillStyle='#3f78b6';c.fillRect(-r*2,-r*2+off,r*4,r*2);c.fillStyle='#7a5a34';c.fillRect(-r*2,off,r*4,r*2);c.strokeStyle='#fff';c.lineWidth=1.5;c.beginPath();c.moveTo(-r*2,off);c.lineTo(r*2,off);c.stroke();
  c.lineWidth=1;c.fillStyle='#fff';c.font=`700 ${Math.round(r*0.16)}px ${FONT}`;c.textAlign='left';
  for(let d=-30;d<=30;d+=10){if(!d)continue;const yy=off-d*ppd;c.beginPath();c.moveTo(-r*0.28,yy);c.lineTo(r*0.28,yy);c.stroke();c.fillText(String(Math.abs(d)),r*0.32,yy+4);}
  for(let d=-25;d<=25;d+=10){const yy=off-d*ppd;c.beginPath();c.moveTo(-r*0.12,yy);c.lineTo(r*0.12,yy);c.stroke();}
  c.restore();c.strokeStyle='#e9f1ff';c.lineWidth=1.5;for(const b of [-60,-45,-30,-20,-10,0,10,20,30,45,60]){const a=-Math.PI/2+b*D2R;const r0=b%30===0?r*0.8:r*0.87;c.beginPath();c.moveTo(x+Math.cos(a)*r0,y+Math.sin(a)*r0);c.lineTo(x+Math.cos(a)*r*0.96,y+Math.sin(a)*r*0.96);c.stroke();}
  const ba=-Math.PI/2+(-p.bank);c.fillStyle='#3ee6ff';c.beginPath();c.moveTo(x+Math.cos(ba)*r*0.78,y+Math.sin(ba)*r*0.78);c.lineTo(x+Math.cos(ba-0.08)*r*0.66,y+Math.sin(ba-0.08)*r*0.66);c.lineTo(x+Math.cos(ba+0.08)*r*0.66,y+Math.sin(ba+0.08)*r*0.66);c.fill();
  c.strokeStyle='#3ee6ff';c.lineWidth=3;c.beginPath();c.moveTo(x-r*0.55,y);c.lineTo(x-r*0.18,y);c.lineTo(x-r*0.1,y+r*0.08);c.moveTo(x+r*0.55,y);c.lineTo(x+r*0.18,y);c.lineTo(x+r*0.1,y+r*0.08);c.stroke();c.fillStyle='#3ee6ff';circ(c,x,y,2.5);c.fill();
  label(x,y+r+19,'Attitude');}
function compass(x,y,r,p,ap){const c=hx;dialFace(x,y,r);const h=p.hdg;c.save();c.translate(x,y);c.rotate(-h);c.strokeStyle='#e9f1ff';c.fillStyle='#e9f1ff';c.textAlign='center';c.textBaseline='middle';
  for(let d=0;d<360;d+=10){c.save();c.rotate(d*D2R);c.lineWidth=d%30?1:2;c.beginPath();c.moveTo(0,-r*0.94);c.lineTo(0,d%30?-r*0.84:-r*0.78);c.stroke();
    if(d%30===0&&r>30){c.font=`700 ${Math.round(r*0.19)}px ${FONT}`;c.fillStyle=d===0?'#ff8a3d':'#e9f1ff';c.fillText(d===0?'N':d===90?'E':d===180?'S':d===270?'W':String(d/10),0,-r*0.6);}c.restore();}
  if(ap){c.save();c.rotate(ap.e.hdg*D2R);c.strokeStyle='#86d36f';c.lineWidth=3;c.beginPath();c.moveTo(0,-r*0.5);c.lineTo(0,r*0.5);c.stroke();c.fillStyle='#86d36f';c.beginPath();c.moveTo(0,-r*0.58);c.lineTo(-5,-r*0.44);c.lineTo(5,-r*0.44);c.fill();
    const dev=clamp(ap.loc/2.5,-1,1)*r*0.35;c.strokeStyle='#ff5ad8';c.beginPath();c.moveTo(-dev,-r*0.3);c.lineTo(-dev,r*0.3);c.stroke();c.restore();}
  c.restore();c.textBaseline='alphabetic';c.fillStyle='#3ee6ff';c.beginPath();c.moveTo(x,y-r*0.16);c.lineTo(x-7,y+r*0.14);c.lineTo(x,y+r*0.06);c.lineTo(x+7,y+r*0.14);c.fill();
  c.fillStyle='#0a0b08';c.fillRect(x-20,y-r-2,40,17);c.fillStyle='#3ee6ff';c.font=`700 13px ${FONT}`;c.textAlign='center';c.fillText(String(Math.round(((h*R2D)+360)%360)).padStart(3,'0')+'°',x,y-r+11);label(x,y+r+19,'Heading');}
function warnings(g){const p=g.plane,w=[];if(!p.alive||g.status!=='play'||g.mode!=='play')return w;const kmh=p.ias*3.6;
  if(p.spec.heli){if(p.nr<0.95&&!p.onGround)w.push('Rotor RPM low');if(p.vrs>0.4)w.push('Vortex ring');if(!p.onGround&&kmh>p.spec.vne)w.push('Too fast');
    if(!p.onGround&&p.agl<150&&p.vs<-5&&p.agl/(-p.vs)<6)w.push('Pull up');if(!p.gearDown&&!p.onGround&&p.agl<60&&p.vs<-0.3)w.push('Gear is up');if(Math.abs(p.bank)>0.95)w.push('Bank angle');return w;}
  if(!p.onGround){if(p.stalled)w.push('Stall');const tti=p.vs<-1?p.agl/(-p.vs):99;const ap=g.ap;const onApp=ap&&p.gearPos>0.95&&ap.along<8000&&p.vs>-9;
    if(p.agl<450&&tti<7&&!onApp)w.push('Pull up');if(!p.gearDown&&p.agl<200&&p.vs<-0.5&&kmh<380&&ap&&ap.along<6000)w.push('Gear is up');
    if(Math.abs(p.bank)>0.95)w.push('Bank angle');if(p.flapPos>0.1&&kmh>p.spec.flapMax)w.push('Too fast for the flaps');}
  return w;}
function objectives(g){const p=g.plane,M=g.M,km=v=>`${(Math.max(0,v)/1000).toFixed(1)} km`;
  const tx=g.taxi&&['parked','pushing','taxi','heli'].includes(g.taxi.state)?taxiObjectives(g):null;if(tx&&(M.key==='route'||M.key==='gate'))return tx;
  switch(M.key){
    case 'gate':return[[`Climb to 600 m above ground (${Math.max(0,Math.round(p.agl))} m)`,!p.onGround&&p.agl>=600],['Gear up and flaps up',(p.gearPos<0.03||p.spec.fixedGear)&&flapsUp(p)]];
    case 'free':return[['Explore Lahore. Land on any runway and stop to finish',null]];
    case 'depart':{const L=[[`Climb to 600 m above ground (${Math.max(0,Math.round(p.agl))} m)`,!p.onGround&&p.agl>=600]];if(!p.spec.fixedGear)L.push(['Raise the gear (G)',p.gearPos<0.03&&!p.gearDown]);if(!p.spec.heli)L.push(['Retract the flaps (V)',flapsUp(p)&&p.flapPos<0.02]);return L;}
    case 'route':{const P=M.route,dest=AIRPORT_BY_ICAO[P.dest],n=g.nav;const L=[[`${P.dep} to ${P.dest}: runway ${P.arrEnd} at ${dest.city}`,false]];
      if(n){L.push([`${km(n.remaining)} to go, ${Math.round(p.fuelKg/100)/10} t of fuel`,null]);const a=p.ap;if(!p.onGround&&REGION.icao!==P.dest)L.push([a.on&&a.lat==='NAV'&&a.vnav?(g.timeScale>1?`Cruising at ×${g.timeScale}. Y: faster, K: skip to the descent, L: skip to final`:'On the route. Y speeds up time, K skips to the descent, L to final'):'Engage NAV (N) and VNAV (J) to follow the route',null]);
        else if(REGION.icao===P.dest&&!p.ap.app&&!p.onGround)L.push(['Arm the approach (X) when you are lined up',null]);}return L;}
    case 'final':case 'night':case 'autoland':{const e=END(M.dest);const d=Math.hypot(p.pos.x-e.T.x,p.pos.z-e.T.z);return[[`Land on runway ${M.dest} and stop`,false],[`Threshold ${km(d)} away`,null]];}
    default:{const ok=g.rings.filter(r=>r.state==='ok').length;const nx=g.rings.find(r=>r.state==='next');
      return[[`Rings: ${ok} of ${g.rings.length}`,ok===g.rings.length],nx?[`Next ring ${km(Math.hypot(nx.x-p.pos.x,nx.z-p.pos.z))} away, ${Math.round(nx.y)} m up`,null]:['Now land on any runway and stop',false]];}}}
function drawHUD(g){
  hx.setTransform(DPR,0,0,DPR,0,0);hx.clearRect(0,0,W,H);if(g.mode!=='play')return;
  const p=g.plane,sp=p.spec,top=viewH,ch=PH-SAFE.b,kmh=p.ias*3.6;
  const inCockpit=g.cam.mode==='cockpit'&&p.alive;
  if(!inCockpit&&!HUDC){
  const pg=hx.createLinearGradient(0,top,0,H);pg.addColorStop(0,'#152038');pg.addColorStop(1,'#080d18');hx.fillStyle=pg;hx.fillRect(0,top,W,PH);hx.fillStyle='#3ee6ff';hx.fillRect(0,top,W,3);
  const L=SAFE.l+12,R=W-SAFE.r-12,avail=R-L,midY=top+ch*0.44;
  const compact=avail<760;let r=clamp((ch-44)/2,20,44);if(compact)r=clamp(Math.min((ch-40)/2,(avail-200)/10.5),18,36);
  const dw=r*2+28;let x=L+dw/2;
  const dmax=sp.heli?400:sp.supersonic?(sp.vne>1600?2400:2000):1000,dmaj=dmax>1200?200:sp.heli?50:100;
  dial(x,midY,r,{min:0,max:dmax,a0:Math.PI*0.75,a1:Math.PI*2.25,val:kmh,major:dmaj,minor:dmaj/2,labels:v=>v%(dmaj*2)===0?String(v/100):null,arcs:sp.heli?[[0,sp.vne*0.92,'#5fae4f'],[sp.vne*0.92,sp.vne,'#e0b040'],[sp.vne,dmax,'#c23b2b']]:[[sp.appKmh*0.8,sp.flapMax,'#e9e3c9'],[sp.rotKmh*0.9,sp.vne*0.92,'#5fae4f'],[sp.vne*0.92,dmax,'#c23b2b']],read:String(Math.round(kmh)),label:'Speed km/h'});x+=dw;
  adi(x,midY,r,p);x+=dw;
  const alt=Math.max(0,p.agl);dial(x,midY,r,{min:0,max:1000,a0:-Math.PI/2,a1:Math.PI*1.5,val:alt%1000,major:100,minor:50,labels:v=>v<1000?String(v/100):null,needle2:clamp(alt/10000,0,1),read:String(Math.round(alt)),label:'Height m'});x+=dw;
  dial(x,midY,r,{min:-30,max:30,a0:Math.PI*0.15,a1:Math.PI*1.85,val:p.vs,major:10,minor:5,labels:v=>String(Math.abs(v/10)),read:(p.vs>=0?'+':'')+p.vs.toFixed(1),label:'Climb m/s'});x+=dw;
  const ap=g.ap;compass(x,midY,r,p,ap);x+=dw/2+10;
  // systems
  const sx=x,rowH=Math.min(30,(ch-12)/3),r1=top+12+rowH*0.5,r2=r1+rowH,r3=r2+rowH;
  const lab=(t,yy)=>{hx.fillStyle='rgba(214,228,255,.8)';hx.font=`700 13px ${FONT}`;hx.textAlign='left';hx.fillText(t,sx,yy+4);};
  const bl=Math.sin(g.t*10)>0,fm=Math.abs(p.flapPos-flapTarget(p))>0.02;
  if(sp.heli){// rotor speed, gear and collective with the torque
    lab('Rotor',r1);const fw=compact?64:96,nr=p.nr||0;hx.fillStyle='#0f120c';hx.fillRect(sx+50,r1-6,fw,9);hx.fillStyle=nr<0.95?'#e0463a':'#5fae4f';hx.fillRect(sx+50,r1-6,fw*clamp((nr-0.8)/0.3,0,1),9);hx.fillStyle='rgba(214,228,255,.5)';hx.fillRect(sx+50+fw*(0.2/0.3)-0.5,r1-8,1,13);
    hx.fillStyle='#e9f1ff';hx.font=`700 11px ${FONT}`;hx.textAlign='left';hx.fillText(`Nr ${Math.round(nr*100)}%`,sx+56+fw,r1+3);}
  else{lab('Flaps',r1);{const n=sp.flaps.length,fw=compact?64:96;hx.fillStyle='#0f120c';hx.fillRect(sx+50,r1-6,fw,9);hx.fillStyle=fm&&bl?'#7a5a24':'#ff8a3d';hx.fillRect(sx+50,r1-6,fw*p.flapPos,9);
    hx.fillStyle='rgba(214,228,255,.5)';for(const f of sp.flaps)hx.fillRect(sx+50+fw*f.pos-0.5,r1-8,1,13);hx.fillStyle='#e9f1ff';hx.font=`700 11px ${FONT}`;hx.textAlign='left';hx.fillText(flapName(p),sx+56+fw,r1+3);}}
  lab('Gear',r2);const gm=p.gearPos>0.02&&p.gearPos<0.98;if(sp.fixedGear){hx.fillStyle='rgba(214,228,255,.65)';hx.font=`700 11px ${FONT}`;hx.textAlign='left';hx.fillText(sp.gear==='skids'?'Skids':'Fixed wheels',sx+50,r2+3);}else for(let i=0;i<3;i++)lamp(sx+50+i*20,r2-2,5,gm?bl:p.gearPos>=0.98,gm?'230,70,50':'120,220,100');
  lab(sp.heli?'Collect.':'Power',r3);const tw=compact?60:84;hx.fillStyle='#0f120c';hx.fillRect(sx+50,r3-6,tw,9);hx.fillStyle=p.ab>0.5?'#ff8a3a':'#ff8a3d';hx.fillRect(sx+50,r3-6,tw*p.thr,9);
  hx.fillStyle='rgba(214,228,255,.65)';hx.font=`700 11px ${FONT}`;hx.fillText(sp.heli?`Torque ${Math.round((p.torque||0)*100)}%`:p.ab>0.5?'Afterburner':`${Math.round(p.thr*100)}%`,sx+56+tw,r3+3);
  if(p.onGround){lamp(sx+128,r2-2,5,!!p.brake,'230,70,50');hx.fillStyle='rgba(214,228,255,.6)';hx.fillText('Brakes',sx+137,r2+2);}
  x=sx+(compact?140:190);
  // approach block
  if(R-x>150){const bx=x;hx.fillStyle='rgba(14,22,38,.92)';rr(hx,bx,top+10,R-bx,ch-20,4);hx.fill();hx.textAlign='left';
    if(ap){hx.fillStyle='rgba(214,228,255,.85)';hx.font=`700 14px ${FONT}`;hx.fillText(`Runway ${ap.e.name}, ${(Math.max(0,ap.along)/1000).toFixed(1)} km`,bx+12,top+30);
      const wn=Math.max(0,Math.min(4,Math.round(ap.gs/0.33)+2));for(let i=0;i<4;i++)lamp(bx+18+i*20,top+48,6,true,i<wn?'255,255,255':'235,60,45');
      const msg=ap.along<-50?'Over the runway':wn>=4?'Too high':wn===3?'Slightly high':wn===2?'On the glide path':wn===1?'Slightly low':'Too low';hx.fillStyle='rgba(214,228,255,.7)';hx.font=`700 13px ${FONT}`;hx.fillText(msg,bx+104,top+52);
      const sw=Math.min(150,R-bx-24),cy=top+ch-34;hx.strokeStyle='rgba(214,228,255,.5)';hx.lineWidth=1;
      for(let i=-2;i<=2;i++){circ(hx,bx+12+sw/2+i*sw/5,cy,2.5);hx.stroke();}const ld=clamp(-ap.loc/2.5,-1,1);hx.fillStyle='#ff5ad8';hx.beginPath();const lx=bx+12+sw/2+ld*sw*0.4;hx.moveTo(lx,cy-6);hx.lineTo(lx+6,cy);hx.lineTo(lx,cy+6);hx.lineTo(lx-6,cy);hx.fill();
      hx.fillStyle='rgba(214,228,255,.6)';hx.font=`700 11px ${FONT}`;hx.fillText(Math.abs(ap.lat)<15?'On the centreline':ap.lat>0?'Right of centreline, steer left':'Left of centreline, steer right',bx+12,cy+20);}
    else if(g.taxi&&['parked','pushing','taxi'].includes(g.taxi.state)){const t=g.taxi;hx.fillStyle='rgba(214,228,255,.85)';hx.font=`700 14px ${FONT}`;hx.fillText(`Taxi to runway ${t.end}`,bx+12,top+30);hx.fillStyle='rgba(214,228,255,.6)';hx.font=`700 13px ${FONT}`;hx.fillText(t.state==='parked'?'Push back first (H)':t.state==='pushing'?'Pushback in progress':`Via ${t.via.join(', ')||'the green lights'}, under 30 km/h`,bx+12,top+50,R-bx-24);}
    else{hx.fillStyle='rgba(214,228,255,.8)';hx.font=`700 14px ${FONT}`;hx.fillText('No runway ahead',bx+12,top+30);hx.fillStyle='rgba(214,228,255,.55)';hx.font=`700 13px ${FONT}`;hx.fillText('Turn toward Lahore airport to see approach guidance',bx+12,top+50,R-bx-24);}}
  }
  // top-left objectives
  const lines=objectives(g);const ox=SAFE.l+12,oy=SAFE.t+12,fs=HUDC?12:15,lh=HUDC?17:21;hx.font=`700 ${fs}px ${FONT}`;let ow=0;for(const l of lines)ow=Math.max(ow,hx.measureText(l[0]).width);ow=Math.min(Math.max(ow,180)+40,W*(HUDC?0.42:0.6));
  const oh=(HUDC?24:30)+lines.length*lh;hx.fillStyle='rgba(8,12,22,.62)';rr(hx,ox,oy,ow,oh,3);hx.fill();hx.fillStyle='#e9f1ff';hx.font=`400 ${fs}px ${DISPLAY}`;hx.textAlign='left';hx.fillText(g.M.name,ox+12,oy+(HUDC?17:21));
  lines.forEach((l,i)=>{const yy=oy+(HUDC?36:44)+i*lh;hx.font=`700 ${fs}px ${FONT}`;if(l[1]!==null){hx.strokeStyle=l[1]?'#86d36f':'rgba(214,228,255,.6)';hx.lineWidth=1.5;hx.strokeRect(ox+12,yy-10,10,10);if(l[1]){hx.beginPath();hx.moveTo(ox+14,yy-5);hx.lineTo(ox+17,yy-2);hx.lineTo(ox+21,yy-9);hx.stroke();}}hx.fillStyle=l[1]?'#b9e3a7':'#e9f1ff';hx.fillText(l[0],ox+(l[1]===null?12:28),yy,ow-40);});
  drawRadar(g);if(HUDC&&!inCockpit)drawMini(g,g.ap,oy+oh+8);
  // warnings
  const w=warnings(g);g.warn=w.includes('Stall')||w.includes('Pull up')||w.includes('Rotor RPM low');if(w.length&&Math.sin(g.t*9)>-0.3){let y=SAFE.t+oh+40;hx.font=`400 18px ${DISPLAY}`;hx.textAlign='center';for(const t of w){const tw2=hx.measureText(t).width+26;hx.fillStyle='rgba(194,59,43,.9)';rr(hx,W/2-tw2/2,y-20,tw2,28,3);hx.fill();hx.fillStyle='#fff3e8';hx.fillText(t,W/2,y+1);y+=34;}}
  // toasts wrap to the screen: long briefings ran off the sides on phones
  let ty=viewH*0.3;const tf=HUDC?14:20,tl=HUDC?19:26,tmax=Math.min(W*(HUDC?0.56:0.7),760);
  for(const t of g.toasts){const age=g.t-t.t;if(age>2.6)continue;const a=age<0.2?age/0.2:age>2?1-(age-2)/0.6:1;hx.globalAlpha=a;hx.font=`700 ${tf}px ${FONT}`;hx.textAlign='center';
    const rows=[];let cur='';for(const w of String(t.text).split(' ')){const tryit=cur?cur+' '+w:w;if(cur&&hx.measureText(tryit).width>tmax){rows.push(cur);cur=w;}else cur=tryit;}if(cur)rows.push(cur);
    const tw3=Math.max(...rows.map(r=>hx.measureText(r).width))+28,th=rows.length*tl+(HUDC?10:6);hx.fillStyle='rgba(8,12,22,.62)';rr(hx,W/2-tw3/2,ty-tf-(HUDC?4:2),tw3,th,3);hx.fill();hx.fillStyle='#e9f1ff';rows.forEach((r,i)=>hx.fillText(r,W/2,ty+i*tl));hx.globalAlpha=1;ty+=th+8;}
  hx.font=`700 13px ${FONT}`;hx.textAlign='left';hx.fillStyle='rgba(0,0,0,.35)';const wmY=inCockpit?SAFE.t+H*0.5:HUDC?H-SAFE.b-124:viewH;hx.fillText('@harrisbasra™',SAFE.l+13,wmY-11);hx.fillStyle='rgba(255,255,255,.65)';hx.fillText('@harrisbasra™',SAFE.l+12,wmY-12);
  hx.font=`700 11px ${FONT}`;hx.textAlign='right';hx.fillStyle='rgba(214,228,255,.4)';if(!HUDC)hx.fillText('Ту-95 Bear 3D by @harrisbasra™',W-SAFE.r-12,inCockpit?H-SAFE.b-8:top+ch-2);
}
// the phone readout: speed, height, climb, heading, the systems in one line and, near a runway, the glide path
function drawMini(g,ap,y0){const p=g.plane,sp=p.spec,av=progress.units==='aviation',x=SAFE.l+12,bw=150;
  const stickTop=H-SAFE.b-8-104;const hdg=String(Math.round(((p.hdg/D2R)%360+360)%360)%360).padStart(3,'0');
  const rows=[['Speed',spdText(p.ias*3.6)],['Height',altText(Math.max(0,p.agl))],['Climb',av?`${p.vs>=0?'+':''}${Math.round(p.vs/FT*60/10)*10} fpm`:`${p.vs>=0?'+':''}${p.vs.toFixed(1)} m/s`],['Heading',hdg+'°']];
  const gearTxt=sp.fixedGear?(sp.gear==='skids'?'Skids':'Fixed'):p.gearPos>=0.98?'Gear down':p.gearPos<=0.02?'Gear up':'Gear…';
  const sys=`${sp.heli?`Nr ${Math.round((p.nr||0)*100)}%`:'Flaps '+flapName(p)} · ${gearTxt} · ${sp.heli?'Coll.':'Pwr'} ${Math.round(p.thr*100)}%${p.onGround&&p.brake?' · Brakes':''}`;
  let h=10+rows.length*17+18;const showAp=ap&&ap.along>-50&&ap.along<20000;if(showAp)h+=34;if(y0+h>stickTop)return;
  hx.fillStyle='rgba(8,12,22,.55)';rr(hx,x,y0,bw,h,4);hx.fill();hx.textAlign='left';let y=y0+18;
  for(const [k,v] of rows){hx.font=`700 11px ${FONT}`;hx.fillStyle='rgba(214,228,255,.6)';hx.fillText(k,x+10,y);hx.font=`700 13px ${FONT}`;hx.fillStyle='#e9f1ff';hx.textAlign='right';hx.fillText(v,x+bw-10,y);hx.textAlign='left';y+=17;}
  hx.font=`700 10.5px ${FONT}`;hx.fillStyle=Math.abs(p.flapPos-flapTarget(p))>0.02&&Math.sin(g.t*10)>0?'#ffbe46':'rgba(214,228,255,.75)';hx.fillText(sys,x+10,y,bw-20);
  if(showAp){y+=18;hx.font=`700 11px ${FONT}`;hx.fillStyle='rgba(214,228,255,.8)';hx.fillText(`Rwy ${ap.e.name}, ${(Math.max(0,ap.along)/1000).toFixed(1)} km`,x+10,y);y+=14;
    const wn=Math.max(0,Math.min(4,Math.round(ap.gs/0.33)+2));for(let i=0;i<4;i++)lamp(x+15+i*13,y-3,4,true,i<wn?'255,255,255':'235,60,45');
    hx.fillStyle='rgba(214,228,255,.7)';hx.font=`700 10.5px ${FONT}`;hx.fillText(ap.along<-50?'Over the runway':wn>=4?'Too high':wn===3?'Slightly high':wn===2?'On the glide path':wn===1?'Slightly low':'Too low',x+70,y);}}
function drawRadar(g){const p=g.plane,rad=Math.min(78,W*0.11,isTouch?H*0.11:999),cx=W-SAFE.r-12-rad,cy=SAFE.t+62+rad;const range=p.pos.length()>14000?30000:9000;const k=rad/range;
  hx.save();hx.fillStyle='rgba(8,12,22,.66)';circ(hx,cx,cy,rad+4);hx.fill();circ(hx,cx,cy,rad);hx.clip();
  const X=x=>cx+(x-p.pos.x)*k,Y=z=>cy+(z-p.pos.z)*k;
  hx.fillStyle='rgba(210,190,150,.07)';for(const c of CITY_C){hx.beginPath();hx.arc(X(c.x),Y(c.z),Math.sqrt(c.s2/2)*k*1.2,0,7);hx.fill();}
  hx.fillStyle='rgba(80,120,140,.45)';for(const w of WATER){hx.beginPath();for(let k=0;k<w.p.length;k+=2){k?hx.lineTo(X(w.p[k]),Y(w.p[k+1])):hx.moveTo(X(w.p[k]),Y(w.p[k+1]));}hx.closePath();hx.fill();}
  hx.strokeStyle='rgba(110,150,170,.7)';hx.lineWidth=3;for(const r of RIVERS){hx.beginPath();r.pts.forEach((q,i)=>i?hx.lineTo(X(q.x),Y(q.z)):hx.moveTo(X(q.x),Y(q.z)));hx.stroke();}
  hx.strokeStyle='#e9f1ff';hx.lineWidth=2.5;for(const rw of RWYS){hx.beginPath();hx.moveTo(X(rw.A.x),Y(rw.A.z));hx.lineTo(X(rw.B.x),Y(rw.B.z));hx.stroke();}
  for(const r of g.rings){hx.fillStyle=r.state==='ok'?'#86d36f':r.state==='next'?'#ffbe46':'rgba(255,190,70,.5)';circ(hx,X(r.x),Y(r.z),3.5);hx.fill();}
  if(g.nav){const t=geo(g.nav.target[0],g.nav.target[1]);hx.strokeStyle='#ff5ad8';hx.lineWidth=2;hx.beginPath();hx.moveTo(cx,cy);hx.lineTo(X(t.x),Y(t.z));hx.stroke();}
  hx.font=`700 10px ${FONT}`;hx.textAlign='center';for(const k in LANDMARKS){const lm=LANDMARKS[k];hx.fillStyle='#e9d9b0';circ(hx,X(lm.x),Y(lm.z),2.5);hx.fill();hx.fillStyle='rgba(214,228,255,.8)';hx.fillText(lm.name.split(' ')[0],X(lm.x),Y(lm.z)-6);}
  if(RWYS.length){hx.fillStyle='rgba(214,228,255,.8)';hx.fillText(REGION.icao,X(0),Y(-1900));}
  hx.restore();hx.save();hx.translate(cx,cy);hx.rotate(p.hdg);hx.fillStyle='#ffe08a';hx.beginPath();hx.moveTo(0,-8);hx.lineTo(5,6);hx.lineTo(0,3);hx.lineTo(-5,6);hx.fill();hx.restore();
  hx.fillStyle='rgba(214,228,255,.8)';hx.font=`700 11px ${FONT}`;hx.textAlign='center';hx.fillText('N',cx,cy-rad+11);hx.fillText(`${range/1000} km`,cx,cy+rad-4);}
/* ---------- cloud saves (Firebase, optional) ---------- */
// Cloud saves: pilots/{uid} holds the name, progress and career; bank transactions are pilots/{uid}/tx/{id}, one per document.
// Firestore's persistent cache keeps working offline and syncs when the connection is back.
const CLOUD={ready:false,user:null,api:null,state:'',timer:null,
  async init(){const cfg=window.TU95_FIREBASE;if(!cfg||!cfg.apiKey||NATIVE)return;try{
      const v='10.12.2',base=`https://www.gstatic.com/firebasejs/${v}/`;
      const [app,auth,fs]=await Promise.all([import(base+'firebase-app.js'),import(base+'firebase-auth.js'),import(base+'firebase-firestore.js')]);
      const a=app.initializeApp(cfg);const au=auth.getAuth(a);let db;
      try{db=fs.initializeFirestore(a,{localCache:fs.persistentLocalCache({tabManager:fs.persistentMultipleTabManager()})});}catch(e){db=fs.getFirestore(a);}
      // development only: ?emulator talks to the local Firebase emulators (npm run test:cloud) and signs in anonymously
      if(/[?&]emulator\b/.test(location.search)&&/^(localhost|127\.0\.0\.1)$/.test(location.hostname)){auth.connectAuthEmulator(au,'http://127.0.0.1:9099',{disableWarnings:true});fs.connectFirestoreEmulator(db,'127.0.0.1',8085);setTimeout(()=>auth.signInAnonymously(au),0);}
      this.api={auth,fs,au,db};this.ready=true;
      auth.onAuthStateChanged(au,async u=>{this.user=u;if(u){await this.load();}renderCloud();});
      addEventListener('online',()=>{this.state='';renderCloud();this.saveCareer();});addEventListener('offline',()=>{this.state='offline';renderCloud();});renderCloud();}catch(e){console.warn('Cloud saves unavailable',e);}},
  async signIn(){if(!this.ready)return;const {auth,au}=this.api;try{await auth.signInWithPopup(au,new auth.GoogleAuthProvider());STATS.event('login',{method:'google'});}catch(e){toastMenu(e&&e.code==='auth/unauthorized-domain'?'Sign-in isn’t enabled for this site yet.':'Sign-in was cancelled or blocked.');}},
  async signOut(){if(this.ready)await this.api.auth.signOut(this.api.au);},
  ref(){return this.api.fs.doc(this.api.db,'pilots',this.user.uid);},
  // On sign-in: stars merge to the best of both; for the career (which can't be merged safely) the newer one wins,
  // and the other is kept in this browser as a backup so nothing is lost.
  async load(){const {fs,db}=this.api;try{const snap=await fs.getDoc(this.ref());const d=snap.exists()?snap.data():{};
      if(d.name&&!progress.name)progress.name=d.name;mergeStars(d.progress&&d.progress.stars);save();
      const local=loadCareer(),cloud=d.career||null;
      if(cloud&&(!local||(cloud.updated||0)>(local.updated||0))){
        if(local&&local.created!==cloud.created){try{localStorage.setItem(CAREER_KEY+'-backup',JSON.stringify(local));}catch(e){}menuDetails();toastMenu('Your online career is newer, so it replaced this browser’s. The old one is kept as a backup.');}
        const q=fs.query(fs.collection(db,'pilots',this.user.uid,'tx'),fs.where('career','==',cloud.created),fs.orderBy('n','desc'),fs.limit(ECON.maxTransactions));
        let tx=[];try{tx=(await fs.getDocs(q)).docs.map(x=>Object.assign({},x.data(),{id:x.id,s:1}));}catch(e){console.warn(e);}
        CAREER=Object.assign({},cloud,{tx,jobs:{}});try{localStorage.setItem(CAREER_KEY,JSON.stringify(CAREER));}catch(e){}}
      buildMenu();await this.save();if(CAREER)await this.flushCareer();}catch(e){console.warn(e);this.state='error';renderCloud();}},
  async save(){if(!this.ready||!this.user)return;const {fs}=this.api;try{await fs.setDoc(this.ref(),{name:(progress.name||this.user.displayName||'Pilot').slice(0,24),progress:{stars:progress.stars,plane:progress.plane,region:progress.region||'OPLA'},updatedAt:fs.serverTimestamp()},{merge:true});}catch(e){console.warn(e);}},
  // debounced: a burst of changes (a flight's settlement) goes up as one batch
  saveCareer(){if(!this.ready||!this.user)return;clearTimeout(this.timer);this.timer=setTimeout(()=>this.flushCareer(),1500);},
  async flushCareer(){if(!this.ready||!this.user||!CAREER)return;const {fs,db}=this.api,c=CAREER;
    const doc={v:1,created:c.created,updated:c.updated||Date.now(),pilot:c.pilot,day:c.day,cash:c.cash,fleet:c.fleet,loans:c.loans,months:c.months,month:c.month,seq:c.seq,txN:c.txN||0,active:c.active||null};
    const b=fs.writeBatch(db);b.set(this.ref(),{name:(progress.name||c.pilot.name||'Pilot').slice(0,24),progress:{stars:progress.stars,plane:progress.plane,region:progress.region||'OPLA'},career:doc,updatedAt:fs.serverTimestamp()},{merge:true});
    const pending=c.tx.filter(t=>!t.s&&t.id).slice(0,450);for(const t of pending)b.set(fs.doc(db,'pilots',this.user.uid,'tx',t.id),{n:t.n,d:t.d,desc:String(t.desc).slice(0,120),amount:t.amount,bal:t.bal,kind:t.kind,career:c.created});
    this.state='syncing';renderCloud();
    try{const commit=b.commit();for(const t of pending)t.s=1;try{localStorage.setItem(CAREER_KEY,JSON.stringify(c));}catch(e){}
      if(navigator.onLine){await commit;this.state='';}else this.state='offline';}catch(e){console.warn(e);this.state='error';for(const t of pending)t.s=0;}renderCloud();},
  async deleteCareer(){if(!this.ready||!this.user)return;const {fs,db}=this.api;try{
      const snap=await fs.getDocs(fs.collection(db,'pilots',this.user.uid,'tx'));let b=fs.writeBatch(db),n=0;
      for(const d of snap.docs){b.delete(d.ref);if(++n%450===0){await b.commit();b=fs.writeBatch(db);}}
      b.update(this.ref(),{career:null,updatedAt:fs.serverTimestamp()});await b.commit();}catch(e){console.warn(e);}}};
function renderCloud(){const el=$('#cloud');if(!el)return;if(!CLOUD.ready){el.hidden=true;return;}el.hidden=false;
  const st=CLOUD.state==='offline'?' You’re offline: changes will sync when you reconnect.':CLOUD.state==='syncing'?' Syncing…':CLOUD.state==='error'?' The last sync failed; it will retry.':'';
  el.querySelector('#cloud-status').textContent=(CLOUD.user?`Signed in as ${CLOUD.user.displayName||CLOUD.user.email}. Your stars, career and bank account save online.`:'Sign in to keep your pilot name, stars and career on every device.')+st;
  el.querySelector('#cloud-btn').textContent=CLOUD.user?'Sign out':'Sign in with Google';if(typeof menuDetails==='function'&&$('#chip-name'))menuDetails();}
// messages for the menu appear in the ticker at the bottom
function toastMenu(t){const el=$('#tip');if(el){el.textContent=t;el.classList.remove('out');}}
/* ---------- menu ---------- */
/* ---------- menu: tabs, live details and motion ---------- */
const TIPS=['Flight assist and landing assist are on by default. Turn them off in Settings when you’re ready.',
  'On final, aim for two white and two red PAPI lights: that’s the 3° glide path.',
  'Press X to arm the approach and the autopilot will land for you, flare and all.',
  'Heavy jets need runway: the 777-300ER at full weight rotates at around 300 km/h.',
  'In a crosswind, landing assist kicks out the crab just before touchdown.',
  'On a long route, Y speeds up time and K skips straight to the descent.',
  'Career pay rewards on-time arrivals and smooth landings. Hard landings cost you.',
  'Press C for the cockpit, then drag to look around the flight deck.',
  'Graphics on Low keeps the game smooth on phones.',
  'Connect a DualSense in Chrome to light up the lightbar and adaptive triggers.'];
function setTab(t){progress.menuTab=t;save();for(const b of document.querySelectorAll('.tabs [data-tab]'))b.setAttribute('aria-selected',String(b.dataset.tab===t));
  for(const p of document.querySelectorAll('[data-pane]'))p.hidden=p.dataset.pane!==t;moveInk();navCurrent();}
// the drawer over the showroom: missions, aircraft details, settings and controls
const drawerOpen=()=>!$('#panel').hidden;
function openDrawer(t){$('#panel').hidden=false;$('#dr-scrim').hidden=false;setTab(t);ADS.fill('panel',$('#ad-panel'));requestAnimationFrame(moveInk);const f=$('#panel').querySelector('[aria-selected="true"]');if(f)f.focus({preventScroll:true});}
function closeDrawer(){$('#panel').hidden=true;$('#dr-scrim').hidden=true;navCurrent();}
function navCurrent(){const t=drawerOpen()&&progress.menuTab==='hangar'?'hangar':'fly';for(const b of document.querySelectorAll('.mnav button')){const k=b.dataset.nav||b.dataset.drawer;if(k===t)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');}}
function moveInk(){const b=document.querySelector('.tabs [aria-selected="true"]'),ink=$('#tab-ink');if(!b||!ink)return;ink.style.left=b.offsetLeft+'px';ink.style.width=b.offsetWidth+'px';}
function wireMenu(){
  for(const b of document.querySelectorAll('.tabs [data-tab]'))b.addEventListener('click',()=>setTab(b.dataset.tab));
  for(const b of document.querySelectorAll('[data-drawer]'))b.addEventListener('click',()=>openDrawer(b.dataset.drawer));
  for(const b of document.querySelectorAll('[data-nav="fly"]'))b.addEventListener('click',closeDrawer);
  $('#dr-close').addEventListener('click',closeDrawer);$('#dr-scrim').addEventListener('click',closeDrawer);
  addEventListener('keydown',e=>{if(e.key==='Escape'&&drawerOpen()&&!$('#menu').classList.contains('hidden'))closeDrawer();});
  $('#pilot-chip').addEventListener('click',()=>openDrawer('settings'));$('#pilot-chip').addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' ')openDrawer('settings');});
  // drag the showroom to turn the aircraft; it starts turning again by itself a few seconds later
  const menu=$('#menu');let drag=null;
  menu.addEventListener('pointerdown',e=>{if(e.target!==menu||!game||game.mode!=='attract')return;drag={x:e.clientX,y:e.clientY};menu.setPointerCapture(e.pointerId);menu.style.cursor='grabbing';});
  menu.addEventListener('pointermove',e=>{if(!drag||!game)return;const c=game.cam;c.orbit-=(e.clientX-drag.x)*0.006;c.elev=clamp((c.elev??0.12)+(e.clientY-drag.y)*0.004,0.02,0.7);c.dragT=4;drag={x:e.clientX,y:e.clientY};});
  const endDrag=()=>{drag=null;menu.style.cursor='';};menu.addEventListener('pointerup',endDrag);menu.addEventListener('pointercancel',endDrag);
  $('#btn-sound').addEventListener('click',()=>{AU.init();AU.setOn(!progress.sound);$('#o-sound').checked=progress.sound;menuDetails();});
  // a ripple where you press
  document.addEventListener('pointerdown',e=>{const b=e.target.closest&&e.target.closest('.primary,.ghost,.cta button,.log button,.pl');if(!b||!matchMedia('(prefers-reduced-motion: no-preference)').matches)return;const r=b.getBoundingClientRect(),d=Math.max(r.width,r.height);
    const s=document.createElement('span');s.className='ripple';s.style.cssText=`width:${d}px;height:${d}px;left:${e.clientX-r.left-d/2}px;top:${e.clientY-r.top-d/2}px`;if(getComputedStyle(b).position==='static')b.style.position='relative';b.style.overflow='hidden';b.appendChild(s);setTimeout(()=>s.remove(),650);});
  // rotating tips
  let ti=0;setInterval(()=>{const el=$('#tip');if(!el||$('#menu').classList.contains('hidden'))return;el.classList.add('out');setTimeout(()=>{ti=(ti+1)%TIPS.length;el.textContent=TIPS[ti];el.classList.remove('out');},400);},7000);
  addEventListener('keydown',e=>{if(e.key==='Enter'&&!$('#menu').classList.contains('hidden')&&!drawerOpen()&&!(e.target&&/INPUT|SELECT|BUTTON/.test(e.target.tagName))){PLAN=null;startFlight();}});
  addEventListener('resize',moveInk);if(document.fonts)document.fonts.ready.then(moveInk);setTab(progress.menuTab||'missions');closeDrawer();}
// the parts of the menu that reflect the current state
function menuDetails(){requestAnimationFrame(moveInk);const sp=currentSpec(),M=MISSIONS3[progress.mission||0];
  const name=(CAREER&&CAREER.pilot.name)||progress.name||'Pilot';$('#chip-name').textContent=name;$('#chip-avatar').textContent=name.trim().charAt(0).toUpperCase()||'P';
  $('#chip-rank').textContent=CAREER?`${rankFor(CAREER.pilot.hours)} · ${cr(CAREER.cash)}`:'Ready for departure';
  const sy=$('#chip-sync');sy.className='sync'+(CLOUD.user?(CLOUD.state==='offline'||CLOUD.state==='error'?' off':' on'):'');sy.title=CLOUD.user?'Saving online':'Saved in this browser';
  $('#cta-mission').textContent=M.name;$('#stat-aircraft').textContent=AIRCRAFT.length;
  $('#stat-stars').textContent=Object.values(progress.stars||{}).reduce((a,b)=>a+(+b||0),0);
  // the showroom: what this aircraft is, in a line, and four numbers
  const CATN={military:'Bombers and transports',airliner:'Airliners',bizjet:'Private jets',heli:'Helicopters'};
  $('#sr-eye').textContent=`${CATN[sp.cat||'military']} · ${sp.role}`;$('#sr-name').textContent=fullName(sp);$('#sr-feel').textContent=sp.feel;
  const km=Math.round(sp.fuelCap/burnPerKm(sp,sp.oew+sp.payload*0.6+sp.fuelCap*0.5,sp.cruise.alt)/(sp.heli?10:100))*(sp.heli?10:100);
  const sv=[[sp.heli?'Rotor':'Wingspan',`${(sp.heli?sp.rotor.D:sp.span).toFixed(1)} m`],['Max weight',`${sp.mtow<10000?(sp.mtow/1000).toFixed(1):Math.round(sp.mtow/1000)} t`],['Range',`${km.toLocaleString('en-GB')} km`],sp.pax?['Seats',String(sp.pax)]:['Length',`${sp.len.toFixed(1)} m`]];
  const box=$('#sr-specs');box.innerHTML='';for(const [k,v] of sv){const d=document.createElement('div'),b=document.createElement('b'),s=document.createElement('span');b.textContent=v;s.textContent=k;d.append(b,s);box.appendChild(d);}
  if(REGION&&REGION.rwys){$('#loc-name').textContent=`${REGION.name}, ${REGION.city}`;$('#loc-meta').textContent=`${REGION.icao} · ${REGION.iata} · ${REGION.elev} m · runways ${REGION.rwys.map(r=>r.id).join(', ')}`;}
  const wave=$('#snd-wave');if(wave)wave.style.opacity=progress.sound?1:0.15;
  // spec bars, relative to the biggest aircraft in the game
  const max=k=>Math.max(...AIRCRAFT.map(a=>a[k]||0)),bar=(lbl,v,m,txt)=>`<span>${lbl}</span><i style="--v:${Math.round(100*v/m)}%"></i><b>${txt}</b>`;
  const rng=Math.round(sp.fuelCap/burnPerKm(sp,sp.oew+sp.payload*0.6+sp.fuelCap*0.5,sp.cruise.alt)/(sp.heli?10:100))*(sp.heli?10:100);
  // helicopters compare among themselves: power, rotor size, range and cruise speed
  if(sp.heli){const hm=k=>Math.max(...AIRCRAFT.filter(a=>a.heli).map(a=>k(a)));
    $('#specs').innerHTML=bar('Weight',sp.mtow,hm(a=>a.mtow),`${(sp.mtow/1000).toFixed(1)} t`)+bar('Power',sp.power,hm(a=>a.power),`${Math.round(sp.power/1000).toLocaleString('en-GB')} kW`)+bar('Rotor',sp.rotor.D,hm(a=>a.rotor.D),`${sp.rotor.D.toFixed(1)} m${sp.rotor.n>1?' × 2':''}`)+bar('Range',rng,hm(a=>a.rangeKm)*1.1,`${rng.toLocaleString('en-GB')} km`)+bar('Cruise',sp.cruise.kmh,hm(a=>a.cruise.kmh),spdText(sp.cruise.kmh));return;}
  $('#specs').innerHTML=bar('Weight',sp.mtow,max('mtow'),`${Math.round(sp.mtow/1000)} t`)+bar('Thrust',sp.T,max('T'),`${Math.round(sp.T/1000)} kN`)+bar('Wing',sp.S,max('S'),`${Math.round(sp.S)} m²`)+bar('Range',rng,16000,`${rng.toLocaleString('en-GB')} km`)+bar('Approach',sp.appKmh,330,spdText(sp.appKmh));}
function buildMenu(){
  const ol=$('#log');ol.innerHTML='';
  MISSIONS3.forEach((m,i)=>{const li=document.createElement('li');const b=document.createElement('button');b.setAttribute('aria-pressed',String(progress.mission===i));const st=progress.stars[m.key]||0;
    b.innerHTML=`<span class="n">${i+1}</span><span><span class="nm"></span><span class="sm"></span></span><span class="st" aria-label="${st} of 3 stars">${'★'.repeat(st)}<span class="off">${'★'.repeat(3-st)}</span></span>`;
    b.querySelector('.nm').textContent=m.name;b.querySelector('.sm').textContent=currentSpec().heli&&m.heliSummary||m.summary;
    b.addEventListener('click',()=>{progress.mission=i;PLAN=null;save();buildMenu();closeDrawer();});li.appendChild(b);ol.appendChild(li);});
  // the aircraft row: one card per aircraft in the chosen category; the live model behind the menu is the picture
  const cat=progress.cat||currentSpec().cat||'military';for(const t of document.querySelectorAll('.cats [data-cat]'))t.setAttribute('aria-selected',String(t.dataset.cat===cat));
  const box=$('#planes');if(box.dataset.cat!==cat){box.dataset.cat=cat;box.innerHTML='';AIRCRAFT.filter(sp=>(sp.cat||'military')===cat).forEach(sp=>{const b=document.createElement('button');b.className='pl';b.setAttribute('role','radio');b.dataset.id=sp.id;
      const n=document.createElement('span');n.className='pn';n.textContent=sp.name;const r=document.createElement('span');r.className='pr';r.textContent=sp.role;const k=document.createElement('span');k.className='pk';k.textContent=sp.pax?`${sp.pax} seats`:sp.nick;b.append(n,r,k);
      b.addEventListener('click',()=>{if(progress.plane===sp.id)return;progress.plane=sp.id;save();STATS.event('select_aircraft',{aircraft:sp.id,category:sp.cat||'military'});buildMenu();startAttract();});box.appendChild(b);});}
  for(const b of box.children)b.setAttribute('aria-checked',String(b.dataset.id===progress.plane));
  const sp=currentSpec();$('#pinfo').innerHTML='';const s=document.createElement('strong');s.textContent=sp.family?`${sp.family}, ${sp.name} “${sp.nick}”. `:`${sp.name} “${sp.nick}”. `;const thr=sp.heli?`${sp.engines===1?'one':sp.engines} × ${Math.round(sp.power/sp.engines/1000).toLocaleString('en-GB')} kW turboshaft${sp.engines>1?'s':''}`:sp.engType==='turboprop'?`${sp.engines} × ${Math.round(sp.power/sp.engines/1000).toLocaleString('en-GB')} kW turboprops`:`${sp.engines} × ${Math.round(sp.T/sp.engines/1000)} kN`;
  $('#pinfo').append(s,document.createTextNode(sp.heli?`${sp.feel} Max takeoff weight ${(sp.mtow/1000).toFixed(1)} t, ${thr}. It cruises at about ${spdText(sp.cruise.kmh)}, never exceed ${spdText(sp.vne)}, and hovers out of ground effect up to ${sp.hoge.toLocaleString('en-GB')} m at full weight.`:`${sp.feel} Max takeoff weight ${Math.round(sp.mtow/1000)} t, ${thr}. At mission weights it lifts off near ${spdText(sp.rotKmh)} and approaches at about ${spdText(sp.appKmh)}.`));
  $('#o-assist').checked=progress.assist;$('#o-land').checked=progress.landAssist;$('#o-invert').checked=progress.invert;$('#o-sound').checked=progress.sound;$('#o-rumble').checked=progress.rumble!==false;renderPad();$('#o-quality').value=progress.quality;$('#o-units').checked=progress.units==='aviation';$('#o-stats').checked=progress.stats!==false;
  $('#pilot').value=progress.name||'';menuDetails();mbRender();}
function show(el,v){el.classList.toggle('hidden',!v);}
// a type's full name: the maker from its family, then its own name (Gulfstream G650ER); military types by name
function fullName(sp){return sp.family?`${sp.family.split(' ')[0]} ${sp.name}`:sp.name;}
let isTouch=matchMedia('(pointer: coarse)').matches;
function startAttract(){game=newGame(progress.mission||0,'attract');}
function toMenu(){const quit=game&&game.mode!=='attract'&&!game.shown&&game.time>60;if(quit)setTimeout(()=>APPADS.afterFlight(),400);if(game&&game.mode!=='attract'&&game.status==='play')STATS.event('flight_quit',Object.assign(statsFlight(game),{minutes:Math.round(game.time/60)}));if(PLAN&&PLAN.job)PLAN=null;show($('#result'),false);show($('#pause'),false);show($('#touch'),false);show($('#btn-pause'),false);show($('#btn-cam'),false);show($('#btn-time'),false);show($('#btn-skip'),false);show($('#btn-final'),false);show($('#btn-push'),false);show($('#map'),false);startAttract();buildMenu();show($('#menu'),true);}
// map data that couldn't be loaded is remembered, and the airport is built with the generic layout instead
const NO_DATA=new Set();const hasData=i=>!!(window.TU95_OSM&&TU95_OSM[i]);
async function ensureData(icao){const ap=AIRPORT_BY_ICAO[icao];if(ap&&ap.osm&&!hasData(icao)&&!NO_DATA.has(icao)){try{await loadScript(`data/${icao}.js`);}catch(e){NO_DATA.add(icao);console.warn(e.message);}}}
function startFlight(){AU.init();IN.spd=false;
  // a premium aircraft in the app needs an ad first (not for career flights, which use the pilot's own fleet)
  if(!(PLAN&&PLAN.job)&&APPADS.locked(progress.plane)){unlockDialog(progress.plane,startFlight);return;}
  const M=PLAN?routeMission(PLAN):MISSIONS3[progress.mission||0],need=M.region||'OPLA';
  const pending=PLAN&&[PLAN.dep,PLAN.dest].some(i=>AIRPORT_BY_ICAO[i].osm&&!hasData(i)&&!NO_DATA.has(i));
  if(!REGION||REGION.icao!==need||pending){const ld=$('#loading');ld.textContent=`Loading ${AIRPORT_BY_ICAO[need].city}…`;show(ld,true);
    Promise.all(PLAN?[ensureData(PLAN.dep),ensureData(PLAN.dest)]:[]).then(()=>REGION&&REGION.icao===need?null:loadRegion(need)).then(()=>{show(ld,false);startFlight();});return;}
  show($('#menu'),false);show($('#result'),false);show($('#pause'),false);show($('#map'),false);game=newGame(M,'play');mbClose();$('#btn-final').textContent=NATIVE&&!APPADS.noAds&&APPADS.ready&&APPADS.can?'Skip to final (ad)':'Skip to final';show($('#btn-pause'),true);show($('#btn-cam'),true);show($('#touch'),isTouch);
  toast(game,game.M.summary);acc=0;STATS.event('flight_start',statsFlight(game));}
function showResult(g){setTimeout(()=>{ADS.fill('result',$('#ad-result'));APPADS.afterFlight();},0);resultExtras(g);STATS.event('flight_end',Object.assign(statsFlight(g),{result:g.status==='success'?'success':'fail',stars:g.status==='success'?g.starsWon||0:0,minutes:Math.round(g.time/60),sink:g.stats.sink===null?undefined:Math.round(g.stats.sink*10)/10}));show($('#touch'),false);show($('#btn-pause'),false);show($('#btn-cam'),false);show($('#btn-time'),false);show($('#btn-skip'),false);show($('#btn-final'),false);show($('#btn-push'),false);const ok=g.status==='success';
  $('#r-title').textContent=ok?'Mission complete':'Mission failed';$('#r-reason').textContent=g.reason;const st=ok?g.starsWon:0;$('#r-stars').innerHTML=ok?`${'★'.repeat(st)}<span class="off">${'★'.repeat(3-st)}</span>`:'';
  const dl=$('#r-stats');dl.innerHTML='';const add=(k,v)=>{const a=document.createElement('dt');a.textContent=k;const b=document.createElement('dd');b.textContent=v;dl.append(a,b);};
  add('Pilot',progress.name||'Unnamed pilot');add('Aircraft',g.plane.spec.name);add('Flight time',`${Math.floor(g.time/60)}:${String(Math.floor(g.time%60)).padStart(2,'0')}`);
  if(g.career){$('#r-title').textContent=ok?'Flight complete':g.career.crashed?'Aircraft lost':'Flight not completed';careerResultRows(g.career,add);}
  else if(g.M.route){const P=g.M.route;add('Route',`${P.dep} to ${P.dest}, ${Math.round(P.dist/1000).toLocaleString('en-GB')} km`);add('Fuel used',`${(Math.max(0,g.startFuel-g.plane.fuelKg)/1000).toFixed(1)} t, ${(g.plane.fuelKg/1000).toFixed(1)} t left`);if(g.skippedKm)add('Skipped',`${Math.round(g.skippedKm).toLocaleString('en-GB')} km of cruise`);}
  if(g.stats.sink!==null){add('Touchdown',`${g.stats.sink.toFixed(1)} m/s`);add('From centreline',`${g.stats.offset.toFixed(0)} m`);}
  if(ok&&st<3&&g.M.key!=='depart')add('Three stars','Touch down at 1.5 m/s or less within 8 m of the centreline');
  show($('#result'),true);setTimeout(()=>$('#r-retry').focus({preventScroll:true}),30);}
function pause(v){if(!game||(game.mode!=='play'&&game.mode!=='paused'))return;if(v&&game.mode==='play'&&!game.shown){game.mode='paused';$('#p-assist').checked=game.opts.assist;$('#p-land').checked=game.opts.landAssist;$('#p-invert').checked=progress.invert;show($('#pause'),true);show($('#touch'),false);}
  else if(!v&&game.mode==='paused'){game.mode='play';show($('#pause'),false);show($('#touch'),isTouch);last=performance.now();}}
/* ---------- input ---------- */
const KEYS={};
function readKeys(){let pitch=(KEYS.ArrowUp?1:0)-(KEYS.ArrowDown?1:0);if(progress.invert)pitch=-pitch;
  IN.pitch=clamp(pitch+IN.stickP+(IN.padP||0),-1,1);IN.roll=clamp((KEYS.ArrowRight?1:0)-(KEYS.ArrowLeft?1:0)+IN.stickR+(IN.padR||0),-1,1);IN.yaw=clamp((KEYS.KeyD?1:0)-(KEYS.KeyA?1:0)+(IN.padY||0),-1,1);
  IN.thrUp=!!KEYS.KeyW||!!IN.padThrUp;IN.thrDown=!!KEYS.KeyS||!!IN.padThrDown;IN.brake=!!KEYS.KeyB||IN.touchBrake||!!IN.padBrake;}
function act(name){const g=game;if(!g||g.mode!=='play'||g.status!=='play')return;const p=g.plane;if(!p.alive)return;
  if(p.spec.heli&&(name==='flaps'||name==='flapsUp'||name==='spd')){toast(g,name==='spd'?'Helicopters have no speedbrake: lower the collective':'Helicopters have no flaps');return;}
  if(name==='gear'&&p.spec.fixedGear){toast(g,`The ${p.spec.gear==='skids'?'skids are':'gear is'} fixed`);return;}
  if(name==='flaps'||name==='flapsUp'){const n=p.spec.flaps.length,i=clamp(p.flapIdx+(name==='flaps'?1:-1),0,n-1);if(i===p.flapIdx){toast(g,name==='flaps'?'Flaps are fully down':'Flaps are already up');return;}
    p.flapIdx=i;const f=p.spec.flaps[i];toast(g,`Flaps ${f.n.toLowerCase()}${f.vfe&&p.ias*3.6>f.vfe?`. Too fast: slow below ${spdText(f.vfe)}`:''}`);AU.clunk();}
  if(name==='ap')apEngage(g);if(name==='nav')apNav(g);if(name==='vnav')apVnav(g);if(name==='time')cycleTime(g);if(name==='skip')skipToDescent(g);if(name==='final')finalWithAd(g);if(name==='app')apArmApp(g);if(name==='at'&&p.spec.heli){toast(g,'In a helicopter the autopilot flies the collective itself');return;}if(name==='at'){p.ap.at=!p.ap.at;if(p.ap.at&&!p.ap.spd)apSync(p);toast(g,p.ap.at?'Autothrottle on':'Autothrottle off');}
  if(name==='push'){startPushback(g);return;}
  if(name==='spd'){IN.spd=!IN.spd;toast(g,IN.spd?'Speedbrake out':'Speedbrake in');}
  if(name==='gear'){if(p.onGround){toast(g,'The gear can’t come up on the ground');return;}p.gearDown=!p.gearDown;toast(g,p.gearDown?'Gear coming down':'Gear coming up');AU.clunk();padPulse(0.3,0,120);}}
addEventListener('keydown',e=>{if(e.target&&e.target.tagName==='INPUT'&&e.target.type==='text')return;const playing=game&&game.mode==='play';
  if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code))e.preventDefault();KEYS[e.code]=true;
  if(!playing){if((e.code==='KeyP'||e.code==='Escape')&&game&&game.mode==='paused')pause(false);return;}
  if(e.repeat)return;if(e.code==='KeyF')act('flaps');if(e.code==='KeyV')act('flapsUp');if(e.code==='KeyZ')act('ap');if(e.code==='KeyX')act('app');if(e.code==='KeyT')act('at');if(e.code==='KeyN')act('nav');if(e.code==='KeyJ')act('vnav');if(e.code==='KeyY')act('time');if(e.code==='KeyK')act('skip');if(e.code==='KeyL')act('final');if(e.code==='KeyQ')act('spd');if(e.code==='KeyH')act('push');
  const adj={Comma:['hdg',-1],Period:['hdg',1],Minus:['alt',-1],Equal:['alt',1],Digit9:['spd',-1],Digit0:['spd',1]}[e.code];if(adj){apAdjust(game,adj[0],adj[1]);}
  if(e.code==='KeyG')act('gear');if(e.code==='KeyC')cycleCam();if(e.code==='KeyP'||e.code==='Escape')pause(true);if(e.code==='KeyR')startFlight();});
addEventListener('keyup',e=>{KEYS[e.code]=false;});
addEventListener('blur',()=>{for(const k in KEYS)KEYS[k]=false;pause(true);});
document.addEventListener('visibilitychange',()=>{if(document.hidden){for(const k in KEYS)KEYS[k]=false;pause(true);}});
(function touch(){const st=$('#stick'),kn=$('#knob');let id=null;const R=56;
  const mv=e=>{const r=st.getBoundingClientRect();let dx=e.clientX-(r.left+r.width/2),dy=e.clientY-(r.top+r.height/2);const l=Math.hypot(dx,dy);if(l>R){dx*=R/l;dy*=R/l;}kn.style.transform=`translate(${dx}px,${dy}px)`;IN.stickR=dx/R;IN.stickP=(progress.invert?1:-1)*dy/R;};
  st.addEventListener('pointerdown',e=>{id=e.pointerId;st.setPointerCapture(id);mv(e);});st.addEventListener('pointermove',e=>{if(e.pointerId===id)mv(e);});
  const up=()=>{id=null;kn.style.transform='';IN.stickP=0;IN.stickR=0;};st.addEventListener('pointerup',up);st.addEventListener('pointercancel',up);
  const th=$('#thr'),lv=$('#thr-lvl');const tm=e=>{const r=th.getBoundingClientRect();const v=clamp(1-(e.clientY-r.top)/r.height,0,1);IN.thrSet=v;lv.style.height=(v*100)+'%';};
  th.addEventListener('pointerdown',e=>{th.setPointerCapture(e.pointerId);tm(e);});th.addEventListener('pointermove',e=>{if(e.buttons||e.pointerType==='touch')tm(e);});th.addEventListener('pointerup',()=>{IN.thrSet=null;});
  document.querySelectorAll('#touch [data-press]').forEach(b=>b.addEventListener('pointerdown',e=>{e.preventDefault();act(b.dataset.press);}));
  document.querySelectorAll('#touch [data-hold]').forEach(b=>{b.addEventListener('pointerdown',e=>{e.preventDefault();IN.touchBrake=true;b.classList.add('on');});const o=()=>{IN.touchBrake=false;b.classList.remove('on');};b.addEventListener('pointerup',o);b.addEventListener('pointercancel',o);});
  addEventListener('touchstart',()=>{if(!isTouch){isTouch=true;if(game&&game.mode==='play')show($('#touch'),true);}},{passive:true});})();
// drag to look around (cockpit) or orbit (chase); a tap in the cockpit presses MCP/FCU buttons; double-tap recentres
(function look(){const el=$('#gl');let down=null;
  el.addEventListener('pointerdown',e=>{if(!game||game.mode!=='play')return;down={x:e.clientX,y:e.clientY,t:performance.now(),id:e.pointerId};game.cam.dragging=true;});
  el.addEventListener('pointermove',e=>{if(!down||e.pointerId!==down.id||!game)return;const c=game.cam,dx=e.movementX||0,dy=e.movementY||0;
    c.lookYaw=clamp((c.lookYaw||0)-dx*0.006,-2.6,2.6);c.lookPitch=clamp((c.lookPitch||0)-dy*0.006,-0.9,0.7);});
  const up=e=>{if(!down||!game)return;const moved=Math.hypot(e.clientX-down.x,e.clientY-down.y),quick=performance.now()-down.t<350;game.cam.dragging=false;
    if(moved<7&&quick&&game.cam.mode==='cockpit'){const now=performance.now();if(now-(look.last||0)<320){game.cam.lookYaw=0;game.cam.lookPitch=0;}look.last=now;
      cockpitClick(game,e.clientX/W*2-1,-(e.clientY/H)*2+1);}down=null;};
  el.addEventListener('pointerup',up);el.addEventListener('pointercancel',()=>{down=null;if(game)game.cam.dragging=false;});})();
/* ---------- wiring ---------- */
function wire(){
  $('#btn-go').addEventListener('click',()=>{PLAN=null;startFlight();});wireMap();wireCareer();wireExplore();mbWire();
  wireMenu();
  $('#o-stats').addEventListener('change',e=>STATS.setOn(e.target.checked));$('#o-assist').addEventListener('change',e=>{progress.assist=e.target.checked;save();});$('#o-land').addEventListener('change',e=>{progress.landAssist=e.target.checked;save();});
  $('#o-invert').addEventListener('change',e=>{progress.invert=e.target.checked;save();});$('#o-sound').addEventListener('change',e=>{AU.init();AU.setOn(e.target.checked);});
  $('#o-units').addEventListener('change',e=>{progress.units=e.target.checked?'aviation':'metric';save();});
  $('#o-quality').addEventListener('change',e=>{progress.quality=e.target.value;save();CK.built=null;if(CK.group&&CK.group.parent)CK.group.parent.remove(CK.group);renderer.shadowMap.enabled=qual().shadows;resize();scene.traverse(o=>{if(o.material)o.material.needsUpdate=true;});});
  $('#pilot').addEventListener('change',e=>{progress.name=e.target.value.trim().slice(0,24);save();CLOUD.save();});
  $('#o-rumble').addEventListener('change',e=>{progress.rumble=e.target.checked;save();});$('#pad-hid').addEventListener('click',dsConnect);
  document.querySelectorAll('.version [data-v]').forEach(b=>b.addEventListener('click',()=>{try{localStorage.setItem('tu95-bear-version',b.dataset.v);}catch(e){}if(b.dataset.v==='2d')location.href='../?2d';}));
  document.querySelectorAll('.sr-pick .cats [data-cat]').forEach(b=>b.addEventListener('click',()=>{const c=b.dataset.cat;progress.cat=c;if((currentSpec().cat||'military')!==c){progress.plane=AIRCRAFT.find(a=>(a.cat||'military')===c).id;save();buildMenu();startAttract();}else{save();buildMenu();}}));
  $('#cloud-btn').addEventListener('click',()=>{CLOUD.user?CLOUD.signOut():CLOUD.signIn();});
  $('#r-retry').addEventListener('click',startFlight);$('#r-menu').addEventListener('click',toMenu);
  $('#p-resume').addEventListener('click',()=>pause(false));$('#p-restart').addEventListener('click',startFlight);$('#p-menu').addEventListener('click',toMenu);
  $('#p-assist').addEventListener('change',e=>{game.opts.assist=progress.assist=e.target.checked;save();});$('#p-land').addEventListener('change',e=>{game.opts.landAssist=progress.landAssist=e.target.checked;save();});
  $('#p-invert').addEventListener('change',e=>{progress.invert=e.target.checked;save();});
  $('#btn-pause').addEventListener('click',()=>pause(true));$('#btn-cam').addEventListener('click',cycleCam);$('#btn-time').addEventListener('click',()=>act('time'));$('#btn-skip').addEventListener('click',()=>act('skip'));$('#btn-push').addEventListener('click',()=>act('push'));$('#btn-final').addEventListener('click',()=>act('final'));
  addEventListener('resize',resize);}
/* ---------- loop ---------- */
let last=performance.now(),acc=0;
function step(g,dt){g.t+=dt;if(g.mode==='play'){stepPlane(g,dt);missionUpdate(g,dt);}stepFx(g,dt);
  if(g.status!=='play'&&!g.shown&&g.t>=g.endT&&g.mode==='play'){g.shown=true;showResult(g);}}
function frame(now){const dt=Math.min(0.05,(now-last)/1000);last=now;const g=game;
  // the app's banner: over the menus and the result card, never in a flight
  if(NATIVE&&now-(frame.bt||0)>300){frame.bt=now;APPADS.syncBanner(g&&(g.mode==='attract'&&!EX.on&&!drawerOpen()||!$('#result').classList.contains('hidden')));}
  readGamepad();
  if(g&&(g.mode==='play'||g.mode==='attract')){readKeys();const ts=g.timeScale||1;acc+=dt*ts;const h=1/120;let n=0;const cap=10*ts;while(acc>=h&&n<cap){step(g,h);acc-=h;n++;if(game!==g)break;}if(n>=cap)acc=0;}
  if(g){const p=g.plane;setAircraftState(g.A,p,dt);syncModel(g);
    const L=g.A.parts.lights;L.beacon.visible=Math.sin(g.t*7)>0.5;if(L.beacon2)L.beacon2.visible=Math.sin(g.t*7+2)>0.5;if(L.strobes){const on=(g.t%1.3)<0.07||((g.t-0.15)%1.3+1.3)%1.3<0.07;for(const s of L.strobes)s.visible=on;}
    if(g.mode==='play'){const r=!!g.M.route&&g.status==='play';const bt=$('#btn-time');if(bt.classList.contains('hidden')===r)show(bt,r);const lbl='×'+(g.timeScale||1);if(bt.textContent!==lbl)bt.textContent=lbl;show($('#btn-skip'),r&&REGION.icao!==g.M.route.dest);show($('#btn-push'),!!g.taxi&&g.taxi.state==='parked'&&g.status==='play');show($('#btn-final'),r&&!g.plane.onGround&&!(REGION.icao===g.M.route.dest&&g.ap&&g.ap.along<(FINAL_KM+4)*1000));}
    updateCamera(g,dt);updateCockpit(g,dt);g.ap=g.mode==='play'?approach(g):null;updatePapi(g);updateRunwayLights(g);
    const sd=W3.sunDir||new THREE.Vector3(0.5,0.85,0.35);sun.position.copy(p.pos).addScaledVector(sd,600);sun.target.position.copy(p.pos);
    W3.sky.position.copy(camera.position);updateFarWorld(camera);
    renderFrame();drawHUD(g);
    const active=g.mode==='play'&&p.alive;AU.update(p.rpm,p.v,!!g.warn&&active,active,!p.spec.prop,p.ab,p.spec.heli?p.spec.rotor.blades*p.spec.rotor.rpm/60*(p.spec.rotor.n||1):0);padFeedback(g);}
  requestAnimationFrame(frame);}
/* ---------- airport regions ---------- */
function loadScript(src){return new Promise((res,rej)=>{const s=document.createElement('script');s.src=src;s.onload=res;s.onerror=()=>rej(new Error('Could not load '+src));document.head.appendChild(s);});}
async function loadRegion(icao){const ap=AIRPORT_BY_ICAO[icao]||AIRPORTS[0];
  await ensureData(ap.icao);
  clearGame();setRegion(ap);REGION_OSM=window.TU95_OSM&&TU95_OSM[ap.icao]||null;CK.built=null;buildWorld();applySky('day');progress.region=ap.icao;save();
  scene.traverse(o=>{if(o.material)o.material.needsUpdate=true;});}
function boot(){
  if(!window.THREE){$('#loading').textContent='Couldn’t load the 3D engine. Check your connection and reload.';return;}
  renderer=new THREE.WebGLRenderer({canvas:glCanvas,antialias:true,logarithmicDepthBuffer:true});maxAniso=renderer.capabilities.getMaxAnisotropy();
  renderer.outputEncoding=THREE.sRGBEncoding;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;renderer.shadowMap.enabled=qual().shadows;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  camera=new THREE.PerspectiveCamera(60,1,0.5,60000);wire();
  loadRegion(progress.region||'OPLA').then(()=>{resize();startAttract();buildMenu();show($('#loading'),false);show($('#menu'),true);requestAnimationFrame(frame);CLOUD.init();APPADS.init();STATS.init();});}
window.__bear3d={get game(){return game;},STATS,APPADS,updateFarWorld,applySky,CLOUD,loadCareer,saveCareer,ECON,get CAREER(){return CAREER;},newCareer,jobsAt,jobQuote,canFly,startJob,buyAircraft,takeLoan,repairAircraft,sellAircraft,advanceDays,debug:()=>({obst:game&&obstacleH(game.plane.pos.x,game.plane.pos.z),grid:game&&W3.grid.get(gridKey(game.plane.pos.x,game.plane.pos.z)),boxes:game&&(W3.boxes.get(Math.floor(game.plane.pos.x/100)+","+Math.floor(game.plane.pos.z/100))||[]).length,apl:game&&approachLimit(game.plane.pos.x,game.plane.pos.z),onRw:game&&!!onRunway(game.plane.pos.x,game.plane.pos.z,200),pos:game&&[Math.round(game.plane.pos.x),Math.round(game.plane.pos.y),Math.round(game.plane.pos.z)],water:WATER.length,hills:HILLS.length,rivers:RIVERS.length,city:CITY_C.length,region:REGION.icao,meshes:scene.children.length,inW:inWater(geo(40.62,-73.82).x,geo(40.62,-73.82).z)}),planFlight,setPlan:P=>{PLAN=P;},loadRegion,skipToDescent,skipToFinal,cycleTime,AIRPORTS,get REGION(){return REGION;},get scene(){return scene;},get camera(){return camera;},get renderer(){return renderer;},buildAircraft,setAircraftState,apEngage,apArmApp,apAdjust,vspeeds,mass,step,IN,act,startFlight,newGame,AIRCRAFT,progress,save,ENDS,RWYS,setPlane:id=>{progress.plane=id;},startAttract,setMission:i=>{progress.mission=i;},taxiNet,pickStand,holdNodes,taxiPath,onPavement,get W3(){return W3;},get REGION_OSM(){return REGION_OSM;}};
boot();
})();
