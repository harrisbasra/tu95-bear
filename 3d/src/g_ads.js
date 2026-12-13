/* ---------- ads on the website ---------- */
// Google AdSense, on the website only: never in the iPhone app, and never during a flight. Three places: the result
// card after a flight, the foot of the side panel (missions, aircraft, settings) and the route planner. A unit is
// added only when its slot id is set below (create the units in AdSense → Ads → By ad unit, display, responsive).
// Visitors in the EEA, the UK and Switzerland are asked for consent by Google's own consent message (set up in
// AdSense → Privacy & messaging); the privacy policy (pages/privacy.html) describes the ads.
const ADS={client:'ca-pub-2611627532124748',slots:{result:'',panel:'',map:''},
  on(){return !NATIVE&&!navigator.webdriver&&!/^(localhost|127\.|\[::1\])/.test(location.hostname);},
  fill(where,host){if(!host||host.dataset.filled||!this.slots[where]||!this.on())return;host.dataset.filled='1';
    const ins=document.createElement('ins');ins.className='adsbygoogle';ins.style.display='block';ins.dataset.adClient=this.client;ins.dataset.adSlot=this.slots[where];
    ins.dataset.adFormat='auto';ins.dataset.fullWidthResponsive='true';host.appendChild(ins);try{(window.adsbygoogle=window.adsbygoogle||[]).push({});}catch(e){}}};
