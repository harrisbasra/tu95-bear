// Builds mobile/www, the web content of the iPhone app, from the 3D game.
// The app must work offline and download no code (App Store guideline 2.5.2), so three.js and the fonts are
// bundled, and the remote script tags are checked for and refused.
import { execSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const mobile = join(here, '..'), root = join(mobile, '..'), www = join(mobile, 'www'), mods = join(mobile, 'node_modules');

execSync('node scripts/build-3d.mjs', { cwd: root, stdio: 'inherit' });
rmSync(www, { recursive: true, force: true });
mkdirSync(join(www, 'vendor', 'fonts'), { recursive: true });

// three.js r128, the version the game pins on the web
cpSync(join(mods, 'three/build/three.min.js'), join(www, 'vendor/three.min.js'));

// the game's fonts, latin (and cyrillic for the Ту in the wordmark)
const FONTS = [['exo-2', 'Exo 2', [500, 600, 700, 800]], ['barlow', 'Barlow', [400, 500, 600, 700]], ['barlow-condensed', 'Barlow Condensed', [500, 600, 700]]];
const RANGE = { latin: 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+2074,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD', cyrillic: 'U+0400-045F,U+0490-0491,U+04B0-04B1,U+2116' };
let css = '';
for (const [pkg, family, weights] of FONTS) for (const w of weights) for (const sub of ['latin', 'cyrillic']) {
  const f = `${pkg}-${sub}-${w}-normal.woff2`, src = join(mods, '@fontsource', pkg, 'files', f);
  if (!existsSync(src)) continue;
  cpSync(src, join(www, 'vendor/fonts', f));
  css += `@font-face{font-family:'${family}';font-style:normal;font-weight:${w};font-display:swap;src:url(fonts/${f}) format('woff2');unicode-range:${RANGE[sub]}}\n`;
}
writeFileSync(join(www, 'vendor/fonts.css'), css);

// the game page, pointed at the bundled files
let html = readFileSync(join(root, '3d/index.html'), 'utf8');
html = html.replace('<script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"></script>', '<script src="vendor/three.min.js"></script>');
html = html.replace(/<link rel="preconnect" href="https:\/\/fonts\.googleapis\.com">\s*<link rel="preconnect" href="https:\/\/fonts\.gstatic\.com" crossorigin>\s*<link href="https:\/\/fonts\.googleapis\.com\/css2[^"]*" rel="stylesheet">/, '<link rel="stylesheet" href="vendor/fonts.css">');
// the website's AdSense script: the app shows no ads
html = html.replace(/<script async src="https:\/\/pagead2\.googlesyndication\.com[^"]*" crossorigin="anonymous"><\/script>\n?/, '');
const remote = html.match(/<(script|link)[^>]+(src|href)="https?:\/\/[^"]+"[^>]*>/g) || [];
if (remote.length) { console.error('✗ the app page still loads remote files:\n' + remote.join('\n')); process.exit(1); }
writeFileSync(join(www, 'index.html'), html);
cpSync(join(root, '3d/firebase-config.js'), join(www, 'firebase-config.js'));
cpSync(join(root, '3d/data'), join(www, 'data'), { recursive: true });
console.log(`✓ built mobile/www (${Math.round(html.length / 1024)} KB page, three.js and ${css.split('\n').length - 1} font files bundled)`);
