/* ---------- phones: the game-style menu ---------- */
// On phones (MOB, b_core.js) the showroom gives way to a game-style home screen: the pilot and stars at the top, the
// aircraft and mission as two cards, a big Fly button and four mode tiles. The hangar and the missions open as
// full-screen sheets; settings use the drawer. The rest of the game (map, career, flights) is shared with the
// website. Ads in the app (APPADS, g_ads.js) also surface here: premium aircraft, Remove ads, and the rewarded-ad
// buttons on the result card.
const MBSIL={jet:'<path fill="currentColor" d="M12 1.5c.9 0 1.4 1.1 1.4 2.4V9l8.1 4.7v2.1l-8.1-2.4v4.5l2.3 1.8v1.7L12 20.5l-3.7.9v-1.7l2.3-1.8v-4.5l-8.1 2.4v-2.1L10.6 9V3.9c0-1.3.5-2.4 1.4-2.4z"/>',
  heli:'<path fill="currentColor" d="M2 4.6h20V6H2zM11.3 6h1.4v1H11.3zM12 7c-3 0-5 2.2-5 5s2 4.4 5 4.4 5-1.6 5-4.4-2-5-5-5zm-.7 9.4h1.4V21h-1.4zM9 20.4h6v1.3H9z"/>'};
const MB={sheet:null,cat:null};
function mbToast(text){const t=$('#mb-toast');if(!t)return;t.textContent=text;t.hidden=false;clearTimeout(mbToast.t);mbToast.t=setTimeout(()=>{t.hidden=true;},3200);}
function mbOpen(id){mbClose();MB.sheet=id;$('#'+id).hidden=false;if(id==='mb-hangar-s')mbHangar();if(id==='mb-missions-s')mbMissions();}
function mbClose(){if(!MB.sheet)return;$('#'+MB.sheet).hidden=true;MB.sheet=null;}
const mbRange=sp=>Math.round(sp.fuelCap/burnPerKm(sp,sp.oew+sp.payload*0.6+sp.fuelCap*0.5,sp.cruise.alt)/(sp.heli?10:100))*(sp.heli?10:100);
// the home screen: called at the end of buildMenu
function mbRender(){if(!MOB)return;const sp=currentSpec(),M=MISSIONS3[progress.mission||0];
  const name=(CAREER&&CAREER.pilot.name)||progress.name||'Pilot';$('#mb-name').textContent=name;$('#mb-av').textContent=name.trim().charAt(0).toUpperCase()||'P';
  $('#mb-rank').textContent=CAREER?rankFor(CAREER.pilot.hours):'Ready for departure';
  $('#mb-cashv').textContent=CAREER?cr(CAREER.cash):'Career';
  $('#mb-stars').textContent=Object.values(progress.stars||{}).reduce((a,b)=>a+(+b||0),0);
  $('#mb-noads').hidden=!(NATIVE&&APPADS.price&&!APPADS.noAds);
  $('#mb-pname').textContent=fullName(sp);$('#mb-prole').textContent=sp.role;
  $('#mb-mname').textContent=M.name;const st=progress.stars[M.key]||0;$('#mb-mstars').innerHTML=`${'★'.repeat(st)}<span class="off">${'★'.repeat(3-st)}</span>`;
  $('#mb-hcount').textContent=`${AIRCRAFT.length} aircraft`;
  for(const [row,v] of [['#o-noads-row',NATIVE&&APPADS.price&&!APPADS.noAds],['#o-restore-row',NATIVE&&!!APPADS.S]]){const r=$(row);if(r)r.hidden=!v;}
  if(MB.sheet==='mb-hangar-s')mbHangar();}
