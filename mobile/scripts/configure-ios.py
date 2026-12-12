# Applies the app's native settings to the Capacitor iOS project, so it can be regenerated the same way
# (`npx cap add ios --packagemanager CocoaPods`, then this script). Safe to run again. See docs/IOS.md.
#  - Info.plist: display name, no status bar, portrait and landscape, export compliance (HTTPS only), no ad
#    personalisation signals, the simulation games category, arm64.
#  - Firebase Analytics without the advertising identifier (no App Tracking Transparency prompt needed).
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
