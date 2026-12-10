/* ---------- helicopter flight model ---------- */
// A single "lumped" rotor, solved each step with blade-element thrust and momentum-theory inflow:
//   T = ½ρ a σ A (ΩR)² (θ/3 − λ/2),  λ = (vi + V⊥)/ΩR,  vi = T / (2ρA √(V∥² + (vi + V⊥)²))
// so hover, translational lift, climb, autorotation and the thrust loss of the vortex ring state all come out of the
// same two equations. Power is induced plus profile plus the rotor's share of pulling the airframe along, plus the tail
// rotor; the engines are governed to hold the rotor at 100% Nr until they run out of power, then the rotor droops.
// Three published numbers calibrate each type (see prepHeli): hover ceiling out of ground effect at maximum weight,
// fast cruise speed at maximum continuous power, and range on full tanks. Everything else follows.
// Controls: the collective is the "throttle" (W/S), the cyclic is the stick, the pedals are A/D.
// Flight assist works like a modern helicopter's stability system: attitude hold, hover hold at low speed, heading hold,
// and the collective keys command a climb or descent rate instead of moving the lever directly.
const HELI={a:5.7,sigma:0.075,cd0:0.011,thMin:-2*D2R,tail:1.08};
const rhoRatio=y=>rho(y)/1.225;
// Turboshaft power available, falling with density (approximate).
function heliPavail(sp,y,mcp){return(mcp?sp.mcp:sp.power)*Math.pow(rhoRatio(y),0.8);}
// Steady-state rotor solution for a thrust demand: returns induced velocity and power at speed V (level) and density r.
function heliPower(sp,T,V,r,ki,f){const A=sp.rotorA,vh2=T/(2*r*A);const vi=Math.sqrt(Math.max(0,-V*V/2+Math.sqrt(V*V*V*V/4+vh2*vh2)));
  const mu=V/sp.tipSpeed;return HELI.tail*((ki||sp.ki)*T*vi+sp.P0*(r/1.225)*(1+4.65*mu*mu))+0.5*r*V*V*V*(f===undefined?sp.f:f);}
