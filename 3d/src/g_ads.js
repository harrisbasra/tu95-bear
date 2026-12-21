/* ---------- ads on the website ---------- */
// Google AdSense, on the website only: never in the iPhone app, and never during a flight. Three places: the result
// card after a flight, the foot of the side panel (missions, aircraft, settings) and the route planner. A unit is
// added only when its slot id is set below (create the units in AdSense → Ads → By ad unit, display, responsive).
// Visitors in the EEA, the UK and Switzerland are asked for consent by Google's own consent message (set up in
// AdSense → Privacy & messaging); the privacy policy (pages/privacy.html) describes the ads.
const ADS={client:'ca-pub-2611627532124748',slots:{result:'4471302747',panel:'8218976068',map:'9556108469'},
  on(){return !NATIVE&&!navigator.webdriver&&!/^(localhost|127\.|\[::1\])/.test(location.hostname);},
  fill(where,host){if(!host||host.dataset.filled||!this.slots[where]||!this.on())return;host.dataset.filled='1';
    const ins=document.createElement('ins');ins.className='adsbygoogle';ins.style.display='block';ins.dataset.adClient=this.client;ins.dataset.adSlot=this.slots[where];
    ins.dataset.adFormat='auto';ins.dataset.fullWidthResponsive='true';host.appendChild(ins);try{(window.adsbygoogle=window.adsbygoogle||[]).push({});}catch(e){}}};