function mbHangar(){const cat=MB.cat||currentSpec().cat||'military';MB.cat=cat;
  for(const t of document.querySelectorAll('#mb-cats [data-cat]'))t.setAttribute('aria-selected',String(t.dataset.cat===cat));
  const box=$('#mb-planes');box.innerHTML='';
  for(const sp of AIRCRAFT.filter(a=>(a.cat||'military')===cat)){const b=document.createElement('button');b.className='mb-pl';b.setAttribute('role','radio');b.setAttribute('aria-checked',String(sp.id===progress.plane));
    const lock=APPADS.locked(sp.id),left=!lock&&!APPADS.noAds&&APPADS.unlockLeft(sp.id);if(lock)b.classList.add('locked');
    const rng=mbRange(sp),kv=[['Range',`${rng.toLocaleString('en-GB')} km`],sp.pax?['Seats',String(sp.pax)]:['Weight',`${sp.mtow<10000?(sp.mtow/1000).toFixed(1):Math.round(sp.mtow/1000)} t`]];
    b.innerHTML=`<svg class="sil" viewBox="0 0 24 24" aria-hidden="true">${sp.heli?MBSIL.heli:MBSIL.jet}</svg><b></b><span></span><div class="kv">${kv.map(([k,v])=>`<div><small>${k}</small>${v}</div>`).join('')}</div>`;
    b.querySelector('b').textContent=fullName(sp);b.querySelector('span').textContent=sp.role;
    const tag=sp.id===progress.plane?['','Selected']:lock?['lock','▶ Ad']:left?['time',`${Math.ceil(left/3600e3)} h left`]:null;
    if(tag){const t=document.createElement('i');t.className='mb-tag '+tag[0];t.textContent=tag[1];b.appendChild(t);}
    b.addEventListener('click',()=>{const pick=()=>{if(progress.plane!==sp.id){progress.plane=sp.id;save();STATS.event('select_aircraft',{aircraft:sp.id,category:sp.cat||'military'});startAttract();}buildMenu();mbClose();};
      if(APPADS.locked(sp.id))unlockDialog(sp.id,pick);else pick();});
    box.appendChild(b);}}
function mbMissions(){const box=$('#mb-missions');box.innerHTML='';const heli=currentSpec().heli;let won=0;
  MISSIONS3.forEach((m,i)=>{const st=progress.stars[m.key]||0;won+=st;const b=document.createElement('button');b.className='mb-ms';b.setAttribute('aria-pressed',String((progress.mission||0)===i));
    b.innerHTML=`<span class="n">${i+1}</span><b></b><span></span><span class="st">${'★'.repeat(st)}<span class="off">${'★'.repeat(3-st)}</span></span>`;
    b.querySelector('b').textContent=m.name;b.querySelector('span:not(.n)').textContent=heli&&m.heliSummary||m.summary;
    b.addEventListener('click',()=>{progress.mission=i;PLAN=null;save();buildMenu();mbClose();});box.appendChild(b);});
  $('#mb-mcount').textContent=`${won} of ${MISSIONS3.length*3} ★`;}
/* dialogs */
function mbDialog(o){$('#mbd-badge').textContent=o.badge||'★';$('#mbd-title').textContent=o.title;$('#mbd-text').textContent=o.text||'';$('#mbd-msg').textContent='';
  const ul=$('#mbd-list');ul.innerHTML='';for(const x of o.list||[]){const li=document.createElement('li');li.textContent=x;ul.appendChild(li);}
  const bx=$('#mbd-btns');bx.innerHTML='';for(const b of o.buttons){const e=document.createElement('button');e.className=b.cls||'ghost';e.textContent=b.label;e.addEventListener('click',()=>b.fn(e));bx.appendChild(e);}
  show($('#mb-modal'),true);}
const mbDialogClose=()=>show($('#mb-modal'),false);
const mbMsg=t=>{$('#mbd-msg').textContent=t;};
function unlockDialog(id,then){const sp=AIRCRAFT_BY_ID[id];
  const btns=[{label:'▶ Watch an ad to fly it',cls:'adbtn',fn:e=>{e.disabled=true;mbMsg('Loading the ad…');
    APPADS.reward(ok=>{e.disabled=false;if(ok===false){mbMsg('Watch the ad to the end to unlock it.');return;}APPADS.unlock(id);STATS.event('unlock_aircraft',{aircraft:id,ad:ok===true?'yes':'none'});mbDialogClose();buildMenu();then&&then();});}}];
  if(APPADS.price)btns.push({label:`Remove ads: every aircraft, ${APPADS.price}`,cls:'ghost',fn:()=>{mbDialogClose();shopDialog();}});
  btns.push({label:'Not now',cls:'ghost',fn:mbDialogClose});
  mbDialog({badge:'✈',title:fullName(sp),text:`A premium aircraft. Watch a short ad and it’s yours to fly for the next ${ECON.unlockHours} hours.`,buttons:btns});}
