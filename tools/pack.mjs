// Packs the Blender models into compressed JSON, which any host serves as a plain web file.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'; import { gzipSync } from 'node:zlib';
mkdirSync('public/assets', { recursive: true }); for (const n of ['characters', 'props', 'war']) { const g = gzipSync(readFileSync(`models/${n}.glb`), { level: 9 }); writeFileSync(`public/assets/${n}.json`, JSON.stringify({ gz: g.toString('base64') })); console.log(n, g.length); }
// Short recordings (see sounds/CREDITS.md), packed the same way into one file.
import { readdirSync } from 'node:fs'; const clips = Object.fromEntries(readdirSync('sounds').filter((f) => f.endsWith('.mp3')).sort().map((f) => [f.slice(0, -4), readFileSync(`sounds/${f}`).toString('base64')])); writeFileSync('public/assets/voices.json', JSON.stringify(clips)); console.log('voices', Object.keys(clips).length);
