/* ---------- gates, pushback and taxi guidance ---------- */
// A gate start puts the aircraft on a real stand from OpenStreetMap (3d/data/<ICAO>.js, © OpenStreetMap contributors,
// ODbL), nose to the terminal. A tug pushes it back onto the nearest taxiway (B is the brake, so pushback is H), and
// green centreline lights show the shortest route along the mapped taxiways to a holding point beside the departure
// runway. The route follows OSM centrelines only: no ATC, no stop bars, and a simplified holding point.
const TAXI_SNAP=6,TAXI_STEP=8,TAXI_MAX_KMH=40;
let TAXI_NET=null;
// the taxiway network for the current region: centreline points every 8 m, merged where lines meet
function taxiNet(){if(TAXI_NET&&TAXI_NET.icao===REGION.icao)return TAXI_NET;TAXI_NET=null;const D=REGION_OSM;if(!D||!D.taxiways||!D.taxiways.length)return null;
  const N=[],adj=[],grid=new Map();
  const node=(x,z)=>{const gx=Math.floor(x/TAXI_SNAP),gz=Math.floor(z/TAXI_SNAP);
    for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){const l=grid.get((gx+i)+','+(gz+j));if(l)for(const n of l)if(Math.hypot(N[n].x-x,N[n].z-z)<TAXI_SNAP)return n;}
    const id=N.length;N.push({x,z});adj.push([]);const k=gx+','+gz;if(!grid.has(k))grid.set(k,[]);grid.get(k).push(id);return id;};
  const link=(a,b,ref)=>{if(a===b||adj[a].some(e=>e.n===b))return;const d=Math.hypot(N[a].x-N[b].x,N[a].z-N[b].z);adj[a].push({n:b,d,ref});adj[b].push({n:a,d,ref});};
  for(const [ref,,f] of D.taxiways){let prev=null;
    for(let i=0;i+3<f.length;i+=2){const x0=f[i],z0=f[i+1],x1=f[i+2],z1=f[i+3],l=Math.hypot(x1-x0,z1-z0),n=Math.max(1,Math.ceil(l/TAXI_STEP));
      for(let k=i?1:0;k<=n;k++){const id=node(x0+(x1-x0)*k/n,z0+(z1-z0)*k/n);if(prev!==null)link(prev,id,ref);prev=id;}}}
  // loose ends: join a dead end to the nearest other line within 25 m (OSM ways often stop just short of each other)
  for(let a=0;a<N.length;a++){if(adj[a].length!==1)continue;let best=-1,bd=25;
    for(let b=0;b<N.length;b++){if(b===a||adj[a][0].n===b)continue;const d=Math.hypot(N[a].x-N[b].x,N[a].z-N[b].z);if(d<bd){bd=d;best=b;}}
    if(best>=0)link(a,best,adj[a][0].ref);}
  TAXI_NET={icao:REGION.icao,N,adj};return TAXI_NET;}
function taxiNearest(net,x,z,ok){let best=-1,bd=1e9;for(let i=0;i<net.N.length;i++){if(ok&&!ok(i))continue;const d=Math.hypot(net.N[i].x-x,net.N[i].z-z);if(d<bd){bd=d;best=i;}}return best;}
// shortest path (Dijkstra with a small binary heap)
function taxiPath(net,from,toSet){const dist=new Float64Array(net.N.length).fill(Infinity),prev=new Int32Array(net.N.length).fill(-1),heap=[[0,from]];dist[from]=0;
  const push=e=>{heap.push(e);let i=heap.length-1;while(i>0){const j=(i-1)>>1;if(heap[j][0]<=heap[i][0])break;[heap[i],heap[j]]=[heap[j],heap[i]];i=j;}};
  const pop=()=>{const top=heap[0],last=heap.pop();if(heap.length){heap[0]=last;let i=0;for(;;){const l=i*2+1,r=l+1;let m=i;if(l<heap.length&&heap[l][0]<heap[m][0])m=l;if(r<heap.length&&heap[r][0]<heap[m][0])m=r;if(m===i)break;[heap[i],heap[m]]=[heap[m],heap[i]];i=m;}}return top;};
  while(heap.length){const [d,u]=pop();if(d>dist[u])continue;if(toSet.has(u)){const path=[];for(let v=u;v>=0;v=prev[v])path.push(v);return path.reverse();}
    for(const e of net.adj[u]){const nd=d+e.d;if(nd<dist[e.n]){dist[e.n]=nd;prev[e.n]=u;push([nd,e.n]);}}}
  return null;}
