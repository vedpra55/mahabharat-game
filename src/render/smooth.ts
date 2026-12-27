import * as THREE from 'three';
/** Smooth shadow edges without grain: a 7 by 7 soft filter read with 16 hardware-blended taps, in place of the random dots three.js uses. Low quality reads four. */
const soft = /* glsl */ `
				#ifdef SOFT_U
				if(uFine<.5){vec2 e=.75/shadowMapSize;float z=shadowCoord.z;vec2 q=shadowCoord.xy;shadow=.25*(texture(shadowMap,vec3(q+vec2(e.x,e.y*.4),z))+texture(shadowMap,vec3(q+vec2(-e.x*.4,e.y),z))+texture(shadowMap,vec3(q-vec2(e.x,e.y*.4),z))+texture(shadowMap,vec3(q+vec2(e.x*.4,-e.y),z)));}else
				#endif
				{
				vec2 sz=shadowMapSize,px=1./sz;vec2 q=shadowCoord.xy*sz,b=floor(q+.5);vec2 f=q+.5-b;b=(b-.5)*px;float z=shadowCoord.z;px*=max(1.,shadowRadius*.5);
				vec4 uw=vec4(5.*f.x-6.,11.*f.x-28.,-(11.*f.x+17.),-(5.*f.x+1.)),u=vec4((4.*f.x-5.)/uw.x-3.,(4.*f.x-16.)/uw.y-1.,-(7.*f.x+5.)/uw.z+1.,-f.x/uw.w+3.)*px.x;
				vec4 vw=vec4(5.*f.y-6.,11.*f.y-28.,-(11.*f.y+17.),-(5.*f.y+1.)),v=vec4((4.*f.y-5.)/vw.x-3.,(4.*f.y-16.)/vw.y-1.,-(7.*f.y+5.)/vw.z+1.,-f.y/vw.w+3.)*px.y;
				shadow=0.;for(int j=0;j<4;j++)shadow+=vw[j]*(uw.x*texture(shadowMap,vec3(b+vec2(u.x,v[j]),z))+uw.y*texture(shadowMap,vec3(b+vec2(u.y,v[j]),z))+uw.z*texture(shadowMap,vec3(b+vec2(u.z,v[j]),z))+uw.w*texture(shadowMap,vec3(b+vec2(u.w,v[j]),z)));shadow/=2704.;}
`;
export function smoothShadows() {
  const C = THREE.ShaderChunk as Record<string, string>, k = 'shadowmap_pars_fragment', s = C[k], a = s.indexOf('// Hardware PCF with LinearFilter gives us 4-tap filtering per sample'), b = s.indexOf('* 0.2;', a);
  if (a < 0 || b < 0) return; C[k] = s.slice(0, a) + soft + s.slice(b + 6);
}
/** One small tiling picture, made once: soil and plaster grain (r), stones and cracks (g), and the slope of both (b, a). */
export function grain(n = 512) {
  const val = (seed: number, cells: number) => { const g = new Float32Array(cells * cells); let q = seed * 7919 + 17; for (let i = 0; i < g.length; i++) { q = (q * 48271) % 2147483647; g[i] = q / 2147483647; } return (x: number, y: number) => { const u = (x / n) * cells, v = (y / n) * cells, i = Math.floor(u), j = Math.floor(v); let a = u - i, b = v - j; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b); const I = i % cells, J = j % cells, i2 = (I + 1) % cells, j2 = (J + 1) % cells; return (g[J * cells + I] * (1 - a) + g[J * cells + i2] * a) * (1 - b) + (g[j2 * cells + I] * (1 - a) + g[j2 * cells + i2] * a) * b; }; };
  const O = [[1, 8, 0.32], [2, 19, 0.26], [3, 41, 0.2], [4, 97, 0.14], [5, 211, 0.1]].map(([s, c, w]) => [val(s, c), w] as const), H = new Float32Array(n * n), F = new Float32Array(n * n), St = new Float32Array(n * n);
  // stones: scattered round lumps of many sizes, wrapped at the edges
  { let q = 991; const r = () => (q = (q * 48271) % 2147483647) / 2147483647; for (let k = 0; k < 620; k++) { const cx = r() * n, cy = r() * n, R = 2 + 9 * Math.pow(r(), 3.2), e = 0.7 + 0.6 * r(), an = r() * 6.28, ca = Math.cos(an), sa = Math.sin(an), top = 0.5 + 0.5 * r(); for (let y = Math.floor(cy - R - 2); y <= cy + R + 2; y++) for (let x = Math.floor(cx - R - 2); x <= cx + R + 2; x++) { const dx = x - cx, dy = y - cy, a = (dx * ca + dy * sa) / e, b = (-dx * sa + dy * ca) * e, d = Math.hypot(a, b) / R; if (d < 1) { const i = ((y + n) % n) * n + ((x + n) % n); St[i] = Math.max(St[i], Math.sqrt(1 - d * d) * top); } } } }
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { let v = 0; for (const [f, w] of O) v += f(x, y) * w; const i = y * n + x; F[i] = v; H[i] = v * 5.5 + St[i] * 1.5; }
  const px = new Uint8Array(n * n * 4), c8 = (v: number) => Math.max(0, Math.min(255, Math.round(v * 255))); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = y * n + x, dx = H[y * n + ((x + 1) % n)] - H[y * n + ((x + n - 1) % n)], dy = H[((y + 1) % n) * n + x] - H[((y + n - 1) % n) * n + x]; px.set([c8((F[i] - 0.5) * 1.7 + 0.5), c8(St[i]), c8(0.5 - dx * 0.55), c8(0.5 - dy * 0.55)], i * 4); }
  const t = new THREE.DataTexture(px, n, n, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t;
}