function prepHeli(a){
  a.cat='heli';a.engType='turboshaft';a.prop=false;a.fixedGear=a.gear!=='retract';
  const R=a.rotor.D/2;a.rotorR=R;a.rotorA=Math.PI*R*R*(a.rotor.n||1)*(a.rotor.n>1?a.rotor.overlap||0.9:1);a.tipSpeed=a.rotor.rpm*2*Math.PI/60*R;
  a.P0=HELI.sigma*HELI.cd0/8*1.225*a.rotorA*Math.pow(a.tipSpeed,3);
  const W=a.mtow*G;
  // induced-power factor from the published hover ceiling out of ground effect at maximum weight
  const rh=rho(a.hoge-ELEV),vh=Math.sqrt(W/(2*rh*a.rotorA));a.ki=clamp((heliPavail(a,a.hoge-ELEV)/HELI.tail-a.P0*rh/1.225)/(W*vh),1.05,1.7);
  // equivalent flat-plate drag area from the published fast cruise at maximum continuous power (sea level)
  const Vc=a.cruiseKt*KT/3.6;a.f=clamp((a.mcp-heliPower(a,W,Vc,1.225,a.ki,0))/(0.5*1.225*Vc*Vc*Vc),0.4,12);
  // collective range: hover at maximum weight at sea level near 62% collective
  a.K1=0.5*1.225*HELI.a*HELI.sigma*a.rotorA*a.tipSpeed*a.tipSpeed;
  const thH=3*(W/a.K1+Math.sqrt(W/(2*1.225*a.rotorA))*a.ki/a.tipSpeed/2);a.thMax=HELI.thMin+(thH-HELI.thMin)/0.62;
  // fuel: the published range on full tanks at fast cruise (no reserve), as a power-specific consumption
  a.psfc=a.fuelCap/(a.rangeKm*1000/Vc)/a.mcp;
  // values the rest of the game reads from every aircraft
  a.flaps=[{n:'Up',pos:0}];a.toFlap=0;a.ldgFlap=0;a.vrefFlap=0;a.flapCl=0;a.flapClmax=0;a.flapExp=1;
  a.vne=a.vneKt*KT;a.vmo=a.vneKt;a.vmoKmh=a.vne;a.flapMax=a.vne;a.mlw=a.mlw||a.mtow;a.span=a.rotor.D;a.S=a.rotorA;
  a.T=W*1.0;a.appKmh=Math.round(70*KT/5)*5;a.rotKmh=0;a.tailLim=0.35;a.sinkMax=a.gear==='skids'?3.0:3.6;a.mainX=0;a.noseX=a.noseX||0;
  a.cruise={alt:a.cruiseAlt||1500,mach:Vc/340,ld:5,kmh:a.cruiseKt*KT};
  const L=loadout(a,'takeoff');a.toMass=a.oew+L.payload+L.fuel;a.ldgMass=a.toMass;
  a.maxPitch=a.maxPitch||0.32;a.maxBank=a.maxBank||0.55;a.yawRate=a.yawRate||0.8;
}
// Collective for a steady hover at this weight and height, used to start a flight trimmed.
function heliHoverCollective(sp,m,y){const W=m*G,r=rho(y),vi=Math.sqrt(W/(2*r*sp.rotorA))*sp.ki;const th=3*(W/(sp.K1*r/1.225)+vi/sp.tipSpeed/2);return clamp((th-HELI.thMin)/(sp.thMax-HELI.thMin),0,1);}
function heliHold(p){p.hold={hdg:p.hdg,pitch:p.pitch};}
function placeHeliGround(p,x,z,hdgDeg){p.hdg=hdgDeg*D2R;p.pitch=0;p.bank=0;p.q.copy(quatFrom(p.hdg,0,0));const gl=heliGroundAt(x,z);p.pos.set(x,gl+p.spec.gearH,z);p.vel.set(0,0,0);
  p.onGround=true;p.gearDown=true;p.gearPos=1;p.flapIdx=0;p.flapPos=0;p.thr=0;p.rpm=1;p.nr=1;p.vi=0;axes(p);heliHold(p);}
function placeHeliAir(p,x,z,agl,hdgDeg,kmh){const sp=p.spec,v=Math.min(kmh,sp.cruise.kmh)/3.6;p.pos.set(x,agl,z);p.hdg=hdgDeg*D2R;p.onGround=false;p.gearDown=sp.fixedGear;p.gearPos=sp.fixedGear?1:0;
  p.flapIdx=0;p.flapPos=0;p.rpm=1;p.nr=1;
  // trim: nose down just enough for the rotor to pull against the drag at this speed
  const W=mass(p)*G,D=0.5*rho(agl)*v*v*sp.f;p.pitch=-Math.atan2(D,W)+0.02;p.q.copy(quatFrom(p.hdg,p.pitch,0));axes(p);
  p.vel.set(Math.sin(p.hdg)*v,0,-Math.cos(p.hdg)*v);const T=Math.hypot(W,D);
  const vi=Math.sqrt(Math.max(0,-v*v/2+Math.sqrt(v*v*v*v/4+Math.pow(T/(2*rho(agl)*sp.rotorA),2))))*sp.ki,Vax=p.vel.dot(p.U);
  p.vi=vi;p.thr=clamp(((3*(T/(sp.K1*rhoRatio(agl))+(vi+Vax)/sp.tipSpeed/2))-HELI.thMin)/(sp.thMax-HELI.thMin),0,1);heliHold(p);}