/* ---------- ads in the iPhone app ---------- */
// Google AdMob, in the app only (the website has AdSense above). Never during a flight, except a rewarded ad the pilot
// asks for (skip to final), which pauses the flight first.
//  - banner: at the foot of the menus and the result card (syncBanner, from the main loop); its height is kept in
//    the CSS variable --ad-h so nothing sits under it;
//  - interstitial: after every ECON.interstitialEvery-th flight (finished or quit after a minute), at least
//    ECON.interstitialGapS seconds apart, never after the first flight of a session;
//  - app open: when the app comes back after a while, or at launch from the second launch on, at most every
//    ECON.appOpenGapH hours, and never into a flight;
//  - rewarded, always the pilot's choice (reward()): continue after a crash, skip to final, double career pay, a
//    part-repair, sponsor credits in the Bank tab, and 24 hours with a premium aircraft (ECON.premium).
// Remove ads (Apple in-app purchase, StorePlugin in mobile/plugins/store) turns off the banner, interstitial and
// app-open ads, unlocks every aircraft for good, and gives the rewards without an ad.
// At start Google's consent form is shown where the law asks for it (EEA, UK, Switzerland), then Apple's tracking
// prompt (ATT). Without consent or tracking permission AdMob serves limited or non-personalised ads; where no ad can
// be requested at all, nothing is locked and the rewards need no ad.
const NOADS_ID='com.harrisbasra.tu95bear.noads',ADS_KEY='tu95-bear-3d-ads-v1';
const APPADS={P:null,S:null,ready:false,can:false,flights:0,last:0,lastOpen:0,away:0,busy:false,loaded:{reward:false,inter:false,open:false},
  ids:{reward:'ca-app-pub-2611627532124748/4045160866',inter:'ca-app-pub-2611627532124748/2017763325',banner:'ca-app-pub-2611627532124748/8088626893',open:'ca-app-pub-2611627532124748/2908452407'},
  st:{noAds:false,unlocks:{},launches:0},price:'',banner:{want:false,on:false,h:0},
  load(){try{Object.assign(this.st,JSON.parse(localStorage.getItem(ADS_KEY)||'{}'));}catch(e){}},
  keep(){try{localStorage.setItem(ADS_KEY,JSON.stringify(this.st));}catch(e){}},
  get noAds(){return !!this.st.noAds;},
  // a premium aircraft is locked in the app until an ad unlocks it for a day; nothing is locked without ads
  locked(id){return NATIVE&&!this.st.noAds&&this.ready&&this.can&&ECON.premium.includes(id)&&!((this.st.unlocks[id]||0)>Date.now());},
  unlockLeft(id){return Math.max(0,(this.st.unlocks[id]||0)-Date.now());},
  unlock(id){this.st.unlocks[id]=Date.now()+ECON.unlockHours*3600e3;this.keep();},
  async init(){if(!NATIVE)return;this.load();this.st.launches=(this.st.launches||0)+1;this.keep();this.store();
    const P=window.Capacitor&&Capacitor.Plugins&&Capacitor.Plugins.AdMob;if(!P)return;this.P=P;
    try{await P.initialize({});
      // the consent message comes from AdMob → Privacy & messaging; if it can't be fetched (offline, or no message
      // published) ads are still requested and Google limits them where consent is required
      let info=null;try{info=await P.requestConsentInfo();if(info.isConsentFormAvailable&&info.status==='REQUIRED')info=await P.showConsentForm();}catch(e){console.warn('Consent info unavailable',e);}
      try{const t=await P.trackingAuthorizationStatus();if(t.status==='notDetermined')await P.requestTrackingAuthorization();}catch(e){}
      this.can=info?!!info.canRequestAds:true;this.ready=true;
      // where the consent message applies, Settings offers a way to change the choice later (Google's revocation link)
      if(info&&info.privacyOptionsRequirementStatus==='REQUIRED'){const row=$('#o-adprivacy-row');if(row){row.hidden=false;$('#o-adprivacy').onclick=()=>P.showPrivacyOptionsForm().catch(()=>{});}}
      const L=(n,f)=>P.addListener(n,f);
      L('onRewardedVideoAdReward',()=>{this.rewarded=true;});
      L('onRewardedVideoAdDismissed',()=>{this.loaded.reward=false;this.done();this.preload('reward');if(this.onReward){const f=this.onReward;this.onReward=null;f(!!this.rewarded);}});
      L('onRewardedVideoAdFailedToShow',()=>{this.loaded.reward=false;this.done();if(this.onReward){const f=this.onReward;this.onReward=null;f(null);}});
      L('onInterstitialAdDismissed',()=>{this.loaded.inter=false;this.done();this.preload('inter');});
      L('onInterstitialAdFailedToShow',()=>{this.loaded.inter=false;this.done();});
      L('appOpenAdClosed',()=>{this.loaded.open=false;this.done();this.preload('open');});
      L('appOpenAdFailedToShow',()=>{this.loaded.open=false;this.done();});
      L('bannerAdSizeChanged',i=>{if(i&&i.height)this.banner.h=i.height;this.adH();});
      L('bannerAdOpened',()=>{this.done();});// a tapped banner opens a browser: no app-open ad on the way back
      this.preload('reward');this.preload('inter');this.preload('open');
      // an app-open ad at launch, from the second launch on, if it loads while the menu is still showing
      if(this.st.launches>1){const t0=Date.now(),tryOpen=()=>{if(Date.now()-t0>9000)return;if(this.loaded.open)this.openAd();else setTimeout(tryOpen,500);};setTimeout(tryOpen,800);}
      document.addEventListener('visibilitychange',()=>{if(document.hidden){this.away=Date.now();return;}if(this.away&&Date.now()-this.away>30000)this.openAd();});
      if(typeof buildMenu==='function'&&!$('#menu').classList.contains('hidden'))buildMenu();}catch(e){console.warn('Ads unavailable',e);}},
  async preload(k){if(!this.ready||!this.can||this.loaded[k]||(k!=='reward'&&this.st.noAds))return;const id=this.ids[k];if(!id)return;try{
      if(k==='reward')await this.P.prepareRewardVideoAd({adId:id});else if(k==='inter')await this.P.prepareInterstitial({adId:id});else await this.P.loadAppOpen({adId:id});this.loaded[k]=true;}
    catch(e){this.loaded[k]=false;setTimeout(()=>this.preload(k),60000);}},
  // a full-screen ad is about to show: silence the game and take the banner down; done() undoes it
  begin(){this.busy=true;try{AU.ac&&AU.ac.suspend();}catch(e){}if(this.banner.on){this.banner.on=false;this.P.hideBanner().catch(()=>{});this.adH();}},
  done(){this.busy=false;this.lastOpen=Math.max(this.lastOpen,Date.now()-ECON.appOpenGapH*3600e3+120e3);try{AU.ac&&AU.on&&AU.ac.resume();}catch(e){}},
  rewardReady(){return this.ready&&this.can&&this.loaded.reward;},
  // the pilot asked for a rewarded ad: done(true) once it was watched to the end, false if they closed it early,
  // null if no ad could be shown. With Remove ads, or where ads can't be requested, the reward needs no ad.
  reward(done){if(this.st.noAds||!NATIVE||!this.ready||!this.can)return done(true);
    const go=()=>{this.rewarded=false;this.onReward=done;this.begin();this.P.showRewardVideoAd().catch(()=>{this.loaded.reward=false;this.done();if(this.onReward){this.onReward=null;done(null);}});};
    if(this.loaded.reward)return go();this.preload('reward');const t0=Date.now(),wait=()=>{if(this.loaded.reward)return go();if(Date.now()-t0>6000)return done(null);setTimeout(wait,300);};wait();},
  showReward(done){this.reward(ok=>done(!!ok));},
  // after a flight ends (or is quit after a minute in the air)
  afterFlight(){if(!this.ready||!this.can||this.st.noAds)return;this.flights++;const now=Date.now();
    if(this.flights<2||this.flights%ECON.interstitialEvery||now-this.last<ECON.interstitialGapS*1000||!this.loaded.inter||this.busy)return;
    this.last=now;this.begin();this.P.showInterstitial().catch(()=>{this.loaded.inter=false;this.done();});},
  openAd(){const now=Date.now();if(!this.ready||!this.can||this.st.noAds||this.busy||!this.loaded.open||now-this.lastOpen<ECON.appOpenGapH*3600e3)return;
    if(game&&(game.mode==='play'||game.mode==='paused'))return;
    this.lastOpen=now;this.begin();this.P.showAppOpen().catch(()=>{this.loaded.open=false;this.done();});},
  // the banner shows while a menu or the result card is up; called a few times a second from the main loop
  syncBanner(want){want=!!(want&&this.ready&&this.can&&!this.st.noAds&&this.ids.banner&&!this.busy);if(want===this.banner.on||this.bannerBusy)return;
    this.bannerBusy=true;this.banner.on=want;
    const p=want?(this.banner.made?this.P.resumeBanner():this.P.showBanner({adId:this.ids.banner,adSize:'ADAPTIVE_BANNER',position:'BOTTOM_CENTER',margin:0}).then(()=>{this.banner.made=true;})):this.P.hideBanner();
    p.catch(()=>{this.banner.on=false;}).finally(()=>{this.bannerBusy=false;this.adH();});},
  adH(){document.documentElement.style.setProperty('--ad-h',(this.banner.on?this.banner.h||56:0)+'px');},
  /* Remove ads: an Apple in-app purchase */
  async store(){const S=window.Capacitor&&Capacitor.Plugins&&Capacitor.Plugins.Store;if(!S)return;this.S=S;
    try{S.addListener('owned',r=>this.owned(r.ids));}catch(e){}
    try{const r=await S.owned();this.owned(r.ids);}catch(e){}
    try{const r=await S.products({ids:[NOADS_ID]});const pr=r.products&&r.products[0];if(pr){this.price=pr.price;if(typeof buildMenu==='function')buildMenu();}}catch(e){}},
  owned(ids){const v=(ids||[]).includes(NOADS_ID);if(v===this.st.noAds)return;this.st.noAds=v;this.keep();if(v)this.noAdsOn();if(typeof buildMenu==='function')buildMenu();},
  noAdsOn(){if(this.P&&this.banner.made){this.P.removeBanner().catch(()=>{});this.banner={want:false,on:false,h:0};this.adH();}},
  async buy(){if(!this.S||!this.price)return'The App Store isn’t available right now. Try again later.';
    try{const r=await this.S.buy({id:NOADS_ID});if(r.state==='purchased'){this.owned([NOADS_ID]);STATS.event('purchase_noads',{});return null;}
      return r.state==='pending'?'Waiting for approval. Ads go as soon as the purchase is approved.':'';}catch(e){return 'The purchase didn’t go through. You haven’t been charged.';}},
  async restore(){if(!this.S)return'The App Store isn’t available right now.';try{const r=await this.S.restore();this.owned(r.ids);return this.st.noAds?null:'No earlier purchase was found for this Apple account.';}catch(e){return'Couldn’t reach the App Store. Try again later.';}}};