// holding points: taxiway nodes near the departure end, clear of the runway strip; on each side of the runway only
// the band closest to it (the connectors), not a parallel taxiway further out
function holdNodes(net,endName){const e=END(endName);if(!e)return new Set();const rw=e.rw,set=new Set(),side=[[],[]],minC=[1e9,1e9];
  for(let i=0;i<net.N.length;i++){const n=net.N[i],l=rwLocal(rw,n.x,n.z),along=e===rw.ends[0]?l.along:rw.len-l.along,cross=Math.abs(l.cross);
    if(along>-80&&along<900&&cross>rw.w/2+20&&cross<rw.w/2+320){const k=l.cross>0?1:0;side[k].push([i,cross]);minC[k]=Math.min(minC[k],cross);}}
  for(const k of [0,1])for(const [i,c] of side[k])if(c<=minC[k]+30)set.add(i);
  // nothing beside the runway (the map stops short): any taxiway within 450 m of the threshold
  if(!set.size)for(let i=0;i<net.N.length;i++){const n=net.N[i];if(Math.hypot(n.x-e.T.x,n.z-e.T.z)<450&&Math.abs(rwLocal(rw,n.x,n.z).cross)>rw.w/2+15)set.add(i);}
  return set;}
// the taxiway names along a path, in order, without repeats: "A, B, G"
// short stretches (under 60 m) on another taxiway, such as a crossing, are left out; "Taxiway A" becomes "A"
function taxiVia(net,path){const runs=[];for(let i=1;i<path.length;i++){const e=net.adj[path[i-1]].find(x=>x.n===path[i]);const r=(e&&e.ref||'').replace(/^taxiway\s+/i,'');
    if(runs.length&&runs[runs.length-1].r===r)runs[runs.length-1].d+=e.d;else runs.push({r,d:e?e.d:0});}
  const out=[];for(const x of runs)if(x.r&&x.d>=60&&out[out.length-1]!==x.r)out.push(x.r);return out;}
// a free stand near a terminal, away from the parked airliners, with a route to the runway
function pickStand(endName){const D=REGION_OSM,net=taxiNet();if(!D||!net||!D.stands||!D.stands.length)return null;const hold=holdNodes(net,endName);if(!hold.size)return null;
  const term=D.buildings.filter(b=>b[1]==='t');// nearest point on a terminal's outline (edges, not just corners: big terminals have few corners)
  const near=s=>{let best=null;for(const b of term){const p=b[2],n=p.length;for(let k=0;k<n;k+=2){const ax=p[k],az=p[k+1],bx=p[(k+2)%n],bz=p[(k+3)%n],dx=bx-ax,dz=bz-az,l2=dx*dx+dz*dz||1,t=clamp(((s[0]-ax)*dx+(s[1]-az)*dz)/l2,0,1),x=ax+dx*t,z=az+dz*t,d=Math.hypot(x-s[0],z-s[1]);if(!best||d<best.d)best={d,x,z};}}return best;};
  const free=D.stands.map(s=>({s,n:near(s)})).filter(o=>!W3.parked.some(u=>Math.hypot(u[0]-o.s[0],u[1]-o.s[1])<35));
  // stands at a terminal first; where none are mapped near one, any free stand (remote stands)
  const shuffle=a=>{for(let k=a.length-1;k>0;k--){const j=Math.floor(Math.random()*(k+1));[a[k],a[j]]=[a[j],a[k]];}return a;};
  const atT=shuffle(free.filter(o=>o.n&&o.n.d<170)),cands=atT.slice(0,16).concat(shuffle(free.filter(o=>!atT.includes(o))).slice(0,16));
  for(const {s,n} of cands){let hdg=s[2];
    if(hdg===null||hdg===undefined){if(n&&n.d<170)hdg=(Math.atan2(n.x-s[0],-(n.z-s[1]))*R2D+360)%360;
      else{const q=net.N[taxiNearest(net,s[0],s[1])];hdg=(Math.atan2(s[0]-q.x,-(s[1]-q.z))*R2D+360)%360;}}// nose away from the taxiway
    // the tug pushes back to a taxiway node 45 to 160 m behind the stand
    const fx=Math.sin(hdg*D2R),fz=-Math.cos(hdg*D2R);
    const tn=taxiNearest(net,s[0]-fx*70,s[1]-fz*70,i=>{const dx=net.N[i].x-s[0],dz=net.N[i].z-s[1],d=Math.hypot(dx,dz);return d>45&&d<160&&(dx*fx+dz*fz)<-20;});
    if(tn<0)continue;const path=taxiPath(net,tn,hold);if(!path||path.length<3)continue;
    return{x:s[0],z:s[1],hdg,ref:s[3]||'',push:tn,path};}
  return null;}
