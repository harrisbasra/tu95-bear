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
// The models are built by buildHeliHD in c_helimodel.js.
