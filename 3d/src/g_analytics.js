/* ---------- anonymous usage statistics ---------- */
// Google Analytics 4, through the Firebase project's measurement ID (TU95_FIREBASE.measurementId). It counts
// visits, countries and devices, and a few game events: which aircraft, mission or route is flown and how the
// flight ended. It sends no names, emails or account ids.
// - Off when there is no measurement ID, on localhost, in automated browsers (the fly-tests), when the browser
//   asks not to be tracked, or when the player turns "Share anonymous statistics" off in Settings.
// - No advertising features. In the EEA, the UK and Switzerland it runs without cookies (Consent Mode with
//   analytics storage denied), so no consent banner is needed there.
// In the iPhone app the same events go through the native Firebase Analytics SDK (no web script is loaded, so the
// app downloads no code), without the advertising identifier, so iOS needs no tracking prompt.
const STATS={on:false,fa:null,
  init(){if(NATIVE){const F=window.Capacitor&&Capacitor.Plugins&&Capacitor.Plugins.FirebaseAnalytics;if(!F)return;this.fa=F;
      const want=progress.stats!==false;F.setEnabled({enabled:want}).catch(()=>{});this.on=want;return;}
    const id=window.TU95_FIREBASE&&TU95_FIREBASE.measurementId;
    if(!id||progress.stats===false||navigator.webdriver||navigator.doNotTrack==='1'||/^(localhost|127\.|\[::1\])/.test(location.hostname))return;
    window.dataLayer=window.dataLayer||[];window.gtag=function(){dataLayer.push(arguments);};
    const EEA=['AT','BE','BG','HR','CY','CZ','DK','EE','FI','FR','DE','GR','HU','IS','IE','IT','LV','LI','LT','LU','MT','NL','NO','PL','PT','RO','SK','SI','ES','SE','GB','CH'];
    gtag('consent','default',{ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied',analytics_storage:'granted'});
    gtag('consent','default',{ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied',analytics_storage:'denied',region:EEA});
    gtag('js',new Date());gtag('config',id,{allow_google_signals:false,allow_ad_personalization_signals:false});
    const s=document.createElement('script');s.async=true;s.src=`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(id)}`;document.head.appendChild(s);this.on=true;},
  event(name,params){if(!this.on)return;try{const P={};for(const k in params||{})if(params[k]!==undefined)P[k]=params[k];
    if(this.fa)this.fa.logEvent({name,params:P}).catch(()=>{});else gtag('event',name,P);}catch(e){}},
  // the player turned statistics off: stop sending for the rest of this visit
  setOn(v){progress.stats=v;save();if(this.fa){this.fa.setEnabled({enabled:v}).catch(()=>{});this.on=v;return;}if(!v)this.on=false;else if(!this.on)this.init();}};
// what a flight was, for the events
function statsFlight(g){const sp=g.plane.spec,P=g.M.route;return{aircraft:sp.id,category:sp.cat||'military',mission:P?'route':(g.M.key||'mission'),route:P?`${P.dep}-${P.dest}`:undefined,career:g.career?1:0};}