// put the aircraft on the stand, parked, engines at idle, flaps up
function placeAtGate(g,p,endName){const st=pickStand(endName),sp=p.spec;
  if(!st){placeOnRunway(p,endName,60);toast(g,`No mapped gate here, so you start on runway ${endName}`);return;}
  const h=st.hdg*D2R,nose=sp.heli?0:sp.noseX||sp.len*0.45,x=st.x-Math.sin(h)*nose,z=st.z+Math.cos(h)*nose;
  if(sp.heli){placeHeliGround(p,x,z,st.hdg);}
  else{p.hdg=h;p.pitch=0;p.bank=0;p.q.copy(quatFrom(h,0,0));p.pos.set(x,0,z);p.pos.y=restY(p);p.vel.set(0,0,0);p.onGround=true;p.gearDown=true;p.gearPos=1;p.flapIdx=0;p.flapPos=0;p.thr=0;p.rpm=0;axes(p);}
  const net=taxiNet();g.taxi={stand:st,state:sp.heli?'heli':'parked',route:sp.heli?null:st.path,via:sp.heli?[]:taxiVia(net,st.path),end:endName,lights:null,warnT:0,held:false};
  if(!sp.heli)taxiLights(g,[{x:st.x,z:st.z}].concat(st.path.map(i=>net.N[i])));}
// green centreline lights along the route, with a red stop bar at the holding point
function taxiLights(g,pts){const pos=[];for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[i],l=Math.hypot(b.x-a.x,b.z-a.z),n=Math.max(1,Math.round(l/12));for(let k=0;k<n;k++)pos.push(a.x+(b.x-a.x)*k/n,a.z+(b.z-a.z)*k/n);}
  const geo=new THREE.CircleGeometry(0.55,10);geo.rotateX(-Math.PI/2);
  const green=new THREE.InstancedMesh(geo,new THREE.MeshBasicMaterial({color:'#3cff7a',fog:false}),pos.length/2),m=new THREE.Matrix4();
  for(let i=0;i<pos.length;i+=2){m.makeTranslation(pos[i],0.16,pos[i+1]);green.setMatrixAt(i/2,m);}
  const last=pts[pts.length-1],prev=pts[pts.length-2],dx=last.x-prev.x,dz=last.z-prev.z,l=Math.hypot(dx,dz)||1;
  const red=new THREE.InstancedMesh(geo,new THREE.MeshBasicMaterial({color:'#ff3b2f',fog:false}),7);
  for(let k=0;k<7;k++){m.makeTranslation(last.x+(-dz/l)*(k-3)*3,0.17,last.z+(dx/l)*(k-3)*3);red.setMatrixAt(k,m);}
  const grp=new THREE.Group();grp.add(green,red);scene.add(grp);g.taxi.lights=grp;g.taxi.hold=last;}
function clearTaxi(g){if(g&&g.taxi&&g.taxi.lights){scene.remove(g.taxi.lights);g.taxi.lights=null;}if(g&&g.taxi&&g.taxi.tug){scene.remove(g.taxi.tug);g.taxi.tug=null;}}
// a generic pushback tug: a low yellow body, a cab and four wheels
function tugMesh(){const grp=new THREE.Group(),y=new THREE.MeshLambertMaterial({color:'#e8b821'}),d=new THREE.MeshLambertMaterial({color:'#2a2c30'});
  const body=new THREE.Mesh(new THREE.BoxGeometry(2.6,1.1,6),y);body.position.y=0.95;grp.add(body);const cab=new THREE.Mesh(new THREE.BoxGeometry(2.2,1.0,1.6),d);cab.position.set(0,1.95,1.6);grp.add(cab);
  for(const [x,z] of [[-1.3,-2],[1.3,-2],[-1.3,2],[1.3,2]]){const w=new THREE.Mesh(new THREE.CylinderGeometry(0.5,0.5,0.4,12),d);w.rotation.z=Math.PI/2;w.position.set(x,0.5,z);grp.add(w);}
  grp.traverse(o=>{o.castShadow=true;});return grp;}
