/* ---------- business jets ---------- */
// Five long-range and light business jets, specs as for the airliners; the detailed models come from c_jetmodel.js.
// Weights, fuel, wing areas, spans, lengths, thrust, VMO and MMO are from the UK CAA and EASA type certificate data
// sheets (Gulfstream GVI and GVII, Bombardier BD-700-2A12, Dassault Falcon 7X/8X, Embraer EMB-505) and the makers' published
// specifications; basic operating weights from the makers or Aviation Week. Where the reference landing speed, flap
// detents or flap limit speeds are not published they are estimates from type training material, as noted below.
// Body shapes, window counts and positions, nacelle and tail positions are approximate, from published three-views.
// cruise.ld and sfcK set the fuel burn so the range on full tanks is about the published range plus reserves.
// Each wears its own invented paint scheme: no operator liveries and no manufacturer logos.
const BJ_COMMON={cat:'bizjet',hd:true,prop:false,engType:'turbofan',cockpitType:'bizjet',cd0:0.018,cl0:0.2,clmax:1.3,inc:0.035,spoilers:true,rev:0.3,gearT:7,flapRate:0.12,spool:0.4,oswald:0.8,brakeMu:0.42,gearCd:0.02};
const BJ_FLAPS=(list)=>[{n:'Up',pos:0}].concat(list.map(([n,pos,vfe])=>({n:String(n),pos,vfe:vfe*KT})));
const BIZJETS=[
 {id:'g650',name:'G650ER',family:'Gulfstream G650',nick:'Extended Range',role:'Ultra-long-range business jet',maker:'gulfstream',
  feel:'Fast, smooth and very long-legged. Light on the controls for its size, with a high approach speed: plan the descent early.',
  // Vref: about 120 kt at 29.7 t from a pilot report, scaled to the maximum landing weight (estimate). Flaps and VFE from G450 training notes (estimate).
  cruise:{alt:12500,ld:16,mach:0.85},oew:24494,mtow:46991,mlw:37874,fuelCap:21863,payload:2948,pax:13,S:119.2,span:30.36,len:30.41,T:2*75200,engines:2,
  vrefKt:135,vmo:340,mmo:0.925,mdd:0.9,pitch:0.22,roll:0.6,rotRate:0.06,
  flaps:BJ_FLAPS([[10,0.3,250],[20,0.55,220],[39,1,180]]),toFlap:1,ldgFlap:3,
  gearH:2.1,mainX:-0.8,noseX:12.1,
  geo:{ws:[0.56,0.92,0.4],nose:15.0,D:2.6,H:2.72,noseL:4.2,tailL:12.5,cyNose:-0.2,
   wing:{y:-0.9,LE:36,dih:3,b:15.18,r0:1.3,cr:6.6,zk:0.35,ck:3.9,ct:1.4,t:0.11,tip:'winglet',tipH:1.6},
   eng:[{aft:true,x:-9.3,y:0.55,z:2.35,len:5.0,d:1.55}],
   fin:{cr:5.2,ct:2.6,h:4.6,sweep:45},stab:{b:5.3,cr:2.6,ct:1.2,sweep:33,dih:-2,onFin:1},
   gear:{nose:2,noseR:0.3,mains:[{x:-0.8,z:2.08,bogie:'2',r:0.48}]},
   doors:[0.1],doorLeft:true,win:{n:8,w:0.66,h:0.5,from:5.0,to:14.0},ftf:2,cockpitEye:[2.4,2.65]},
  livery:{base:'#f4f5f6',sweep:'#16233f',gloss:true,e0:0.1,e1:0.21,e2:0.07,from:0.02,lines:[{gap:0.1,w:0.06,col:'#c8a45d'}],
   tail:{grad:['#1c2c4f','#0d162b'],stripes:[['#c8a45d',0.12,0.03]]}}},
 {id:'g500',name:'G500',family:'Gulfstream G500',nick:'Symmetry',role:'Large-cabin business jet',maker:'gulfstream',cockpitType:'sidestick',
  feel:'Fly-by-wire with linked active sidesticks. Quick and nimble for a big cabin, and steady on the approach.',
  // Weights, VMO/MMO and the ceiling are from UK CAA TCDS UK.TC.A.00026 (GVII-G500); take-off thrust 6,863 daN per PW814GA
  // engine from EASA TCDS IM.E.096. Basic operating weight (46,850 lb), usable fuel (30,250 lb), length (91 ft 2 in) and
  // span (86 ft 4 in) are Gulfstream figures. Wing area, Vref, flap speeds and gear positions are estimates.
  // sfcK sets the range on full tanks near the published 5,300 nm at Mach 0.85 plus reserves.
  cruise:{alt:12500,ld:16,mach:0.85},sfcK:1.15,oew:21251,mtow:36106,mlw:29189,fuelCap:13721,payload:2381,pax:13,S:87.5,span:26.31,len:27.79,T:2*68630,engines:2,
  vrefKt:128,vmo:340,mmo:0.925,mdd:0.9,pitch:0.23,roll:0.62,rotRate:0.062,
  flaps:BJ_FLAPS([[10,0.3,250],[20,0.55,220],[39,1,180]]),toFlap:1,ldgFlap:3,
  gearH:2.0,mainX:-0.8,noseX:11.0,
  geo:{ws:[0.56,0.92,0.4],nose:13.6,D:2.5,H:2.6,noseL:3.9,tailL:11.5,cyNose:-0.2,
   wing:{y:-0.85,LE:36,dih:3,b:13.15,r0:1.25,cr:5.6,zk:0.35,ck:3.4,ct:1.2,t:0.11,tip:'winglet',tipH:1.45},
   eng:[{aft:true,x:-8.6,y:0.55,z:2.2,len:4.3,d:1.42}],
   fin:{cr:4.8,ct:2.4,h:4.3,sweep:45},stab:{b:5.0,cr:2.4,ct:1.1,sweep:33,dih:-2,onFin:1},
   gear:{nose:2,noseR:0.28,mains:[{x:-0.8,z:2.0,bogie:'2',r:0.45}]},
   doors:[0.1],doorLeft:true,win:{n:7,w:0.66,h:0.5,from:4.8,to:12.6},ftf:2,cockpitEye:[2.3,2.55]},
  livery:{base:'#f2f3f4',sweep:'#30415a',gloss:true,e0:0.1,e1:0.2,e2:0.07,from:0.02,lines:[{gap:0.09,w:0.05,col:'#b8763f'}],
   tail:{grad:['#3a4d68','#1b2637'],stripes:[['#b8763f',0.12,0.03]]}}},
 {id:'gl7t',name:'Global 7500',family:'Bombardier Global',nick:'Global',role:'Ultra-long-range business jet',maker:'bombardier',
  feel:'The longest-range of the five, and very stable. Its slatted wing lets it approach slower than you’d expect for the size.',
  // VMO is not published (estimate, as on the Global 6000). Vref and flap speeds are estimates from Global Express-family values.
  cruise:{alt:13100,ld:16.5,mach:0.85},oew:27987,mtow:52095,mlw:39735,fuelCap:23519,payload:2631,pax:14,S:116.5,span:31.7,len:33.8,T:2*84160,engines:2,
  vrefKt:130,vmo:340,mmo:0.925,mdd:0.9,pitch:0.21,roll:0.55,rotRate:0.058,
  flaps:BJ_FLAPS([[6,0.2,210],[16,0.5,210],[30,1,185]]),toFlap:2,ldgFlap:3,
  gearH:2.15,mainX:-0.8,noseX:13.7,
  geo:{ws:[0.56,0.92,0.42],slats:6,nose:16.7,D:2.69,H:2.8,noseL:4.4,tailL:13.5,cyNose:-0.2,
   wing:{y:-0.95,LE:37,dih:3,b:15.0,r0:1.35,cr:6.4,zk:0.33,ck:3.9,ct:1.3,t:0.11,tip:'winglet',tipH:2.0},
   eng:[{aft:true,x:-10.8,y:0.6,z:2.45,len:5.6,d:1.65}],
   fin:{cr:5.6,ct:2.8,h:4.9,sweep:42},stab:{b:5.4,cr:2.7,ct:1.2,sweep:32,dih:-2,onFin:1},
   gear:{nose:2,noseR:0.3,mains:[{x:-0.8,z:2.1,bogie:'2',r:0.5}]},
   doors:[0.09],doorLeft:true,win:{n:12,w:0.42,h:0.5,from:5.6,to:19.6},ftf:2,cockpitEye:[2.5,2.7]},
  livery:{base:'#f3f3f2',sweep:'#2c3136',gloss:true,e0:0.09,e1:0.2,e2:0.08,from:0.02,lines:[{gap:0.09,w:0.05,col:'#9fb8c8'}],
   tail:{grad:['#3a4047','#1d2125'],stripes:[['#9fb8c8',0.1,0.035]]}}},
 {id:'f8x',name:'Falcon 8X',family:'Dassault Falcon',nick:'Trijet',role:'Long-range three-engined business jet',maker:'dassault',cockpitType:'sidestick',
  feel:'Three engines, a sidestick and fly-by-wire. Nimble and short-field capable, with the slowest approach of the long-range jets.',
  // Wing area and the speed limits are Falcon 7X figures (estimate for the 8X). Vref: 107 kt at a typical landing weight (Dassault),
  // scaled to the maximum landing weight (estimate). Only the centre engine has a reverser. Slat/flap speeds from 7X training material (estimate).
  cruise:{alt:12500,ld:15,mach:0.85},sfcK:1.2,oew:16375,mtow:33112,mlw:28304,fuelCap:15940,payload:2223,pax:12,S:70.7,span:26.29,len:24.46,T:3*29910,engines:3,
  vrefKt:124,vmo:350,mmo:0.9,mdd:0.87,pitch:0.24,roll:0.65,rotRate:0.06,rev:0.12,
  flaps:BJ_FLAPS([['SF1',0.25,200],['SF2',0.5,190],['SF3',1,180]]),toFlap:2,ldgFlap:3,
  gearH:2.0,mainX:-0.6,noseX:10.4,
  geo:{ws:[0.54,0.9,0.4],slats:5,nose:13.0,D:2.5,H:2.62,noseL:4.0,tailL:8.0,cyNose:-0.2,
   wing:{y:-0.85,LE:34.5,dih:4,b:12.6,r0:1.25,cr:5.4,zk:0.33,ck:3.0,ct:1.1,t:0.11,tip:'winglet',tipH:1.3},
   eng:[{aft:true,x:-7.4,y:0.55,z:2.15,len:3.6,d:1.2},{aft:true,centre:true,x:-6.0,y:1.1,z:0,len:3.6,d:1.1}],
   fin:{cr:4.8,ct:2.2,h:4.9,sweep:48},stab:{b:4.6,cr:2.6,ct:1.1,sweep:35,dih:6,onFin:0.28},
   gear:{nose:2,noseR:0.28,mains:[{x:-0.6,z:2.6,bogie:'2',r:0.42}]},
   doors:[0.1],doorLeft:true,win:{n:14,w:0.38,h:0.45,from:4.8,to:15.5},ftf:2,cockpitEye:[2.3,2.55]},
  livery:{base:'#f4f2ee',sweep:'#5e1a2a',gloss:true,e0:0.1,e1:0.21,e2:0.07,from:0.03,lines:[{gap:0.09,w:0.05,col:'#d4b483'}],
   tail:{grad:['#6d2033','#3a0d18'],stripes:[['#d4b483',0.12,0.03]]}}},
 {id:'p300',name:'Phenom 300E',family:'Embraer Phenom',nick:'Light jet',role:'Light business jet',maker:'embraer',
  feel:'Small, quick and great fun. Light enough to be blown about in a crosswind, and no thrust reversers: use the brakes.',
  // Basic operating weight is the maximum zero-fuel weight less the published maximum payload. Vref and flap speeds are estimates from training material.
  cruise:{alt:12500,ld:13,mach:0.76},sfcK:1.67,oew:5274,mtow:8415,mlw:7835,fuelCap:2428,payload:1196,pax:6,S:28.5,span:15.91,len:15.64,T:2*15470,engines:2,
  vrefKt:112,vmo:320,mmo:0.8,mdd:0.78,pitch:0.26,roll:0.75,rotRate:0.07,rev:0,
  flaps:BJ_FLAPS([[1,0.25,180],[2,0.5,170],[3,0.75,170],['Full',1,160]]),toFlap:1,ldgFlap:4,
  gearH:1.35,mainX:-0.6,noseX:5.6,
  geo:{ws:[0.5,0.88,0.36],nose:7.6,D:1.72,H:1.78,noseL:2.8,tailL:5.0,cyNose:-0.15,
   wing:{y:-0.6,LE:27,dih:5,b:7.2,r0:0.8,cr:2.9,zk:0.3,ck:2.1,ct:1.0,t:0.13,tip:'winglet',tipH:0.9},
   eng:[{aft:true,x:-4.4,y:0.35,z:1.4,len:2.6,d:0.85}],
   fin:{cr:3.0,ct:1.4,h:2.6,sweep:40},stab:{b:3.1,cr:1.5,ct:0.75,sweep:30,dih:0,onFin:1},
   gear:{nose:2,noseR:0.22,mains:[{x:-0.6,z:1.6,bogie:'1',r:0.33}]},
   doors:[0.12],doorLeft:true,win:{n:6,w:0.5,h:0.42,from:3.4,to:8.6},ftf:2,cockpitEye:[1.9,1.8]},
  livery:{base:'#f5f6f7',sweep:'#0f5f6b',gloss:true,e0:0.1,e1:0.21,e2:0.07,from:0.03,lines:[{gap:0.06,w:0.035,col:'#e7a33e'}],
   tail:{grad:['#13707d','#08363d'],stripes:[['#e7a33e',0.1,0.03]]}}}
];
for(const a of BIZJETS)addAirliner(a,BJ_COMMON);
