import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { KINDS8, type Sena } from '../sim/sena';
import { material } from './shared';
/** Draws the two armies. Near soldiers have about 1,300 triangles, far ones about 170. Legs, arms, wheels and the fall are done by the graphics card: the processor only says where each man stands and what he does. */
/** Moves one point of a soldier. aL: part, height and depth of its joint. aA: what he does, how far in it, speed, his own number. */
export const LIMBS = /* glsl */ `
attribute vec3 aL;attribute vec4 aA;
vec3 rX(vec3 p,float a){float s=sin(a),c=cos(a);return vec3(p.x,p.y*c-p.z*s,p.y*s+p.z*c);}
vec3 rY(vec3 p,float a){float s=sin(a),c=cos(a);return vec3(p.x*c+p.z*s,p.y,p.z*c-p.x*s);}
void joint(inout vec3 p,inout vec3 n,float y,float z,float a){vec3 o=vec3(0.,y,z);p=rX(p-o,a)+o;n=rX(n,a);}
void limbs(inout vec3 p,inout vec3 n,float kind){
 float part=aL.x,py=aL.y,pz=aL.z,m=aA.x,ph=aA.y,v=aA.z,q=aA.w;bool foot=kind<4.5;float w=q*6.2832;
 float nap=m>8.5?1.:0.;float run=(m>.5&&m<1.5)||(m>6.5&&m<7.5)?clamp(v/(foot?4.6:8.),.22,1.):0.;float dead=m>2.5&&m<3.5?1.:0.,hit=m>1.5&&m<2.5?1.:0.;
 float up=hit*(smoothstep(0.,.42,ph)*(1.-smoothstep(.5,.6,ph))),down=hit*smoothstep(.5,.6,ph)*(1.-smoothstep(.72,1.,ph));float idle=(1.-run)*(1.-dead);
 if(part>.5&&part<2.5){float s=part<1.5?1.:-1.,c=ph+(s>0.?0.:3.1416);
  if(foot){float hip=-sin(c)*.72*run,knee=max(0.,sin(c+2.2))*1.25*run+.06;hip+=idle*(-s*.2-s*.22*hit)+dead*(s*.25);knee+=hit*(.25+.15*s)+dead*.35;if(p.y<py*.523-.012)joint(p,n,py*.523,.02,knee);joint(p,n,py,0.,hip-.1*down*s);}
  else{float am=kind>6.5?.3:.62;float fr=pz>0.1?0.:.9;float hip=sin(c+fr)*am*run;if(p.y<py*.55-.01)joint(p,n,py*.55,pz,max(0.,cos(c+fr))*am*1.5*run);joint(p,n,py,pz,hip);p.y+=max(0.,sin(ph*2.))*.05*run*step(kind,5.5);}}
 else if(part>2.5&&part<4.5){float a,b;bool wp=part<3.5;
  if(kind<1.5||(kind>2.5&&kind<3.5)||(kind>4.5&&kind<5.5)||kind>6.5){ // sword, spear, mace
   bool sp=(kind>.5&&kind<1.5)||kind>4.5;
   if(wp){a=-.05+.05*sin(ph*1.3+w);b=-1.5;if(run>0.){a=.35*sin(ph)*run-.1;b=sp?-1.4:-1.15;}
    if(sp){a=mix(a,.75,up);b=mix(b,-.85,up);a=mix(a,-.75,down);b=mix(b,.62,down);}else{a=mix(a,-2.5,up);b=mix(b,-.75,up);a=mix(a,-.55,down);b=mix(b,-.1,down);}
    if(m>3.5&&m<4.5){a=-1.75-.35*sin(uTime*(5.+q*2.)+w);b=-.25;}}
   else{a=-.15+.04*sin(ph+w);b=-1.35;if(run>0.)a-=.25*sin(ph)*run;a-=.3*hit*(1.-down);if(m>3.5&&m<4.5)a=-.5;}}
  else if(kind<2.5||(kind>5.5&&kind<6.5)){ // bow
   bool sh=m>4.5&&m<5.5||kind>5.5;float pl=sh?smoothstep(.15,.55,fract(ph))*(1.-step(.8,fract(ph))):0.;
   if(wp){a=sh?-1.5:-.1+.4*sin(ph)*run;b=sh?-.35-1.9*pl:-.5;}else{a=sh?-1.55:-.2-.4*sin(ph)*run;b=sh?0.:-.5;}if(m>3.5&&m<4.5&&kind<3.){a=-2.6-.2*sin(uTime*6.+w);b=-.2;}}
  else{if(wp){a=-.35+.08*sin(uTime*2.+w)+.12*sin(ph)*run;b=-1.22;if(m>3.5&&m<4.5)a-=.5+.35*sin(uTime*4.+w);}else{a=.35*sin(ph)*run;b=-.6;}}
  a=mix(a,wp?-2.2-q:.6+q,dead);b=mix(b,-.4,dead);
  if(p.y<py-.262)joint(p,n,py-.25,pz,b);joint(p,n,py,pz,a);}
 else if(part>5.5&&part<6.5)joint(p,n,py,pz,ph*1.1);
 else if(part>6.5)joint(p,n,py,pz,.12*sin(uTime*1.1+w)-.5*up-.7*(m>3.5&&m<4.5?1.:0.));
 if(nap>.5&&foot&&part<.5&&p.y>1.34)joint(p,n,1.38,0.,.72*smoothstep(1.34,1.46,p.y));
 if(foot){float lean=.2*run+.16*down-.12*up+nap*(.14+.05*sin(uTime*.9+w*3.));if(nap>.5)p.x+=.05*sin(uTime*.55+w*5.)*p.y;if(p.y>.86&&(part<.5||part>2.5))joint(p,n,.86,0.,lean);p.y+=abs(sin(ph))*.07*run-.05*hit;p.x+=sin(ph)*.025*run+idle*.012*sin(uTime*1.3+w)*p.y;if(m>3.5&&m<4.5)p.y+=max(0.,sin(uTime*(6.+q*3.)+w))*.12;}
 else if(kind<5.5)p.y+=.1*run*sin(ph*2.);
 if(dead>0.){float t=ph,f=smoothstep(0.,.5,t),s=q<.62?-1.:1.;float ang=foot?s*1.5*f:0.;if(foot){p=rX(p,ang);n=rX(n,ang);p.y+=.13*f;}else{float c=cos(1.45*f),z=sin(1.45*f)*(q<.5?1.:-1.);p.xy=mat2(c,z,-z,c)*p.xy;n.xy=mat2(c,z,-z,c)*n.xy;p.y+=(kind>6.5?.8:.32)*f;}float a=clamp(t/.55,0.,1.);p.y+=v*3.6*a*(1.-a);p.z-=v*1.1*a;p.y-=max(0.,t-8.5)*.35*step(t,30.);}
}`;
const HOOK = (kind: number) => ({ common: `#include <common>\n${LIMBS}`, normal: `#include <beginnormal_vertex>\nvec3 lp=position;limbs(lp,objectNormal,${kind.toFixed(1)});`, begin: 'vec3 transformed=lp;' });
function mat(kind: number) {
  const m = material({ rim: 0.5, skin: true }), was = m.onBeforeCompile.bind(m), key = m.customProgramCacheKey(); m.onBeforeCompile = (s, r) => { was(s, r); const h = HOOK(kind); s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>`).replace(/void main\(\) \{/, `${LIMBS}\nvoid main() {`).replace('#include <beginnormal_vertex>', h.normal).replace('#include <begin_vertex>', h.begin); }; m.customProgramCacheKey = () => key + 'sena' + kind; return m;
}
function depth(kind: number, time: { value: number }) { const m = new THREE.MeshDepthMaterial(); m.onBeforeCompile = (s) => { s.uniforms.uTime = time; s.vertexShader = s.vertexShader.replace(/void main\(\) \{/, `uniform float uTime;${LIMBS}\nvoid main() {`).replace('#include <begin_vertex>', `vec3 dn=vec3(0.,1.,0.);vec3 transformed=position;limbs(transformed,dn,${kind.toFixed(1)});`); }; m.customProgramCacheKey = () => 'senad' + kind; return m; }
interface Pack { near: THREE.InstancedMesh; far: THREE.InstancedMesh; nA: THREE.InstancedBufferAttribute; fA: THREE.InstancedBufferAttribute }
export class Army {
  group = new THREE.Group(); private packs: Pack[][] = [[], []]; private fr = new THREE.Frustum(); private vp = new THREE.Matrix4(); private s = new THREE.Sphere(new THREE.Vector3(), 2.4); /** how far the good soldiers go */ reach = 30; /** a slow computer: fewer good soldiers, and only the great ones throw a shadow */ lite = false; shown = { near: 0, far: 0 }; private cn = new Int32Array(32);
  constructor(scene: THREE.Scene, props: Map<string, THREE.BufferGeometry>, time: { value: number }, cap: number) {
    scene.add(this.group); const geo = (side: number, kind: number, l: string) => { const L: THREE.BufferGeometry[] = []; for (const [n, g] of props) { const m = n.match(/^K_(\d)_(\d)_(\w)_(\d)_(-?\d+)_(-?\d+)$/); if (!m || +m[1] !== side || +m[2] !== kind || m[3] !== l) continue; const q = g.clone(), c = q.attributes.position.count, a = new Float32Array(c * 3); for (let i = 0; i < c; i++) a.set([+m[4], +m[5] / 100, +m[6] / 100], i * 3); q.setAttribute('aL', new THREE.BufferAttribute(a, 3)); for (const k of Object.keys(q.attributes)) if (!/position|normal|color|aL/.test(k)) q.deleteAttribute(k); L.push(q); } if (!L.length) throw new Error(`missing soldier ${side} ${kind} ${l}`); return mergeGeometries(L)!; };
    for (const side of [0, 1]) for (let k = 0; k < KINDS8; k++) { const m = mat(k), n = k < 5 ? 260 : k === 5 ? 60 : 14, fN = k < 5 ? Math.ceil(cap * 0.3) : k === 5 ? 80 : 20, mk = (g: THREE.BufferGeometry, c: number, near: boolean) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(c * 4), 4).setUsage(THREE.DynamicDrawUsage); g.setAttribute('aA', a); const im = new THREE.InstancedMesh(g, m, c); im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); im.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(c * 3).fill(1), 3).setUsage(THREE.DynamicDrawUsage); im.frustumCulled = false; im.count = 0; im.receiveShadow = near; im.castShadow = near; if (near) im.customDepthMaterial = depth(k, time); this.group.add(im); return [im, a] as const; }; const [near, nA] = mk(geo(side, k, 'n'), n, true), [far, fA] = mk(geo(side, k, 'f'), fN, false); this.packs[side].push({ near, far, nA, fA }); }
  }
  hide() { this.group.visible = false; }
  /** how much bigger the men are drawn, for the view from high above */ grow = 1;
  draw(S: Sena, al: number, cam: THREE.PerspectiveCamera, focus: { x: number; z: number }, gy: (x: number, z: number) => number, blind: ((x: number, z: number) => boolean) | null = null) {
    this.group.visible = true; this.vp.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); this.fr.setFromProjectionMatrix(this.vp); const cn = this.cn; cn.fill(0); const R2 = (this.lite ? 0.42 : 1) * this.reach * this.reach, cx = cam.position.x, cz = cam.position.z, sp = this.s; let N = 0, F = 0;
    for (let i = 0; i < S.n; i++) {
      const x = S.px[i] + (S.x[i] - S.px[i]) * al, z = S.pz[i] + (S.z[i] - S.pz[i]) * al; if (x > 500) continue; const k = S.kind[i], y = gy(x, z); sp.center.set(x, y + (k > 5 ? 2 : 1), z); sp.radius = k > 5 ? 4 : 1.9; if (!this.fr.intersectsSphere(sp)) continue; const dx = x - focus.x, dz = z - focus.z, d2 = dx * dx + dz * dz, P = this.packs[S.side[i]][k]; if (blind && blind(x, z)) continue; let near = d2 < R2 * (k > 5 ? 2.2 : 1), id = (S.side[i] * 8 + k) * 2, im = P.near, a = P.nA; if (near && cn[id] >= im.instanceMatrix.count) near = false; if (!near) { id++; im = P.far; a = P.fA; if (cn[id] >= im.instanceMatrix.count) continue; }
      const n = cn[id]++, q = S.sd[i], sc = (k < 5 ? 1.05 + 0.11 * ((q * 31) % 1) : 1.08) * (near ? 1 : 1.02) * this.grow, s = Math.sin(S.f[i]) * sc, c = Math.cos(S.f[i]) * sc, M = im.instanceMatrix.array as Float32Array, o = n * 16; M[o] = c; M[o + 1] = 0; M[o + 2] = -s; M[o + 3] = 0; M[o + 4] = 0; M[o + 5] = sc; M[o + 6] = 0; M[o + 7] = 0; M[o + 8] = s; M[o + 9] = 0; M[o + 10] = c; M[o + 11] = 0; M[o + 12] = x; M[o + 13] = y; M[o + 14] = z; M[o + 15] = 1;
      const A = a.array as Float32Array, m = S.mode[i]; A[n * 4] = m; A[n * 4 + 1] = m === 3 ? S.ph[i] : S.ph[i]; A[n * 4 + 2] = m === 3 ? S.fling[i] : S.k[i]; A[n * 4 + 3] = q; const C = im.instanceColor!.array as Float32Array, b = 0.88 + 0.24 * ((q * 71) % 1); C[n * 3] = b * (0.95 + 0.1 * ((q * 13) % 1)); C[n * 3 + 1] = b; C[n * 3 + 2] = b * (0.94 + 0.1 * ((q * 29) % 1)); if (near) N++; else F++; void cx; void cz;
    }
    for (const s of [0, 1]) for (let k = 0; k < KINDS8; k++) { const P = this.packs[s][k], id = (s * 8 + k) * 2; for (const [im, a, n] of [[P.near, P.nA, cn[id]], [P.far, P.fA, cn[id + 1]]] as const) { im.count = n; im.visible = n > 0; if (im === P.near) im.castShadow = !this.lite || k > 5; if (!n) continue; for (const [b, w] of [[im.instanceMatrix, 16], [im.instanceColor!, 3], [a, 4]] as const) { b.clearUpdateRanges(); b.addUpdateRange(0, n * w); b.needsUpdate = true; } } } this.shown = { near: N, far: F };
  }
}
