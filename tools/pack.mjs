// Packs the Blender models into compressed JSON, which any host serves as a plain web file.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'; import { gzipSync } from 'node:zlib';
mkdirSync('public/assets', { recursive: true }); for (const n of ['characters', 'props']) { const g = gzipSync(readFileSync(`models/${n}.glb`), { level: 9 }); writeFileSync(`public/assets/${n}.json`, JSON.stringify({ gz: g.toString('base64') })); console.log(n, g.length); }
