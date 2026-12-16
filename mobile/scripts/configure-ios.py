# Applies the app's native settings to the Capacitor iOS project, so it can be regenerated the same way
# (`npx cap add ios --packagemanager CocoaPods`, then this script). Safe to run again. See docs/IOS.md.
#  - Info.plist: display name, no status bar, portrait and landscape, export compliance (HTTPS only), no ad
#    personalisation signals, the simulation games category, arm64.
#  - Firebase Analytics without the advertising identifier.
#  - Google AdMob (from 1.1.0): the app id, the App Tracking Transparency prompt text and Google's SKAdNetwork id.
#  - The privacy manifest and GoogleService-Info.plist bundled as resources; iPhone only; version numbers.
#  - The app icon and the launch splash.
import json, os, re, shutil, subprocess, sys
here = os.path.dirname(os.path.abspath(__file__)); mobile = os.path.dirname(here)
app = os.path.join(mobile, 'ios/App'); plist = os.path.join(app, 'App/Info.plist')
VERSION = json.load(open(os.path.join(mobile, 'version.json')))

def pb(cmd, ok_fail=False):
    r = subprocess.run(['/usr/libexec/PlistBuddy', '-c', cmd, plist], capture_output=True, text=True)
    if r.returncode and not ok_fail: sys.exit(f'PlistBuddy failed: {cmd}\n{r.stderr}')

def set_key(key, kind, value):
    pb(f'Delete :{key}', True); pb(f'Add :{key} {kind} {value}')

set_key('CFBundleDisplayName', 'string', 'Tu-95 Bear')
set_key('UIStatusBarHidden', 'bool', 'true')
set_key('UIViewControllerBasedStatusBarAppearance', 'bool', 'false')
set_key('ITSAppUsesNonExemptEncryption', 'bool', 'false')
set_key('UIRequiresFullScreen', 'bool', 'true')
set_key('LSApplicationCategoryType', 'string', 'public.app-category.simulation-games')
set_key('GOOGLE_ANALYTICS_DEFAULT_ALLOW_AD_PERSONALIZATION_SIGNALS', 'bool', 'false')
set_key('FirebaseAutomaticScreenReportingEnabled', 'bool', 'false')
# AdMob (3d/src/g_ads.js, APPADS)
set_key('GADApplicationIdentifier', 'string', 'ca-app-pub-2611627532124748~6228325285')
set_key('NSUserTrackingUsageDescription', 'string', '"Your choice lets the ads that keep Tu-95 Bear free be more relevant to you. The game works the same either way."')
pb('Delete :SKAdNetworkItems', True); pb('Add :SKAdNetworkItems array')
for i, n in enumerate(['cstr6suwn9', '4fzdc2evr5', '2fnua5tdw4', 'ydx93a7ass', 'p78axxw29g', 'v72qych5uu', 'ludvb6z3bs', 'cp8zw746q7', '3sh42y64q3', 'c6k4g5qg8m', 's39g8k73mm', '3qy4746246', 'hs6bdukanm', 'mlmmfzh3r3', 'v4nxqhlyqp', 'wzmmz9fp6w', 'su67r6k2v3', 'yclnxrl5pm', '7ug5zh24hu', 'gta9lk7p23', 'vutu7akeur', 'y5ghdn5j9k', 'v9wttpbfk9', 'n38lu8286q', '47vhws6wlr', 'kbd757ywx3', '9t245vhmpl', 'a2p9lx4jpn', '22mmun2rn5', '44jx6755aq', 'k674qkevps', '4468km3ulz', '2u9pt9hc89', '8s468mfl3y', 'klf5c3l5u5', 'ppxm28t8ap', 'kbmxgpxpgc', 'uw77j35x4d', '578prtvx9j', '4dzt52r2t5', 'tl55sbb4fm', 'c3frkrj4fj', 'e5fvkxwrpn', '8c4e2ghe7u', '3rd42ekr43', '97r2b46745', '3qcr597p9d', 'wg4vff78zm', 'f38h382jlk', 't38b2kh725']):
    pb(f'Add :SKAdNetworkItems:{i} dict'); pb(f'Add :SKAdNetworkItems:{i}:SKAdNetworkIdentifier string {n}.skadnetwork')
pb('Delete :UIRequiredDeviceCapabilities', True); pb('Add :UIRequiredDeviceCapabilities array'); pb('Add :UIRequiredDeviceCapabilities: string arm64')
for key in ['UISupportedInterfaceOrientations', 'UISupportedInterfaceOrientations~ipad']: pb(f'Delete :{key}', True)
pb('Add :UISupportedInterfaceOrientations array')
for o in ['UIInterfaceOrientationPortrait', 'UIInterfaceOrientationLandscapeLeft', 'UIInterfaceOrientationLandscapeRight']:
    pb(f'Add :UISupportedInterfaceOrientations: string {o}')

# Podfile: Firebase Analytics without IDFA support
pod = os.path.join(app, 'Podfile'); s = open(pod).read()
line = "  pod 'CapacitorFirebaseAnalytics/AnalyticsWithoutAdIdSupport', :path => '../../node_modules/@capacitor-firebase/analytics'"
if 'AnalyticsWithoutAdIdSupport' not in s:
    s = s.replace('  # Add your Pods here\n', '  # Add your Pods here\n' + line + '\n'); open(pod, 'w').write(s)
# the AdMob plugin's native UI engine ships as a pod inside its npm package, which cap sync doesn't list
eng = "  pod 'WebViewNativeUIEngine', :path => '../../node_modules/@webview-native-ui/engine'"
s = open(pod).read()
if 'WebViewNativeUIEngine' not in s:
    s = s.replace('  # Add your Pods here\n', '  # Add your Pods here\n' + eng + '\n'); open(pod, 'w').write(s)

# resources, icon and splash
for f in ['GoogleService-Info.plist', 'PrivacyInfo.xcprivacy']: shutil.copy(os.path.join(mobile, 'resources', f), os.path.join(app, 'App', f))
subprocess.run([sys.executable, os.path.join(here, 'make-icons.py')], check=True)

# Xcode project: add the two resources, iPhone only, version and build numbers
rb = f'''
require 'xcodeproj'
proj = Xcodeproj::Project.open('App.xcodeproj')
target = proj.targets.find {{ |t| t.name == 'App' }}
group = proj.main_group['App']
%w[GoogleService-Info.plist PrivacyInfo.xcprivacy].each do |f|
  next if group.files.any? {{ |r| r.path == f }}
  target.resources_build_phase.add_file_reference(group.new_reference(f))
end
target.build_configurations.each do |c|
  c.build_settings['TARGETED_DEVICE_FAMILY'] = '1'
  c.build_settings['MARKETING_VERSION'] = '{VERSION["version"]}'
  c.build_settings['CURRENT_PROJECT_VERSION'] = '{VERSION["build"]}'
end
proj.save
'''
subprocess.run(['ruby', '-e', rb], cwd=app, check=True)
subprocess.run(['pod', 'install'], cwd=app, check=True, stdout=subprocess.DEVNULL)
print(f'✓ iOS project configured: version {VERSION["version"]} ({VERSION["build"]})')