// the tug: a scripted push along a curve from the stand to the taxiway, ending nose along the route
function startPushback(g){const t=g.taxi,p=g.plane;if(!t||t.state!=='parked'){if(t&&t.state==='pushing')toast(g,'Pushback in progress');return;}
  if(p.v>0.5){toast(g,'Stop first, then call for pushback');return;}
  const net=taxiNet(),T=net.N[t.stand.push],Nx=net.N[t.route[1]],dx=Nx.x-T.x,dz=Nx.z-T.z,dl=Math.hypot(dx,dz)||1;
  const P0={x:p.pos.x,z:p.pos.z},fx=Math.sin(p.hdg),fz=-Math.cos(p.hdg),L=Math.hypot(T.x-P0.x,T.z-P0.z);
  // the aircraft's reference point ends on the taxiway, nose pointing along the first leg of the route
  t.tug=tugMesh();scene.add(t.tug);t.curve=[P0,{x:P0.x-fx*L*0.5,z:P0.z-fz*L*0.5},{x:T.x+dx/dl*L*0.45,z:T.z+dz/dl*L*0.45},{x:T.x,z:T.z}];t.u=0;t.len=L*1.25;t.state='pushing';
  toast(g,'Pushback: the tug is pushing you onto the taxiway');AU.clunk();}
function bez(c,u){const v=1-u;return{x:v*v*v*c[0].x+3*v*v*u*c[1].x+3*v*u*u*c[2].x+u*u*u*c[3].x,z:v*v*v*c[0].z+3*v*v*u*c[1].z+3*v*u*u*c[2].z+u*u*u*c[3].z};}
// called from stepPlane: true while the tug has the aircraft
function pushbackStep(g,dt){const t=g.taxi,p=g.plane;if(!t||t.state!=='pushing')return false;
  t.u=Math.min(1,t.u+dt*2.6/t.len);const a=bez(t.curve,t.u),b=bez(t.curve,Math.min(1,t.u+0.01)),c=t.u>=0.99?bez(t.curve,0.98):a;
  const mx=(t.u>=0.99?a.x-c.x:b.x-a.x),mz=(t.u>=0.99?a.z-c.z:b.z-a.z);
  if(Math.hypot(mx,mz)>1e-4)p.hdg=Math.atan2(-mx,mz);p.q.copy(quatFrom(p.hdg,0,0));axes(p);p.pos.set(a.x,restY(p),a.z);p.vel.set(-Math.sin(p.hdg)*2.6,0,Math.cos(p.hdg)*2.6);
  // the tug sits under the nose, turned a little into the push
  const nx=p.spec.noseX||p.spec.len*0.45;t.tug.position.set(a.x+Math.sin(p.hdg)*(nx+2.5),0,a.z-Math.cos(p.hdg)*(nx+2.5));t.tug.rotation.y=-p.hdg;
  if(t.u>=1){p.vel.set(0,0,0);t.state='taxi';scene.remove(t.tug);t.tug=null;toast(g,`Pushback complete. Taxi via ${t.via.join(', ')||'the green lights'} to runway ${t.end}`);AU.clunk();}
  return true;}
// each frame on the ground: speed warnings, the holding point, and clearing the lights once lined up
function taxiUpdate(g,dt){const t=g.taxi,p=g.plane;if(!t||g.mode!=='play')return;
  if(t.state==='heli'){if(!p.onGround&&p.agl>15)t.state='done';return;}
  if(t.state==='done')return;
  if(!p.onGround||onRunway(p.pos.x,p.pos.z,-5)){if(t.lights){clearTaxi(g);}if(!p.onGround)t.state='done';return;}
  t.warnT-=dt;const kmh=p.vel.length()*3.6;
  if(t.state==='parked'&&kmh>3){t.state='taxi';}
  if(kmh>TAXI_MAX_KMH&&t.warnT<=0){t.warnT=8;g.flags.taxiFast=true;toast(g,`Taxi speed ${Math.round(kmh)} km/h: keep it under 30`);}
  if(t.hold&&!t.held&&Math.hypot(p.pos.x-t.hold.x,p.pos.z-t.hold.z)<35){t.held=true;toast(g,`Holding point: line up on runway ${t.end}, set take-off flaps and go`);}}
function taxiObjectives(g){const t=g.taxi,p=g.plane;if(!t)return null;
  if(t.state==='heli')return[['Lift off from the stand and climb to 600 m',!p.onGround&&p.agl>=600]];
  if(t.state==='parked')return[[`Gate ${t.stand.ref||''} at ${REGION.name||'the airport'}`.replace('Gate  ','Gate '),null],['Call for pushback (H or the Pushback button)',false]];
  if(t.state==='pushing')return[['Pushback in progress',false]];
  if(t.state==='taxi'){const d=t.hold?Math.hypot(p.pos.x-t.hold.x,p.pos.z-t.hold.z):0;
    return[[`Taxi via ${t.via.join(', ')||'the green lights'} to runway ${t.end}`,false],[`Holding point ${(d/1000).toFixed(1)} km away, under 30 km/h`,null],['Flaps for take-off (F) before lining up',p.flapIdx>0]];}
  return null;}