// the surface under a point: ground, hills, or a roof you can land on
function heliGroundAt(x,z){return Math.max(HILLS.length?terrainH(x,z):0,obstacleH(x,z));}
function stepHeli(g,dt){
  const p=g.plane,sp=p.spec,ctl=g.mode==='play'&&g.status==='play',assist=g.opts.assist||p.ap.on;
  const MASS=mass(p),W=MASS*G;p.m=MASS;axes(p);if(!p.hold)heliHold(p);
  if(p.nr===undefined){p.nr=p.rpm||1;p.vi=0;}
  p.gearPos+=clamp((p.gearDown?1:0)-p.gearPos,-dt/(sp.gearT||5),dt/(sp.gearT||5));
  const va=_v.copy(p.vel).sub(g.wind),Va=va.length(),r=rho(p.pos.y),air=isa(p.pos.y);
  let pin=ctl?IN.pitch:0,rin=ctl?IN.roll:0,yin=ctl?IN.yaw:0;
  // --- collective: direct (assist off), or a climb-rate command with the keys (assist on) ---
  const thrBefore=p.thr;let vsCmd=null;
  if(ctl){if(IN.thrSet!==null)p.thr=IN.thrSet;
    else if(assist&&!p.onGround){vsCmd=(IN.thrUp?1:0)-(IN.thrDown?1:0);}
    else{if(IN.thrUp)p.thr=Math.min(1,p.thr+0.35*dt);if(IN.thrDown)p.thr=Math.max(0,p.thr-0.35*dt);}}
  // autopilot: attitude, heading and collective
  let apc=null;if(ctl&&p.ap.on){apc=apHeli(g,dt,{pin,rin,yin,thrMoved:IN.thrSet!==null||(!assist&&p.thr!==thrBefore)||(assist&&vsCmd!==0&&vsCmd!==null)});if(apc){pin=0;rin=0;yin=0;}}
  if(g.mode==='attract'){pin=0;rin=0;yin=0;}
  let vsT=apc?apc.vs:vsCmd!==null?vsCmd*Math.min(6,sp.roc||6):null;
  // vortex ring protection: at low airspeed the commanded descent stays below a quarter of the hover induced
  // velocity (the state sets in at about 0.35 of it), opening up to the full rate as forward speed builds
  if(vsT!==null&&vsT<0&&!apc){const vh=Math.sqrt(MASS*G/(2*r*sp.rotorA)),gsA=Math.hypot(va.x,va.z);vsT=Math.max(vsT,-lerp(0.25*vh,Math.min(6,sp.roc||6),smooth((gsA-8)/8)));}
  // landing assist: the lower you are, the slower the descent you can command
  if(vsT!==null&&!apc&&g.opts.landAssist)vsT=Math.max(vsT,-(0.7+Math.max(0,p.agl)*0.3));
  if(vsT!==null&&!p.onGround){const hov=heliHoverCollective(sp,MASS,p.pos.y)/Math.max(0.4,Math.cos(p.bank)*Math.cos(p.pitch));
    p.colI=clamp((p.colI||0)+(vsT-p.vs)*0.02*dt,-0.25,0.25);p.thr=clamp(lerp(p.thr,hov*(Va>18?0.9:1)+(vsT-p.vs)*0.035+p.colI,Math.min(1,dt*4)),0,1);}
  else p.colI=0;
  // a landing hint: coming down low while still moving fast usually ends nose-first in the ground
  p.hintT=Math.max(0,(p.hintT||0)-dt);
  if(ctl&&g.mode==='play'&&!p.onGround&&!apc&&p.agl<80&&p.vs<-1&&Math.hypot(p.vel.x,p.vel.z)>11&&!p.hintT){p.hintT=12;
    toast(g,`Too fast to land. Lift the nose with ${progress.invert?'↓':'↑'} to slow to a hover, then hold S to let down (${progress.invert?'↑':'↓'} tilts the nose down). Or press X: the autopilot flies the approach and lands.`);}
  // landing assist: cushion the last few metres (limit the sink rate to about 1 m/s)
  if(ctl&&g.opts.landAssist&&!p.onGround&&p.agl<5&&p.vs<-1.1&&!apc){p.thr=Math.max(p.thr,heliHoverCollective(sp,MASS,p.pos.y)*1.05);}
  // --- rotor: inflow, thrust and power ---
  const Vax=va.dot(p.U),Vin=Math.sqrt(Math.max(0,Va*Va-Vax*Vax));
  const th=HELI.thMin+p.thr*(sp.thMax-HELI.thMin),nr=p.nr,OR=sp.tipSpeed*nr,K1=sp.K1*(r/1.225)*nr*nr;
  const z=Math.max(0.1,p.agl+sp.gearH+(sp.rotorY||2)),kge=z<sp.rotorR*2?clamp(1-Math.pow(sp.rotorR/(4*z),2),0.6,1):1;
  let vi=p.vi||0,T=0;
  for(let k=0;k<3;k++){T=Math.max(0,K1*(th/3-(vi*kge*sp.ki+Vax)/(2*OR)));const den=Math.max(Math.hypot(Vin,vi+Vax),0.3*Math.sqrt(W/(2*r*sp.rotorA)));vi=lerp(vi,T/(2*r*sp.rotorA*den),0.6);}
  p.vi=vi;
  // vortex ring state: descending into your own downwash at low speed costs thrust
  const vh=Math.sqrt(Math.max(1,T)/(2*r*sp.rotorA)),vrs=Vin<12?smooth((-Vax/vh-0.35)/0.35)*smooth((1.6-(-Vax/vh))/0.5)*(1-Vin/12):0;
  p.vrs=vrs;T*=1-0.3*vrs;
  const mu=Va/sp.tipSpeed,Preq=HELI.tail*(T*(vi*kge*sp.ki+Vax)+sp.P0*(r/1.225)*nr*nr*nr*(1+4.65*mu*mu));
  const running=p.engineMax>0&&p.fuelKg>0,Pav=running?heliPavail(sp,p.pos.y)*p.engineMax:0;
  // the governor holds Nr; above the power available the rotor droops
  const Peng=clamp(Preq+4*(1-nr)*sp.power,0,Pav);p.peng=Peng;p.torque=Peng/sp.mcp;
  p.nr=clamp(nr+(Peng-Preq)/(sp.power*2.2*Math.max(0.3,nr))*dt,0,1.08);p.rpm=p.nr;
  if(running){p.ff=sp.psfc*Math.max(Peng,sp.mcp*0.12);p.fuelKg=Math.max(0,p.fuelKg-p.ff*dt);p.fuel=p.fuelKg/sp.fuelCap;}else p.ff=0;
  // --- forces: rotor thrust along the mast, drag of the airframe, the rotor's in-plane damping ---
  const Fv=V().addScaledVector(p.U,T);Fv.y-=W;
  if(Va>0.1)Fv.addScaledVector(va,-0.5*r*Va*sp.f);
  const vR=va.dot(p.R),vU=va.dot(p.U);Fv.addScaledVector(p.R,-0.5*r*Math.abs(vR)*vR*sp.f*3).addScaledVector(p.U,-0.5*r*Math.abs(vU)*vU*sp.f*1.5);
  const vF=va.dot(p.F);Fv.addScaledVector(p.F,-vF*T/sp.tipSpeed*0.25).addScaledVector(p.R,-vR*T/sp.tipSpeed*0.25);
  const att=attitude(p);p.alpha=0;p.beta=Va>3?Math.asin(clamp(vR/Va,-1,1)):0;p.stalled=false;p.mach=Va/air.a;p.ias=Va*Math.sqrt(r/1.225);p.tas=Va;p.thrust=T;
  // --- attitude: cyclic and pedals ---
  const gv=p.vel,gF=gv.x*Math.sin(att.hdg)-gv.z*Math.cos(att.hdg),gR=gv.x*Math.cos(att.hdg)+gv.z*Math.sin(att.hdg);
  let tPitch,tBank;
  if(apc){tPitch=apc.pitch;tBank=apc.bank;}
  else if(assist){
    const centred=Math.abs(pin)<0.05&&Math.abs(rin)<0.05,gs=Math.hypot(gF,gR),hp=p.hold.pitch;
    // hover hold takes over at low speed unless the pilot left the nose pitched to fly somewhere; a nose-up attitude near a stop also hands over
    const slow=gs<11&&(Math.abs(hp)<0.05||(hp>0&&gF<3)||(hp<0&&gF<-3));
    if(centred&&slow&&!p.onGround){tPitch=clamp(gF*0.035,-0.14,0.14)+0.02;tBank=clamp(-gR*0.05,-0.18,0.18);p.hold.pitch=tPitch;}
    else{if(Math.abs(pin)>=0.05)p.hold.pitch=att.pitch;tPitch=Math.abs(pin)<0.05?p.hold.pitch:clamp(att.pitch+pin*0.6,-sp.maxPitch,sp.maxPitch*0.8);tBank=rin*sp.maxBank;}}
  let dP,dR,dY;
  const rate=sp.cyclicRate||0.6;
  if(tPitch!==undefined){dP=clamp((tPitch-att.pitch)*2.6,-rate*0.6,rate*0.6);dR=clamp((tBank-att.bank)*3,-rate,rate);}
  else{dP=pin*rate*0.55-att.pitch*0.08;dR=rin*rate;}
  // yaw: pedals; heading hold and turn coordination with the assist (or the autopilot); torque reaction without it
  if(apc&&apc.yaw!==null)yin=apc.yaw;
  const coord=Va>18?G*Math.tan(att.bank)/Math.max(Va,18):0;
  if(Math.abs(yin)>0.05||!assist){dY=yin*sp.yawRate;p.hold.hdg=att.hdg;if(!assist&&!sp.tandem)dY-=(p.torque-0.55)*0.25*clamp(1-Va/35,0,1);}
  else{dY=Va>18?coord:clamp(wrapPi(p.hold.hdg-att.hdg)*1.5,-sp.yawRate*0.5,sp.yawRate*0.5);if(Va>18)p.hold.hdg=att.hdg;}
  // the tail fin weathervanes into the airflow at speed
  dY+=p.beta*clamp(Va/25,0,1)*1.6*(assist?1:0.6);
  if(p.onGround){
    // on the ground: skids hold firm, wheels roll; the aircraft only turns and slides when the rotor carries most of the weight
    const light=clamp(T*p.U.y/W,0,1);dY*=sp.gear==='skids'?Math.pow(light,3):1;
    p.hdg+=dY*dt;p.pitch+=(0-p.pitch)*Math.min(1,dt*4);p.q.copy(quatFrom(p.hdg,p.pitch,0));axes(p);
    const N=Math.max(0,W-T*p.U.y),fh=V().set(Fv.x,0,Fv.z);
    const brake=ctl&&(IN.brake||sp.gear==='skids'),mu=sp.gear==='skids'?0.5:brake?0.4:0.02;
    const hv=V().set(p.vel.x,0,p.vel.z),hs=hv.length();
    if(hs>0.02)fh.addScaledVector(hv,-mu*N/hs);else if(fh.length()<mu*N)fh.set(0,0,0);
    p.vel.y=0;p.vel.addScaledVector(fh,dt/MASS);const ns=V().set(p.vel.x,0,p.vel.z);if(ns.dot(hv)<0&&hs<0.3)p.vel.set(0,0,0);
    p.pos.addScaledVector(p.vel,dt);const gl=heliGroundAt(p.pos.x,p.pos.z);p.pos.y=gl+sp.gearH;p.brake=brake&&hs>0.5;
    if(T*p.U.y>W*1.01&&ctl){p.onGround=false;p.vel.y=0.2;p.liftT=1.5;heliHold(p);if(g.flags.landed)g.flags.landed=false;if(g.mode==='play')toast(g,'Lifted off');}
    finishStep(p);if(g.mode!=='play')return;
    if(!onPavement(p.pos.x,p.pos.z)&&inWater(p.pos.x,p.pos.z))return crash(g,'You set down on the water.');
    return;}
  p.q.multiply(_q.setFromAxisAngle(AX.z,dP*dt));p.q.multiply(_q.setFromAxisAngle(AX.x,dR*dt));p.q.multiply(_q.setFromAxisAngle(AX.y,-dY*dt));p.q.normalize();axes(p);
  p.cin={pin:tPitch!==undefined?clamp((tPitch-att.pitch)*3,-1,1):pin,rin:tBank!==undefined?clamp((tBank-att.bank)*2,-1,1):rin,yin};
  p.vel.addScaledVector(Fv,dt/MASS);p.pos.addScaledVector(p.vel,dt);p.brake=false;if(p.liftT>0)p.liftT-=dt;
  finishStep(p);
  if(g.mode==='play'&&p.nr<0.7)return crash(g,'The rotor slowed down too far and stopped lifting. Watch the rotor speed (Nr): lower the collective as soon as it starts to droop.');
  heliContact(g);
}
// Touching down: on the skids or wheels, gently, level and nearly stopped; anything else is a crash.
function heliContact(g){const p=g.plane,A=g.A,sp=p.spec;if(!p.alive)return;
  let low=null,lowPen=0,body=null;
  for(const pt of A.pts.gear){localToWorld(p,pt,_w);const gl=heliGroundAt(_w.x,_w.z),pen=gl-_w.y;if(pen>=0&&(!low||pen>lowPen)){low={x:_w.x,z:_w.z,gl};lowPen=pen;}}
  for(const pt of A.pts.body){localToWorld(p,pt,_w);const gl=heliGroundAt(_w.x,_w.z);if(_w.y<gl){body={k:pt[3],x:_w.x,z:_w.z,roof:obstacleH(_w.x,_w.z)>0};break;}}
  if(g.mode==='attract'){if(low||body){p.pos.y+=Math.max(lowPen,0.05);p.vel.y=Math.max(0,p.vel.y);}return;}
  if(body){if(body.roof&&body.k!=='rotor')return crash(g,'You flew into a building. Keep well clear of rooftops unless you are landing on one, and come in slowly.');
    if(body.k==='rotor')return crash(g,'The main rotor hit the ground or a building. Keep the disc level near the ground and well clear of obstacles.');
    if(body.k==='tail')return crash(g,'The tail hit the ground. Keep the nose from rising too far when you flare to stop.');
    return crash(g,'You flew into the ground. Watch the height and the climb rate, and raise the collective earlier.');}
  if(!low)return;
  // just after lifting off, the wheels or skids can brush the ground again: keep them on top without counting a landing
  if(p.liftT>0&&p.vel.y>-1){p.pos.y+=lowPen+0.001;if(p.vel.y<0)p.vel.y=0;return;}
  const sink=-p.vel.y,att=attitude(p),gs=Math.hypot(p.vel.x,p.vel.z);
  if(inWater(low.x,low.z)&&!onPavement(low.x,low.z))return crash(g,'You came down in the water.');
  if(p.gearPos<0.97)return crash(g,p.gearPos<0.05?'You landed with the wheels still up. Lower the gear (G) before landing.':'The gear wasn’t fully down. Lower it earlier: it takes a few seconds.');
  if(sink>sp.sinkMax)return crash(g,`The landing was far too hard (${sink.toFixed(1)} m/s). Raise the collective in the last few metres so you settle at under 1 m/s.`);
  if(Math.abs(att.bank)>0.2)return crash(g,'One side touched first and the helicopter rolled over. Keep the disc level when you set down.');
  if(att.pitch>0.3||att.pitch<-0.2)return crash(g,'You touched down at too steep an angle. Level the nose before landing.');
  const lim=sp.gear==='skids'?6:15;if(gs>lim)return crash(g,`You touched down moving at ${Math.round(gs*3.6)} km/h and the ${sp.gear==='skids'?'skids dug in':'gear failed'}. Come to a hover, then set down slowly.`);
  // uneven surface: the far corners of the gear must sit within about half a metre of each other
  let hi=-1e9,lo=1e9;for(const pt of A.pts.gear){localToWorld(p,pt,_w);const gl=heliGroundAt(_w.x,_w.z);hi=Math.max(hi,gl);lo=Math.min(lo,gl);}
  if(hi-lo>0.6)return crash(g,'You set down across an edge and the helicopter tipped over. Land on a flat surface.');
  p.onGround=true;g.flags.landed=true;p.pitch=0;p.hdg=att.hdg;p.q.copy(quatFrom(p.hdg,0,0));p.vel.y=0;p.vel.multiplyScalar(0.5);p.pos.y=hi+sp.gearH;axes(p);
  const rw=onRunway(p.pos.x,p.pos.z,3);let off=1e9;for(const r of RWYS){const l=rwLocal(r,p.pos.x,p.pos.z);if(l.along>-300&&l.along<r.len+300)off=Math.min(off,Math.abs(l.cross));}
  g.stats.sink=Math.max(0,sink);g.stats.offset=off<1e8?off:0;g.stats.rw=rw;g.stats.heliPad=!rw;g.stats.tdKmh=gs*3.6;g.stats.heavy=false;g.stats.landedEnd=true;
  toast(g,sink<1?`Smooth touchdown, ${sink.toFixed(1)} m/s`:sink<2?`Firm touchdown, ${sink.toFixed(1)} m/s`:`Hard touchdown, ${sink.toFixed(1)} m/s`);
  // settle: the collective comes down so the rotor no longer carries the weight
  if(g.flags.flew&&g.opts.assist)p.thr=Math.min(p.thr,heliHoverCollective(sp,p.m,p.pos.y)*0.55);if(p.ap.on)apOff(g,'On the ground. Autopilot off');
  AU.clunk();padPulse(clamp(sink/2,0.2,1),clamp(sink/3,0.1,0.8),sink>1.5?240:140);}
