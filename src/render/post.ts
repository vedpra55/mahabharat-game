import * as THREE from 'three';
import type { Sky } from './sky';
/** Scene in HDR, a soft glow, then tone mapping and the colour grade. */
export class Post {
  rt: THREE.WebGLRenderTarget; down: THREE.WebGLRenderTarget[] = []; cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); quad: THREE.Mesh; scene = new THREE.Scene(); mDown: THREE.ShaderMaterial; mUp: THREE.ShaderMaterial; mOut: THREE.ShaderMaterial; bloom = true;
  constructor(private r: THREE.WebGLRenderer, samples: number) {
    const o = { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter } as const; this.rt = new THREE.WebGLRenderTarget(4, 4, { ...o, samples }); for (let i = 0; i < 5; i++) this.down.push(new THREE.WebGLRenderTarget(4, 4, { ...o, depthBuffer: false }));
    const vs = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', mk = (f: string, un: any, x = {}) => new THREE.ShaderMaterial({ vertexShader: vs, fragmentShader: f, uniforms: un, depthTest: false, depthWrite: false, toneMapped: false, ...x });
    this.mDown = mk(`varying vec2 u;uniform sampler2D t;uniform vec2 px;uniform float first;vec3 g(vec2 o){vec3 c=min(texture2D(t,u+o*px).rgb,vec3(14.));if(first>.5){float l=max(c.r,max(c.g,c.b));c*=smoothstep(.95,2.2,l);}return c;}void main(){gl_FragColor=vec4(g(vec2(0))*.25+(g(vec2(1,1))+g(vec2(-1,1))+g(vec2(1,-1))+g(vec2(-1,-1)))*.1875,1.);}`, { t: { value: null }, px: { value: new THREE.Vector2() }, first: { value: 0 } });
    this.mUp = mk(`varying vec2 u;uniform sampler2D t;uniform vec2 px;void main(){vec3 c=vec3(0);c+=texture2D(t,u+px*vec2(-1,-1)).rgb+texture2D(t,u+px*vec2(1,-1)).rgb+texture2D(t,u+px*vec2(-1,1)).rgb+texture2D(t,u+px*vec2(1,1)).rgb;c+=2.*(texture2D(t,u+px*vec2(0,1)).rgb+texture2D(t,u+px*vec2(0,-1)).rgb+texture2D(t,u+px*vec2(1,0)).rgb+texture2D(t,u+px*vec2(-1,0)).rgb);c+=4.*texture2D(t,u).rgb;gl_FragColor=vec4(c/16.*.85,1.);}`, { t: { value: null }, px: { value: new THREE.Vector2() } }, { blending: THREE.AdditiveBlending, transparent: true });
    this.mOut = mk(`varying vec2 u;uniform sampler2D t,b;uniform float ex,sat,con,bl,hurt,time,asp,grey;uniform vec3 lo,hi;
      vec3 aces(vec3 v){mat3 i=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777),o=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);v=i*v;v=(v*(v+.0245786)-.000090537)/(v*(.983729*v+.432951)+.238081);return clamp(o*v,0.,1.);}
      void main(){vec3 c=texture2D(t,u).rgb+texture2D(b,u).rgb*bl;c=aces(c*ex*.92);c=pow(c,vec3(1./2.2));float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,sat*(1.-grey));c=(c-.46)*con+.46;l=clamp(l,0.,1.);
      c+=(lo-.12)*(1.-smoothstep(0.,.45,l))*.10;c*=mix(vec3(1.),hi,smoothstep(.45,1.,l)*.55);vec2 q=(u-.5)*vec2(mix(1.,asp,.35),1.);float v=smoothstep(.35,.95,length(q));c*=1.-v*.42;c=mix(c,vec3(.62,.04,.02),hurt*smoothstep(.22,.75,length(q)));
      c+=(fract(sin(dot(u*vec2(913.,711.)+time,vec2(12.9898,78.233)))*43758.5)-.5)/255.*1.5;gl_FragColor=vec4(clamp(c,0.,1.),1.);}`, { t: { value: null }, b: { value: null }, ex: { value: 1 }, sat: { value: 1 }, con: { value: 1 }, bl: { value: 0.5 }, hurt: { value: 0 }, time: { value: 0 }, asp: { value: 1.7 }, grey: { value: 0 }, lo: { value: new THREE.Color() }, hi: { value: new THREE.Color() } });
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.mOut); this.quad.frustumCulled = false; this.scene.add(this.quad);
  }
  size(w: number, h: number) { this.rt.setSize(w, h); this.down.forEach((d, i) => d.setSize(Math.max(2, w >> (i + 1)), Math.max(2, h >> (i + 1)))); this.mOut.uniforms.asp.value = w / h; }
  private pass(m: THREE.ShaderMaterial, to: THREE.WebGLRenderTarget | null) { this.quad.material = m; this.r.setRenderTarget(to); this.r.render(this.scene, this.cam); }
  render(scene: THREE.Scene, cam: THREE.Camera, g: Sky['grade'], hurt: number, grey: number, time: number) {
    const r = this.r; r.setRenderTarget(this.rt); r.clear(); r.render(scene, cam); const ac = r.autoClear; r.autoClear = false; const o = this.mOut.uniforms;
    if (this.bloom) { let src: THREE.WebGLRenderTarget = this.rt; this.down.forEach((d, i) => { const u = this.mDown.uniforms; u.t.value = src.texture; u.px.value.set(1 / src.width, 1 / src.height); u.first.value = i ? 0 : 1; this.pass(this.mDown, d); src = d; }); for (let i = this.down.length - 1; i > 0; i--) { const u = this.mUp.uniforms, s = this.down[i]; u.t.value = s.texture; u.px.value.set(1 / s.width, 1 / s.height); this.pass(this.mUp, this.down[i - 1]); } }
    o.t.value = this.rt.texture; o.b.value = this.down[0].texture; o.ex.value = g.exp; o.sat.value = g.sat; o.con.value = g.con; o.bl.value = this.bloom ? g.bloom * 0.55 : 0; o.lo.value.copy(g.lo); o.hi.value.copy(g.hi).convertLinearToSRGB(); o.hurt.value = hurt; o.grey.value = grey; o.time.value = time % 10; this.pass(this.mOut, null); r.autoClear = ac;
  }
}
