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
/* ---------- ads in the iPhone app ---------- */
// Google AdMob, in the app only (the website has AdSense above). Two formats, both outside flights:
//  - rewarded: in the career's Bank tab the pilot can choose to watch an ad for sponsor credits (ECON.adReward, at most
//    ECON.adRewardsPerDay a day); the credits are paid only when AdMob reports the reward;
//  - interstitial: after every ECON.interstitialEvery-th finished flight, at least ECON.interstitialGapS seconds apart,
//    never on the first flight of a session and never mid-flight.
// At start Google's consent form is shown where the law asks for it (EEA, UK, Switzerland), then Apple's tracking
// prompt (ATT). Without consent or tracking permission AdMob serves limited or non-personalised ads.
const APPADS={P:null,ready:false,can:false,flights:0,last:0,started:Date.now(),loaded:{reward:false,inter:false},
  ids:{reward:'ca-app-pub-2611627532124748/4045160866',inter:'ca-app-pub-2611627532124748/2017763325'},
  async init(){if(!NATIVE)return;const P=window.Capacitor&&Capacitor.Plugins&&Capacitor.Plugins.AdMob;if(!P)return;this.P=P;
    try{await P.initialize({});
      // the consent message comes from AdMob → Privacy & messaging; if it can't be fetched (offline, or no message
      // published) ads are still requested and Google limits them where consent is required
      let info=null;try{info=await P.requestConsentInfo();if(info.isConsentFormAvailable&&info.status==='REQUIRED')info=await P.showConsentForm();}catch(e){console.warn('Consent info unavailable',e);}
      try{const t=await P.trackingAuthorizationStatus();if(t.status==='notDetermined')await P.requestTrackingAuthorization();}catch(e){}
      this.can=info?!!info.canRequestAds:true;this.ready=true;
      // where the consent message applies, Settings offers a way to change the choice later (Google's revocation link)
      if(info&&info.privacyOptionsRequirementStatus==='REQUIRED'){const row=$('#o-adprivacy-row');if(row){row.hidden=false;$('#o-adprivacy').onclick=()=>P.showPrivacyOptionsForm().catch(()=>{});}}
      P.addListener('onRewardedVideoAdReward',()=>{this.rewarded=true;});
      P.addListener('onRewardedVideoAdDismissed',()=>{this.loaded.reward=false;this.resume();this.preload('reward');if(this.onReward){const f=this.onReward;this.onReward=null;f(!!this.rewarded);}});
      P.addListener('onRewardedVideoAdFailedToShow',()=>{this.loaded.reward=false;this.resume();if(this.onReward){const f=this.onReward;this.onReward=null;f(false);}});
      P.addListener('onInterstitialAdDismissed',()=>{this.loaded.inter=false;this.resume();this.preload('inter');});
      P.addListener('onInterstitialAdFailedToShow',()=>{this.loaded.inter=false;this.resume();});
      this.preload('reward');this.preload('inter');}catch(e){console.warn('Ads unavailable',e);}},
  async preload(k){if(!this.ready||!this.can||this.loaded[k])return;try{
      if(k==='reward')await this.P.prepareRewardVideoAd({adId:this.ids.reward});else await this.P.prepareInterstitial({adId:this.ids.inter});this.loaded[k]=true;}
    catch(e){this.loaded[k]=false;setTimeout(()=>this.preload(k),60000);}},
  pause(){try{AU.ac&&AU.ac.suspend();}catch(e){}},resume(){try{AU.ac&&AU.on&&AU.ac.resume();}catch(e){}},
  rewardReady(){return this.ready&&this.can&&this.loaded.reward;},
  // the pilot asked for a rewarded ad: done(true) once it was watched to the end
  showReward(done){if(!this.rewardReady())return done(false);this.rewarded=false;this.onReward=done;this.pause();this.P.showRewardVideoAd().catch(()=>{this.loaded.reward=false;this.resume();if(this.onReward){this.onReward=null;done(false);}});},
  afterFlight(){if(!this.ready||!this.can)return;this.flights++;const now=Date.now();
    if(this.flights<2||this.flights%ECON.interstitialEvery||now-this.last<ECON.interstitialGapS*1000||!this.loaded.inter)return;
    this.last=now;this.pause();this.P.showInterstitial().catch(()=>{this.loaded.inter=false;this.resume();});}};
