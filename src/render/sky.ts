import * as THREE from 'three';
import type { Env } from '../sim/env';
import { clamp, lerp, smooth } from '../sim/rng';
import { G, COMMON } from './shared';
type Key = { h: number; sun: string; si: number; top: string; hor: string; gnd: string; amb: number; rim: string; ri: number; exp: number; sat: number; con: number; lo: string; hi: string };
const k = (h: number, sun: string, si: number, top: string, hor: string, gnd: string, amb: number, rim: string, ri: number, exp: number, sat: number, con: number, lo: string, hi: string): Key => ({ h, sun, si, top, hor, gnd, amb, rim, ri, exp, sat, con, lo, hi });
/** The colour script: key light, sky, bounce, rim, exposure, saturation, contrast, shadow tint, highlight tint. */
const KEYS: Key[] = [
  k(0, '#9dbcff', 1.7, '#1a2f78', '#2c4690', '#1c2140', 1.0, '#8fb4ff', 1.1, 1.18, 1.1, 1.1, '#0c1a4a', '#dfe9ff'),
  k(4.6, '#9dbcff', 1.6, '#1f3480', '#4a4f98', '#1f2242', 1.05, '#9db4ff', 1.1, 1.16, 1.1, 1.1, '#101c4c', '#e6e6ff'),
  k(5.4, '#ffd8b8', 3.1, '#5c74d8', '#e8a6a8', '#38385c', 1.25, '#ffc0a8', 1.1, 1.12, 1.08, 1.1, '#241a55', '#ffe0d0'),
  k(6.4, '#ffc987', 5.6, '#4f82e0', '#ffcb98', '#6b4c38', 1.15, '#ffd8ac', 1.0, 1.1, 1.14, 1.09, '#22205a', '#ffeccb'),
  k(8.5, '#ffe0ae', 5.9, '#3f8eea', '#dfe6e2', '#7a5a34', 1.12, '#fff0d0', 0.75, 0.98, 1.13, 1.09, '#1c2a5c', '#fff4dc'),
  k(12.5, '#fff0d0', 6.0, '#3590f0', '#bfe1fb', '#86673a', 1.18, '#ffffff', 0.6, 0.93, 1.14, 1.13, '#1a3060', '#fffaf0'),
  k(15.5, '#ffdc9a', 5.8, '#3f8ae6', '#e2e2d4', '#86602f', 1.1, '#fff0c8', 0.75, 0.96, 1.13, 1.1, '#20285c', '#fff2d2'),
  k(17.2, '#ffb45a', 5.6, '#4f78d8', '#ffbd7c', '#6e4a30', 1.05, '#ffd08a', 1.1, 1.0, 1.17, 1.11, '#2a1f5e', '#ffe6b8'),
  k(18.3, '#ffba80', 4.8, '#4a5cd0', '#f7b08a', '#3a3a68', 1.25, '#ffb080', 1.3, 1.1, 1.08, 1.1, '#2a1660', '#ffd3b0'),
  k(19.1, '#a8b0ff', 2.1, '#2c4aa4', '#7a6cae', '#28304e', 1.2, '#b4a4ff', 1.1, 1.14, 1.06, 1.09, '#14184e', '#e4deff'),
  k(20.2, '#9dbcff', 1.6, '#1c3a84', '#30509a', '#1e2244', 1.05, '#8fb4ff', 1.1, 1.18, 1.1, 1.1, '#0e1a4c', '#dfe9ff'),
  k(24, '#9dbcff', 1.7, '#1a2f78', '#2c4690', '#1c2140', 1.0, '#8fb4ff', 1.1, 1.18, 1.1, 1.1, '#0c1a4a', '#dfe9ff'),
];
const A = new THREE.Color(), B = new THREE.Color(), mixc = (o: THREE.Color, a: string, b: string, t: number) => o.copy(A.set(a)).lerp(B.set(b), t);
const GREY = new THREE.Color(), DUST = new THREE.Color('#e8a860');
const BOX = 60;
/** Directions spread evenly over a ball, and what each adds to the nine numbers. */
const DIRS = Array.from({ length: 96 }, (_, i) => { const y = 1 - (2 * i + 1) / 96, r = Math.sqrt(1 - y * y), a = i * 2.399963; return [Math.cos(a) * r, y, Math.sin(a) * r]; }), BASIS = DIRS.map(([x, y, z]) => [0.282095, 0.488603 * y, 0.488603 * z, 0.488603 * x, 1.092548 * x * y, 1.092548 * y * z, 0.315392 * (3 * z * z - 1), 1.092548 * x * z, 0.546274 * (x * x - y * y)]);
const EMBER = new THREE.Color('#ffb27c'), FIRE = new THREE.Color(1.3, 0.46, 0.14);
export class Sky {
  sun = new THREE.DirectionalLight(0xffffff, 3); /** more or less of that light in one place, and a red glow over it when things burn */ fill = 1; red = 0; dome: THREE.Mesh; grade = { exp: 1, sat: 1, con: 1, lo: new THREE.Color(), hi: new THREE.Color(), bloom: 0.5 }; dir = new THREE.Vector3(); night = 0; /** 1 = a bluer, brighter far sky by day */ blue = 0;
  constructor(scene: THREE.Scene, shadow: number) {
    const s = this.sun; s.castShadow = shadow > 0; s.shadow.mapSize.set(shadow || 512, shadow || 512); const c = s.shadow.camera; c.left = c.bottom = -BOX / 2; c.right = c.top = BOX / 2; c.near = 1; c.far = 110; s.shadow.bias = -0.0004; s.shadow.normalBias = 0.05; s.shadow.radius = 3; scene.add(s, s.target);
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(180, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: G as any, vertexShader: 'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec3 d;${COMMON}void main(){vec3 n=normalize(d);float y=max(n.y,0.);vec3 c=mix(uHor*1.1,uSky*1.15,pow(smoothstep(0.,.5,y),.62));float s=max(dot(n,uSunDir),0.);c+=uSun*(smoothstep(.9993,.9997,s)*3.+pow(s,60.)*.12+pow(s,8.)*.05);
        vec2 u=n.xz/(n.y+.22);float cl=smoothstep(.62-.4*uCloud,.95-.25*uCloud,fbm(u*1.6+uTime*.01));vec3 cc=mix(uHor,vec3(dot(uHor,vec3(.33))),.4)*1.15+uSun*.05;c=mix(c,cc*(1.-.45*uCloud*smoothstep(.0,.6,fbm(u*2.4+5.))),cl*smoothstep(.02,.2,y)*.85);
        float st=step(.9965,h21(floor(n.xz/(n.y+.4)*190.)));c+=st*uNight*(1.-uCloud)*(.5+.5*sin(uTime*3.+n.x*900.))*.9*smoothstep(.05,.3,y);c=mix(c,uFogC,smoothstep(.10,-.02,n.y));gl_FragColor=vec4(c,1.);}` }));
    this.dome.frustumCulled = false; this.dome.renderOrder = -10; scene.add(this.dome);
  }
  update(env: Env, focus: THREE.Vector3, time: number) {
    const h = env.hour, w = env.sky; let i = 0; while (KEYS[i + 1].h < h) i++; const a = KEYS[i], b = KEYS[i + 1], t = smooth(0, 1, (h - a.h) / (b.h - a.h)), L = (q: 'si' | 'amb' | 'ri' | 'exp' | 'sat' | 'con') => lerp(a[q], b[q], t);
    const isSun = h > 5.05 && h < 18.95; this.night = 1 - smooth(4.6, 6, h) + smooth(18.4, 19.8, h);
    if (isSun) { const d = (h - 5.05) / 13.9, az = lerp(-1.25, 1.25, d), el = 0.42 + 0.62 * Math.sin(d * Math.PI); this.dir.set(-Math.sin(az) * Math.cos(el), Math.sin(el), 0.42 * Math.cos(el)).normalize(); } else this.dir.set(-0.52, 0.76, 0.36).normalize();
    const swap = isSun ? Math.min(smooth(5.05, 5.35, h), 1 - smooth(18.65, 18.95, h)) : h > 12 ? smooth(18.95, 19.15, h) : 1 - smooth(4.7, 5.05, h); // sun and moon hand over at zero strength
    const thick = smooth(0.45, 1, w.cloud), key = L('si') * lerp(1, 0.42, thick) * (1 - 0.35 * w.dust) * (0.12 + 0.88 * swap), flash = env.flash > 0 ? Math.pow(env.flash, 1.5) * (0.6 + 0.4 * Math.sin(env.flash * 40)) : 0;
    mixc(this.sun.color, a.sun, b.sun, t).lerp(GREY.set('#c4d2ea'), thick * 0.45); if (w.dust) this.sun.color.lerp(DUST, w.dust * 0.5); this.sun.intensity = key + flash * 5; if (flash) this.sun.color.lerp(GREY.set('#dfe6ff'), flash); if (this.red > 0) { this.sun.color.lerp(EMBER, 0.6 * this.red); this.sun.intensity *= 1 - 0.3 * this.red; }
    mixc(G.uSky.value, a.top, b.top, t); mixc(G.uHor.value, a.hor, b.hor, t); mixc(G.uGround.value, a.gnd, b.gnd, t);
    const storm = GREY.set('#54688a').multiplyScalar(lerp(1, 0.32, this.night)); G.uSky.value.lerp(storm, thick * 0.6); G.uHor.value.lerp(storm, thick * 0.55); if (w.dust) { G.uHor.value.lerp(A.copy(DUST).multiplyScalar(lerp(1, 0.25, this.night)), w.dust * 0.6); G.uSky.value.lerp(A.set('#b98a5a').multiplyScalar(lerp(1, 0.25, this.night)), w.dust * 0.5); }
    const amb = L('amb') * lerp(1, 1.25, thick) * (1 + 0.8 * (1 - swap) + 0.35 * this.night) * this.fill + flash * 1.2;
    mixc(G.uRim.value, a.rim, b.rim, t).multiplyScalar(L('ri') * lerp(1, 0.75, thick)); G.uSun.value.copy(this.sun.color).multiplyScalar(this.sun.intensity * 0.32); G.uSunDir.value.copy(this.dir);
    { const u = this.blue * (1 - this.night) * smooth(6.6, 7.4, h) * (1 - smooth(16, 17, h)); if (u > 0) G.uHor.value.lerp(A.set('#cfe6fb'), 0.6 * u); G.uFogC.value.copy(G.uHor.value).lerp(G.uSky.value, 0.45 + 0.1 * u).multiplyScalar(lerp(0.82 + 0.13 * u, 0.62, this.night)); } if (w.fog > 0.4) G.uFogC.value.lerp(A.set('#dfe4ea').multiplyScalar(lerp(0.95, 0.3, this.night)), (w.fog - 0.4) * 0.7);
    G.uFog.value.set(0.0062 + 0.008 * this.night + 0.018 * w.fog + 0.012 * w.rain + 0.014 * w.dust, w.fog, w.dust);
    G.uTime.value = time; G.uWet.value = env.wet; G.uWind.value = w.wind; G.uCloud.value = w.cloud; G.uNight.value = this.night; G.uRain.value = w.rain; G.uGlow.value = lerp(0.5, 1.35, Math.max(this.night, thick * 0.4));
    const g = this.grade; g.exp = L('exp') * (1 + 0.3 * (1 - swap) + 0.16 * smooth(18.4, 18.9, h) * (1 - smooth(19.4, 20.4, h)) + 0.12 * smooth(4, 4.8, h) * (1 - smooth(5.3, 5.8, h))) * lerp(1, 1.12 + 0.12 * smooth(17, 19, h) + 0.1 * this.night, thick); g.sat = L('sat') * lerp(1, 0.97, thick); g.con = L('con') + 0.03 * thick; mixc(g.lo, a.lo, b.lo, t); mixc(g.hi, a.hi, b.hi, t); g.bloom = lerp(0.42, 0.75, this.night) + 0.1 * w.fog;
    this.light(amb, key, thick); const tx = BOX / this.sun.shadow.mapSize.x; const f = focus; // snap to shadow texels so edges do not crawl
    this.sun.target.position.set(Math.round(f.x / tx) * tx, 0, Math.round(f.z / tx) * tx); this.sun.position.copy(this.sun.target.position).addScaledVector(this.dir, 55); this.dome.position.set(f.x, 0, f.z); return clamp(flash, 0, 1);
  }  /** Adds up the sky from every side: blue from above, bright near the sun, and the ground's own colour from below. */
  private light(amb: number, key: number, thick: number) {
    const c = G.uSH.value, sky = G.uSky.value, hor = G.uHor.value, gnd = G.uGround.value, sun = this.sun.color, D = this.dir, w = (4 * Math.PI) / DIRS.length, up = Math.max(0, D.y) * key * 0.32; for (const v of c) v.set(0, 0, 0);
    for (let i = 0; i < DIRS.length; i++) {
      const [x, y, z] = DIRS[i], q = Math.pow(smooth(0, 0.65, Math.max(y, 0)), 0.7), s = Math.max(0, x * D.x + y * D.y + z * D.z), glow = (0.5 * Math.pow(s, 10) + 0.12 * s * s) * key * 0.32 * (1 - 0.6 * thick), f = clamp(y * 6 + 0.5, 0, 1), W = w * amb;
      const ch = (a: number, h: number, g: number, u: number, e: number, r: number) => { let v = f * ((h * (1 - q) + a * q) * 0.92 + u * glow * 0.5) + (1 - f) * (g * 0.55 + e * u * up * 0.5); if (this.red > 0) v = v * (1 - (0.3 + 0.55 * (1 - Math.min(1, r))) * this.red) + r * 0.14 * this.red; return v * W; };
      const R = ch(sky.r, hor.r, gnd.r, sun.r, 0.44, FIRE.r), Gn = ch(sky.g, hor.g, gnd.g, sun.g, 0.31, FIRE.g), Bl = ch(sky.b, hor.b, gnd.b, sun.b, 0.17, FIRE.b), Y = BASIS[i]; for (let k = 0; k < 9; k++) { const v = c[k]; v.x += R * Y[k]; v.y += Gn * Y[k]; v.z += Bl * Y[k]; }
    }
  }
}
