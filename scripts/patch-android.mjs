import fs from 'fs';
import path from 'path';

const androidDir = path.resolve(process.cwd(), 'android');
const manifestPath = path.join(androidDir, 'app', 'src', 'main', 'AndroidManifest.xml');
const varsPath = path.join(androidDir, 'variables.gradle');
const stylesPath = path.join(androidDir, 'app', 'src', 'main', 'res', 'values', 'styles.xml');

if (!fs.existsSync(manifestPath)) {
  console.error(`AndroidManifest.xml tidak ditemui di: ${manifestPath}`);
  process.exit(1);
}

let manifest = fs.readFileSync(manifestPath, 'utf8');

const permissions = [
  'android.permission.INTERNET',
  'android.permission.ACCESS_NETWORK_STATE',
  'android.permission.RECORD_AUDIO',
  'android.permission.CAMERA',
  'android.permission.POST_NOTIFICATIONS',
  'android.permission.SYSTEM_ALERT_WINDOW',
];

const features = [
  'android.hardware.touchscreen',
  'android.software.leanback',
  'android.hardware.camera',
  'android.hardware.microphone',
];

const missingPerms = permissions
  .filter((p) => !manifest.includes(`android:name="${p}"`))
  .map((p) => `    <uses-permission android:name="${p}" />`);

const missingFeatures = features
  .filter((f) => !manifest.includes(`android:name="${f}"`))
  .map((f) => `    <uses-feature android:name="${f}" android:required="false" />`);

const injectBlock = [...missingPerms, ...missingFeatures].join('\n');
if (injectBlock) {
  manifest = manifest.replace(/<application(?=[\s>])/, `${injectBlock}\n\n    <application`);
}

// Ensure hardware acceleration on <application>
if (!manifest.includes('android:hardwareAccelerated=')) {
  manifest = manifest.replace(/<application(?=[\s>])/, '<application\n        android:hardwareAccelerated="true"');
}

// Add LEANBACK_LAUNCHER so app appears on Android TV / TX6 Android 9 launchers
if (!manifest.includes('android.intent.category.LEANBACK_LAUNCHER')) {
  const launcherRegex = /(<category\s+android:name="android\.intent\.category\.LAUNCHER"\s*\/>)/;
  if (launcherRegex.test(manifest)) {
    manifest = manifest.replace(
      launcherRegex,
      '$1\n                <category android:name="android.intent.category.LEANBACK_LAUNCHER" />'
    );
  }
}

// Add ACTION_ASSIST intent filter for Digital Assistant support on supported Android 9+ devices
if (!manifest.includes('android.intent.action.ASSIST')) {
  const assistFilter = [
    '            <intent-filter>',
    '                <action android:name="android.intent.action.ASSIST" />',
    '                <category android:name="android.intent.category.DEFAULT" />',
    '            </intent-filter>',
  ].join('\n');
  const idx = manifest.indexOf('</activity>');
  if (idx !== -1) {
    manifest = manifest.slice(0, idx) + assistFilter + '\n        ' + manifest.slice(idx);
  }
}

// Allow portrait & landscape on phones, tablets, foldables, and TV boxes (avoid matching <activity-alias>)
if (!manifest.includes('android:screenOrientation=')) {
  manifest = manifest.replace(
    /<activity(?=[\s>])/,
    '<activity\n            android:screenOrientation="unspecified"\n            android:windowSoftInputMode="adjustResize"'
  );
}

// Basic sanity validation
const mustContain = ['<manifest', '<application', '<activity', 'android.intent.action.MAIN', 'android.intent.category.LAUNCHER', '</manifest>'];
for (const token of mustContain) {
  if (!manifest.includes(token)) {
    console.error(`Ralat pengesahan AndroidManifest.xml: tag/atribut hilang -> ${token}`);
    process.exit(1);
  }
}

if (/LEANBACK_LAUNCHER"\s*\/>\s*"\s*\/>/.test(manifest)) {
  console.error('Ralat pengesahan AndroidManifest.xml: petikan berganda dikesan pada LEANBACK_LAUNCHER.');
  process.exit(1);
}

fs.writeFileSync(manifestPath, manifest, 'utf8');
console.log('AndroidManifest.xml berjaya dikemas kini dan disahkan.');

if (fs.existsSync(varsPath)) {
  let vars = fs.readFileSync(varsPath, 'utf8');
  vars = vars.replace(/minSdkVersion\s*=\s*\d+/g, 'minSdkVersion = 28');
  vars = vars.replace(/compileSdkVersion\s*=\s*\d+/g, 'compileSdkVersion = 35');
  vars = vars.replace(/targetSdkVersion\s*=\s*\d+/g, 'targetSdkVersion = 35');
  if (!vars.includes('minSdkVersion = 28')) {
    console.error('Gagal menetapkan minSdkVersion = 28 dalam variables.gradle');
    process.exit(1);
  }
  fs.writeFileSync(varsPath, vars, 'utf8');
  console.log('variables.gradle dikemas kini: minSdkVersion=28 (Android 9), compile/targetSdk=35.');
}

if (fs.existsSync(stylesPath)) {
  let styles = fs.readFileSync(stylesPath, 'utf8');
  if (!styles.includes('#06060b')) {
    styles = styles.replace(
      '</style>',
      '        <item name="android:windowBackground">#06060b</item>\n    </style>'
    );
    fs.writeFileSync(stylesPath, styles, 'utf8');
    console.log('styles.xml dikemas kini dengan latar belakang gelap (#06060b).');
  }
}
