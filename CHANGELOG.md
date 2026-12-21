# Changelog

Notable changes to this project are recorded here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [Unreleased]

### Added
- **A game-style menu on phones** (`3d/src/g_mobile.js`, the iPhone app and phone browsers): the pilot, stars and career balance along the top, the aircraft and mission as two cards, a big **Fly** button and four coloured tiles for Routes, Career, Hangar and Explore. The hangar is a full-screen grid of aircraft cards by category and the missions a list of cards with their stars; settings open on their own. Desktops and tablets keep the showroom.
- **More ways to earn from ads in the iPhone app (1.2)**: a banner under the menus and the result card (`--ad-h` keeps it clear of the buttons), a full-screen ad after every second flight (finished, or quit after a minute) at least 90 s apart, and an app-open ad from the second launch, at most every four hours and never into a flight. Rewarded ads, always the pilot's choice: **continue after a crash** from about 10 s before it (not in career flights), **skip to final**, **double the pay** of a career flight, a **free part-repair** (+20%), sponsor credits, and **premium aircraft** (A380, 747, A350, G650ER, Global 7500, CH-47F, Tu-160, B-1B) unlocked for 24 hours. Where no ad can be requested at all, nothing is locked and rewards need no ad. All of it is tuned in `ECON`.
- **Remove ads**, a one-off Apple in-app purchase (`com.harrisbasra.tu95bear.noads`) through a small StoreKit 2 plugin in `mobile/plugins/store`: no banner, full-screen or app-open ads, every aircraft unlocked for good, rewards without ads; with Restore purchase in Settings.
- **Website ad units** created in AdSense and set in `ADS.slots` (result card, side panel, route planner).
- **Six more airports**: Los Angeles (KLAX), Paris Charles de Gaulle (LFPG), Tokyo Haneda (RJTT), Hong Kong (VHHH), Singapore Changi (WSSS) and Sydney (YSSY), with runways and displaced thresholds from OurAirports, taxiways, stands and terminals from OpenStreetMap, simplified cities, coasts, rivers and hills, and new landmarks: the Eiffel Tower, the LAX Theme Building, Tokyo Tower, the ICC, Marina Bay Sands, the Sydney Opera House and the Harbour Bridge. Gate starts, routes and career jobs work at all of them; fly-tested with skip-to-final arrivals into each.
- **HD post-processing** on the High setting (`3d/src/g_post.js`, WebGL 2): 4x multisampled anti-aliasing, a bloom that makes runway and approach lights, the sun on metal and city lights glow (stronger at night), and a light grade and vignette. Medium and Low (and phones by default) render as before.
- **Start at a gate** (`3d/src/f_taxi.js`): a new mission, *Gate departure, runway 36R*, and a *Start: at a gate* option for world routes. The aircraft starts on a real OpenStreetMap stand, nose to the terminal; a tug pushes it back (H or the Pushback button), and green lights show the shortest route along the mapped taxiways to a holding point, with the taxiway names, a 30 km/h taxi speed warning and a red stop bar. Fly-tested at all eight airports with a scripted taxi driver: every route stays on the pavement. Istanbul's newest runway (09/27) runs past the mapped taxiways, so a departure from its far end starts on the runway.
- **Runway lights that grow as you approach**: lights now have a real size and swell on short final instead of staying fixed dots, and ILS runways gain centreline lights (white, then alternating red and white from 900 m to go, red for the last 300 m, shown for the direction you're travelling) and touchdown zone lights. Taxiways get green centreline lights at night.
- **Ads in the iPhone app** (version 1.1, Google AdMob, `APPADS` in `3d/src/g_ads.js`): an optional rewarded ad in the career's Bank tab pays sponsor credits (`ECON.adReward`, up to `ECON.adRewardsPerDay` a day), and a full-screen ad may follow every third finished flight, at least three minutes apart, never on the first flight or during one. Apple's tracking prompt and Google's consent message come first; `app-ads.txt` is on harrisbasra.com and the privacy policy describes the ads.
- **Phone layout for flights**: on phones (touch screens up to 600 px on the short side, and the iPhone app) the instrument panel gives way to a small readout on the left (speed, height, climb, heading, flaps, gear, power and, near a runway, the glide path), and the touch controls and top buttons are smaller and lighter, so the view gets the whole screen. Long messages now wrap instead of running off the screen. Desktops and tablets are unchanged.
- **Ads on the website** (Google AdSense, `3d/src/g_ads.js`): units in the result card, the foot of the side panel and the route planner, never during a flight and never in the iPhone app (`build-www.mjs` strips the script). Each fills once its ad unit id is set in `ADS.slots`. `ads.txt` and the site verification tag are on harrisbasra.com, and the privacy policy describes the ads and the consent message.
- **An iPhone app** (`mobile/`, Capacitor 8 with CocoaPods): the 3D game with three.js, the fonts and the airport data bundled, so it works offline and downloads no code. Native haptics on touchdowns, gear and crashes; no 2D switch and no sign-in in the app; anonymous statistics through the native Firebase Analytics SDK built without the advertising identifier (no tracking prompt); a privacy manifest; iPhone only, portrait and landscape, no status bar; its own icon and launch screen. `docs/IOS.md` has the build and release steps, the App Store listing, privacy answers and a checklist against the review guidelines, and `mobile/store/screenshots` has the 6.9-inch screenshots.
- **Privacy policy and support pages** at harrisbasra.com/tu95-bear/privacy.html and support.html (`pages/`), linked from Settings.
- **A compact menu for phones held sideways**, and phones start on medium graphics.
- **Anonymous statistics** (Google Analytics 4 through the Firebase project): visits, countries and devices, plus `select_aircraft`, `flight_start`, `flight_end` and `flight_quit` events with the aircraft, mission or route, result, stars, minutes and touchdown sink rate. No names, emails or account ids, no advertising features, and no cookies in the EEA, the UK and Switzerland. Off without a `measurementId`, on localhost, in automated browsers, with Do Not Track, or with the new **Share anonymous statistics** switch in Settings. A Privacy section in the README says what is collected.
- **A new menu: the hangar showroom.** The aircraft you pick fills the screen as the live 3D model, parked on the runway at golden hour and turning slowly (drag to turn it), framed beside the menu on wide screens and at the top on phones. Beside it: what it is, four numbers (span or rotor, weight, range, seats or length) and one big **Take off** button with the mission next to it. A row of aircraft cards and category tabs sits along the bottom. Missions, aircraft details, settings and controls open in a side panel (a bottom sheet on phones). Phones get a tab bar for Fly, Routes, Career and Hangar. The 3D thumbnails and their second WebGL context are gone, which saves memory on phones.
- **Skip to final** on flights between airports (<kbd>L</kbd> or the new button): about 10 km out on the arrival runway's centreline, on the 3° glide path, gear down with approach flap and speed, and the autopilot's approach armed. It works from the cruise or after skipping to the descent, and charges the fuel and time of the distance skipped. The fly-test can use it on routes with `FINAL=1`.
- **Detailed private jet and helicopter models,** built in code from published dimensions and three-view drawings:
  - **Jets:** a lofted fuselage with a drooped radome, creased windscreen, belly fairing and APU exhaust; wings with proper sections, Fowler flaps that slide aft, spoilers, polished leading edges and blended winglets; nacelles with an intake lip, fan blades, spinner and core plug; a dorsal fin fillet and T-tail bullet fairing; trailing-link gear, probes, antennas and static wicks. The Falcon's centre engine breathes through an S-duct on top of the fuselage.
  - **Helicopters:** smooth bodies, canopy glass, rotor heads with swashplate, pitch links and grips, aerofoil blades with abrasion strips and tip caps, bent-tube skids, and wheels on oleo legs.
  - **Finish:** clear-coated paint, with panel lines, rivets, door seams and recessed windows in normal maps drawn when a model is first built (about a tenth of a second). The flight model and contact points are unchanged.
- **Gulfstream G500** in the private jets: weights and speed limits from the UK CAA type certificate data sheet, thrust from the EASA engine data sheet, with fly-by-wire sidesticks and an invented slate and copper scheme. Its wing area, reference speed and flap speeds are estimates.
- **Helicopters in the 3D game:** a new hangar category with the Airbus H125, Leonardo AW139 and Boeing CH-47F Chinook.
  - **Flight model:** blade-element and momentum-theory rotor thrust, a governed rotor that droops when you ask for more power than the engines have, ground effect, translational lift and the vortex ring state. Each type is calibrated from its published hover ceiling, fast cruise and range.
  - **Controls:** collective on <kbd>W</kbd> / <kbd>S</kbd>, cyclic on the arrows, pedals on <kbd>A</kbd> / <kbd>D</kbd>. Flight assist holds attitude, heading and a hover, and turns the collective keys into a climb-rate command.
  - **Landing:** set down anywhere flat, including rooftops. Hard, fast, tilted or edge landings fail with a reason.
  - **Autopilot:** heading, altitude, speed, NAV and VNAV, and an approach that slows to a hover over the runway and lets down.
  - **Cockpit and panel:** a helicopter cockpit with cyclic, collective and pedals, and rotor speed and torque on the gauges and the instrument panel. New warnings for low rotor speed and the vortex ring state.
  - **Sound:** rotor chop at each type's blade-passing frequency over the turbine whine.
  - **Missions and routes:** every mission and world route works, with helicopter briefings. All three fly Lahore to Islamabad; the planner warns when a route is out of range.
  - **Tests:** the fly-test has a helicopter pilot for missions 1, 2, 5 and 6 and for routes.
- **Private jets in the 3D game:** a new hangar category with the Gulfstream G650ER, Bombardier Global 7500, Dassault Falcon 8X and Embraer Phenom 300E.
  - **Real numbers:** weights, fuel, wing area, span, length, thrust, VMO and MMO from type certificate data sheets and the makers' specifications. Unpublished flap speeds and reference speeds are marked as estimates in the source.
  - **Shapes:** engines on the rear fuselage, T-tails, the Falcon's centre engine and cruciform tail, big oval windows and a single airstair door.
  - **Paint:** an invented scheme for each, with a sweep that rises toward the tail and a pinstripe. No operator liveries or logos.
  - **Cockpits:** a narrower glass cockpit, with sidesticks in the Falcon.
  - **Range:** fuel burn is tuned so each one's range on full tanks is about the published range plus reserves. The G650ER, Global and Falcon fly London to New York; the Phenom is for shorter hops.

### Changed
- **A new look for the 3D game:**
  - **Menu:** a new flight-deck menu, with frosted-glass panels over the live airport and a cyan and amber palette.
  - **Fonts:** Exo 2, Barlow and Barlow Condensed.
  - **Motion:** animated grid, radar and sheen effects, staggered entrances and count-ups. All of it switches off when the system asks for reduced motion.
  - **Everything else matches:** the career, map, pause, result and loading screens, the instrument panel and the touch controls share the new design.
- **Sharper aircraft:**
  - **Wings:** smooth aerofoil wings and tails instead of faceted slabs, and finer fuselages.
  - **Paint:** up to 4096-pixel paint shared per aircraft type, with a gloss map so windows shine.
  - **Reflections:** environment reflections of the current sky. Frame rate is unchanged in testing.
- **Margalla Hills:** the hills near Islamabad follow the ridge more closely, and landmarks sit on the terrain and keep the city off their grounds.

### Added
- **Explore mode:** a free camera for flying round each city, with jump-to buttons for the landmarks, the terminal, the runways and the aircraft.

### Fixed
- Building collisions use the building's outline, not its bounding box: a long building at an angle beside Changi's 02C/20C blocked the runway on take-off.
- Generated city buildings never land on a runway that lies outside an older OpenStreetMap aerodrome boundary.
- **Google sign-in on harrisbasra.com:** the game now lives at harrisbasra.com/tu95-bear, so `harrisbasra.com` and `www.harrisbasra.com` are authorised domains in Firebase Authentication. The README, `package.json` and the Firebase guide point there.
- **Helicopters crashed when let down from a hover with flight assist on.** Holding the collective down asked for up to 6 m/s straight down, which flew into the vortex ring state, and the rotor could no longer arrest the sink. The assist now caps the descent at low airspeed to a quarter of the rotor's hover induced velocity (about 2.5 m/s in the H125), and opens up to the full rate as forward speed builds.
- **A landing hint for helicopters:** coming down below 80 m while still moving fast shows how to slow to a hover with the right arrow key, warns that the other one tilts the nose down, and suggests the autopilot approach (<kbd>X</kbd>). Holding the collective down on a route after the skip otherwise came down at cruise speed.
- **Flying off the scenery:** on long flights the ground could disappear, leaving only sky and fog. A low-detail ground now follows you to the horizon, clouds stay around you, and the en-route scenery re-centres every 25 km.
- **Dusk colours:** the dusk sky and haze were a muddy brown. The sky now has a deep blue zenith, a warm horizon band and a glow round the sun, with blue-grey haze below.

### Added
- **Map data for Istanbul and Jeddah:** both now have their real OpenStreetMap taxiways, aprons, stands and terminals.
- **Cloud saves for everything:**
  - **What syncs:** the pilot profile, career, fleet, loans, monthly summaries and every bank transaction sync to Firestore (`pilots/{uid}`, with transactions in `pilots/{uid}/tx`).
  - **Offline:** it works offline and syncs on reconnect.
  - **Signing in:** stars merge on sign-in, and the newer career wins with the other kept as a backup.
- **Firestore rules** check field types and sizes and keep each pilot to their own data. They reject impossible balances, implausible jumps between saves and flight hours going backwards, and make transactions append-only.
- **A composite index** for loading transactions.
- **Tests:** `npm run test:rules` (19 rule checks in the emulator) and `npm run test:cloud` (end-to-end sync, restore and offline tests with the game's own code).

## Stage 4

### Added
- **Career mode in the 3D game:**
  - **Profile:** pilot profile and ranks, plus a home base.
  - **Jobs:** daily passenger and cargo jobs at every airport, paid by distance and load, with on-time and landing-quality bonuses and penalties.
  - **Costs:** real fuel burn, landing fees, crew, maintenance and wear, overspeed fines, diversions and hull losses.
  - **Fleet:** leasing, buying new or used, selling and maintenance checks.
  - **Bank:** a bank account with a statement, loans and monthly summaries.
  - **Virtual credits only.** Every economy setting is in one `ECON` object.
- **Career fly-tests:** `CAREER=n python3 scripts/flytest.py` flies n consecutive career jobs.

## Stage 3

### Added
- **Seven more airports in the 3D game:** Islamabad, Karachi, Dubai, London Heathrow, New York JFK, Istanbul and Jeddah, with Lahore as home base.
  - **Runways:** real runway data from OurAirports, including displaced thresholds.
  - **Layouts:** OpenStreetMap layouts where available.
  - **Surroundings:** per-region cities, coasts, rivers, hills, visibility and simplified landmarks.
- **A world map and flight planner:**
  - **Planning:** pick a departure and destination; the planner chooses the runways, cruise level, fuel and payload, and warns when a route is beyond the aircraft's range.
- **Flights between airports:**
  - **Navigation:** NAV and VNAV autopilot modes, a VNAV descent that holds speed with the speedbrake.
  - **Long cruises:** time acceleration up to ×32, and a skip to the descent that burns the right fuel.
  - **Local flights:** fly out and back to the same airport.
- **Airport loading:** airports load one region at a time; their map data lives in `3d/data` and loads on demand.
- **Tools:** `scripts/world-map.mjs`, and route tests in `scripts/flytest.py` (`ROUTES=OPLA:OPIS,…`).

### Changed
- **Indicated airspeed:** speeds are now indicated airspeed everywhere, so approach speeds stay right at high airports.
- **Airport collisions:** airport buildings and parked aircraft collide by their own footprints. Their heights respect the runway obstacle surfaces.
- **Autopilot:** glide-path tracking is tighter.

### Fixed
- **PAPI guide:** the approach guide showed "Too high" while exactly on the glide path.
- **Approach mode:** it could capture the reciprocal runway's localiser on a planned flight.

## Stage 2

### Added
- **Seven airliners** in the 3D game: Boeing 737-800, 747-400, 777-300ER and 787-9, and Airbus A320, A350-900 and A380-800.
  - **Published data:** weights, wing areas, thrust, spans, speeds and flap detents come from published sources.
  - **Shapes:** each has its own wingtip, real bogie layouts (including body gear) and an invented house colour scheme.
- **3D cockpits** built as real geometry.
  - **Glass cockpits** for the airliners: live PFD, ND and engine displays, a clickable MCP or FCU, an overhead panel, a moving yoke or sidestick, and thrust, flap, speedbrake and gear levers.
  - **Classic gauge panels** for the bombers and transports.
  - **Free look** with mouse or touch.
- **Autopilot and autothrottle** with heading, altitude and speed hold. Approach mode captures the localiser and glide path and lands automatically (flare, retard, rollout, autobrake and reverse thrust).
- **An autoland mission** on runway 36R.
- **Controller support** through the Gamepad API, with rumble. In Chrome and Edge a DualSense can also connect over WebHID for its lightbar, player LEDs, mute LED and adaptive triggers.
- **A hangar with two categories** (bombers and transports, airliners) and 3D thumbnails.
- **A 2D or 3D version setting** on both menus, remembered between visits.
- **Settings:** a graphics quality setting (low, medium, high) and an aviation-units option (knots and feet).
- **Flight model:** spoilers, ground spoilers, reverse thrust, rudder steering at speed, ISA atmosphere, engine-type thrust lapse and realistic fuel burn.
- `scripts/osm-airport.mjs`, which turns OpenStreetMap data into airport map data, and `scripts/flytest.py`, a headless autopilot fly-test.

### Changed
- **Lahore airport is rebuilt from OpenStreetMap:**
  - The main terminal now stands on the east side, where it really is, with an arched facade (simplified).
  - The real taxiways, aprons, stands and jet bridges, and the footprints of about 2,500 buildings around the field, are in place, with airliners parked on the stands.
  - Map data © OpenStreetMap contributors (ODbL).
- **Real weights and calibrated lift:**
  - The bombers and transports now use their real weights, wing areas and thrust.
  - Lift is calibrated from published approach speeds and realistic lift-off and approach attitudes.
  - Weight falls as fuel burns.
- **Flaps use each aircraft's real detents:** <kbd>F</kbd> extends one notch, <kbd>V</kbd> retracts one.
- **Mission stars are stored by mission rather than by position.** Existing saves are migrated.
- **Flight assist** now prevents tail strikes on rotation, and **landing assist** removes the crosswind crab just before touchdown.
- **Crash messages** explain how to avoid the mistake next time.

### Fixed
- **Crosswind touchdowns no longer drift.** The sideslip side force was about 20 times too strong.
- **The procedural city now fills the area round the airport.** It used to stop at its building budget before it got there.

### Added (first 3D release)
- **3D version (beta)** at `/3d/`, set at Allama Iqbal International Airport, Lahore, with both runways from survey data, full runway lighting and PAPIs, a simplified city with Minar-e-Pakistan, Badshahi Mosque and Lahore Fort, and the Ravi river.
- 3D flight model with banking, sideslip, ground effect, crosswind and nose-wheel steering, plus optional flight and landing assists.
- Chase, cockpit and tower cameras; attitude indicator, compass with runway course, glide-path and centreline guidance; radar map.
- Six 3D missions: free flight, departure, straight-in, the Lahore circuit, an Old City flypast and a night crosswind arrival.
- Pilot names and optional Firebase cloud saves (Google sign-in), with Firestore security rules and a setup guide in `docs/FIREBASE.md`.
- `npm run build:3d`, and CI checks for both games.
- A **Fly in 3D** button on the 2D menu.
- Open-source project setup: README, contributing guide, code of conduct, issue and PR templates, CI and GitHub Pages deployment.

## [1.0.0] - 2026-10-19

### Added
- First public release.
- Eight missions: First takeoff, Ferry flight, Valley run, Bombing range, Thirsty bird, Supply drop, Silent engines and Last flight.
- Six aircraft: Tu-95MS, C-130J, C-17A, B-52H, B-1B and Tu-160.
- Touch controls, synthesised audio, star ratings and saved progress.