// The helicopter autopilot (as on a four-axis AFCS): heading, NAV or localiser by bank; speed by pitch attitude;
// altitude, glide path and the final descent by collective. In approach mode it slows down along the 3° path to a
// hover over the touchdown point 300 m past the threshold, then lets down at about 1 m/s and hands back on the ground.
// Returns the attitude it wants (pitch, bank), a climb rate for the collective, and pedal input at low speed.
function apHeli(g,dt,inp){const p=g.plane,sp=p.spec,a=p.ap;
  if(Math.abs(inp.pin)>0.5||Math.abs(inp.rin)>0.5){a.override+=dt;if(a.override>0.25){apOff(g,'Autopilot disconnected: you took the controls');return null;}}else a.override=0;
  if(inp.thrMoved&&!a.land){apOff(g,'Autopilot off: you moved the collective');return null;}
  const att=attitude(p),gv=p.vel,gF=gv.x*Math.sin(att.hdg)-gv.z*Math.cos(att.hdg),gR=gv.x*Math.cos(att.hdg)+gv.z*Math.sin(att.hdg),ias=p.ias*3.6;
  if(a.vnav&&g.nav&&!a.gs){a.alt=g.nav.altT;a.spd=Math.min(g.nav.spdT,sp.cruise.kmh);}
  let spdT=Math.min(a.spd,sp.vne*0.93),vsCmd,bankCmd,yaw=null,hover=false;const agl=p.agl,e=a.end;
  let along=0,lat=0;if(e){const rx=p.pos.x-e.T.x,rz=p.pos.z-e.T.z;along=-(rx*e.dx+rz*e.dz);lat=rx*(-e.dz)+rz*e.dx;}
  if(a.app&&e){const locDev=Math.atan2(lat,along+e.rw.len)*R2D;
    if(!a.loc&&Math.abs(locDev)<4&&along>-200&&Math.abs(wrapPi(p.hdg-e.hdg*D2R))<1.2){a.loc=true;a.lat='LOC';toast(g,'Localiser captured');}
    const togo=along+300,gsDev=Math.atan2(agl,Math.max(1,togo))*R2D-3;
    if(a.loc&&!a.gs&&gsDev>-0.5&&gsDev<1.5&&togo>600){a.gs=true;a.vert='G/S';toast(g,sp.fixedGear?'Glide path captured':'Glide path captured. Lower the gear');}
    if(a.gs){spdT=Math.min(spdT,clamp(togo*0.035+12,0,140));if(togo<120){hover=true;if(!a.land&&Math.hypot(gF,gR)<2.5){a.land=true;a.vert='LAND';toast(g,'Over the spot: letting down');}}}}
  // lateral
  const rh=e?e.hdg*D2R:0,track=Math.atan2(p.vel.x,-p.vel.z);
  if(hover){// hold the spot over the centreline: bank against the cross-track drift and line up with the runway
    bankCmd=clamp(-(lat*0.02+gR*0.08),-0.15,0.15);yaw=clamp(wrapPi(rh-att.hdg)*1.5,-0.6,0.6);a.lat='HOVER';}
  else if(a.lat==='NAV'&&g.nav){bankCmd=clamp(wrapPi(g.nav.track-track)*1.2,-20*D2R,20*D2R);a.hdg=Math.round(((g.nav.track*R2D)+360)%360);}
  else if(a.lat==='LOC'&&e){const want=rh-clamp(lat*0.006,-0.5,0.5);bankCmd=clamp(wrapPi(want-track)*2,-0.3,0.3);if(p.v<15)yaw=clamp(wrapPi(rh-att.hdg)*1.2,-0.6,0.6);}
  else bankCmd=clamp(wrapPi(a.hdg*D2R-att.hdg)*1.2,-20*D2R,20*D2R);
  if(p.v<12&&!hover&&a.lat!=='LOC'){yaw=clamp(wrapPi(a.hdg*D2R-att.hdg)*1.2,-0.6,0.6);bankCmd=clamp(-gR*0.08,-0.12,0.12);}
  // speed by pitch: accelerate or slow at up to about 1.5 m/s², nose down against the drag at speed
  const r=rho(p.pos.y),V=Math.max(0,gF),D=0.5*r*V*V*sp.f;let acc=clamp((spdT/3.6-gF)*0.25,-1.5,1.5);
  if(hover){const togo=e?along+300:0;acc=clamp(-togo*0.04-gF*0.5,-1.5,1.2);}
  const pitchCmd=clamp(-Math.atan2(acc*p.m+D,p.m*G)+0.02,-sp.maxPitch*0.7,sp.maxPitch*0.6);
  // vertical
  if(a.land){vsCmd=agl>4?-1.2:-0.55;}
  else if(a.gs){const ht=Math.max(10,(along+300)*Math.tan(3*D2R));vsCmd=-Math.max(0,gF)*Math.sin(3*D2R)+clamp((ht-agl)*0.15,-3,3);}
  else{const h=p.pos.y+ELEV,err=a.alt-h;vsCmd=clamp(err*0.1,-6,Math.min(sp.roc||7,8)*0.8);a.vert=Math.abs(err)<15?'ALT':err>0?'CLB':'DES';}
  a.fdR=bankCmd;a.fdP=pitchCmd;
  return{pitch:pitchCmd,bank:bankCmd,vs:vsCmd,yaw};}