function shopDialog(){const btns=[];
  if(APPADS.noAds)btns.push({label:'Close',cls:'primary',fn:mbDialogClose});
  else{btns.push({label:APPADS.price?`Remove ads for ${APPADS.price}`:'Not available right now',cls:'primary',fn:async e=>{if(!APPADS.price)return;e.disabled=true;mbMsg('Opening the App Store…');const r=await APPADS.buy();e.disabled=false;
      if(r===null){mbMsg('Thank you! Ads are gone and every aircraft is yours.');setTimeout(mbDialogClose,1600);}else mbMsg(r);}});
    btns.push({label:'Restore an earlier purchase',cls:'ghost',fn:async e=>{e.disabled=true;mbMsg('Checking with the App Store…');const r=await APPADS.restore();e.disabled=false;mbMsg(r===null?'Restored. Ads are gone.':r);}});
    btns.push({label:'Not now',cls:'ghost',fn:mbDialogClose});}
  mbDialog({badge:'✕',title:APPADS.noAds?'Ads removed':'Remove ads',text:APPADS.noAds?'Thank you for supporting the game.':'One purchase, yours for good on this Apple account.',
    list:['No banner or full-screen ads','Every premium aircraft unlocked','Rewards without watching ads'],buttons:btns});}
/* rewarded ads around a flight (iPhone app) */
function resultExtras(g){const box=$('#r-extra');box.innerHTML='';if(!NATIVE)return;
  const btn=(txt,fn)=>{const b=document.createElement('button');b.className='adbtn';const tag=document.createElement('span');tag.className='adtag';tag.textContent=APPADS.noAds?'FREE':'AD';b.append(tag,document.createTextNode(txt));
    b.addEventListener('click',()=>{b.disabled=true;fn(b);});box.appendChild(b);return b;};
  const noAd=b=>ok=>{b.disabled=false;if(ok===null)mbToast('No ad is ready yet. Try again in a moment.');};
  if(canContinue(g))btn('Continue from just before the crash',b=>APPADS.reward(ok=>{if(ok)continueFlight(g);else noAd(b)(ok);}));
  const r=g.career,today=new Date().toISOString().slice(0,10);
  if(r&&r.net>0&&CAREER){const used=CAREER.dblDay===today?CAREER.dblN||0:0;
    if(used<ECON.adDoublePerDay)btn(`Double the pay: +${cr(r.net)}`,b=>APPADS.reward(ok=>{if(!ok)return noAd(b)(ok);if(!CAREER)return;
      CAREER.dblDay=today;CAREER.dblN=used+1;tx('Sponsor: double pay',r.net,'sponsor');saveCareer();CLOUD.save();b.textContent=`Paid: +${cr(r.net)}`;b.disabled=true;STATS.event('double_pay',{});}));}}
function continueFlight(g){if(game!==g)return;show($('#result'),false);snapRestore(g);show($('#btn-pause'),true);show($('#btn-cam'),true);acc=0;last=performance.now();
  STATS.event('flight_continue',statsFlight(g));pause(true);}
// skip to final in the app: after a rewarded ad (free with Remove ads, or when no ad can be shown)
function finalWithAd(g){const P=g.M.route,p=g.plane;if(!NATIVE||APPADS.noAds||!P||p.onGround||!APPADS.ready||!APPADS.can)return skipToFinal(g);
  g.mode='paused';toast(g,'Loading the ad…');APPADS.reward(ok=>{if(game!==g)return;g.mode='play';last=performance.now();acc=0;if(ok===false){toast(g,'Watch the ad to the end to skip to final');return;}skipToFinal(g);});}
function mbWire(){if(!MOB)return;
  $('#mb-fly').addEventListener('click',()=>{PLAN=null;startFlight();});
  for(const id of ['#mb-acft','#mb-hangar'])$(id).addEventListener('click',()=>mbOpen('mb-hangar-s'));
  $('#mb-mis').addEventListener('click',()=>mbOpen('mb-missions-s'));
  $('#mb-routes').addEventListener('click',()=>$('#btn-map').click());$('#mb-career').addEventListener('click',()=>$('#btn-career').click());$('#mb-cash').addEventListener('click',()=>$('#btn-career').click());
  $('#mb-explore').addEventListener('click',()=>$('#btn-explore').click());
  for(const id of ['#mb-pilot','#mb-set'])$(id).addEventListener('click',()=>openDrawer('settings'));
  $('#mb-noads').addEventListener('click',shopDialog);
  for(const b of document.querySelectorAll('[data-mb-back]'))b.addEventListener('click',mbClose);
  for(const b of document.querySelectorAll('#mb-cats [data-cat]'))b.addEventListener('click',()=>{MB.cat=b.dataset.cat;mbHangar();$('#mb-planes').scrollTop=0;});
  $('#mb-modal').addEventListener('click',e=>{if(e.target===$('#mb-modal'))mbDialogClose();});
  $('#o-noads').addEventListener('click',()=>{closeDrawer();shopDialog();});
  $('#o-restore').addEventListener('click',async e=>{e.target.disabled=true;const r=await APPADS.restore();e.target.disabled=false;mbToast(r===null?'Restored. Ads are gone.':r);});}
