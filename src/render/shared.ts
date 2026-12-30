import * as THREE from 'three';
import { grain, smoothShadows } from './smooth';
smoothShadows();
/** Uniforms shared by every material, so time of day and weather change the whole picture together. */
export const G = {
  uTime: { value: 0 }, uPlayer: { value: new THREE.Vector3() }, uCam: { value: new THREE.Vector3() }, uWet: { value: 0 }, uWind: { value: 0.3 }, uCloud: { value: 0 },
  uRim: { value: new THREE.Color() }, uSky: { value: new THREE.Color() }, uHor: { value: new THREE.Color() }, uGround: { value: new THREE.Color() }, uFogC: { value: new THREE.Color() }, uFog: { value: new THREE.Vector3(0.01, 0, 0) }, // far density, mist, dust
  uGlow: { value: 1 }, uSun: { value: new THREE.Color() }, uSunDir: { value: new THREE.Vector3(0, 1, 0) }, uNight: { value: 0 }, uRain: { value: 0 }, uFade: { value: 1 }, /** 0 on Low: fewer reads for soft shadows and ground */ uFine: { value: 1 }, uGrain: { value: null as THREE.Texture | null }, /** how wild the people in the arena are */ uCheer: { value: 0 }, uSH: { value: Array.from({ length: 9 }, () => new THREE.Vector3()) },
};
export const NOISE = /* glsl */ `
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
const mat2 RT=mat2(.8,.6,-.6,.8);float fbm(vec2 p){float v=vn(p)*.55;p=RT*p*2.13+7.;v+=vn(p)*.29;p=RT*p*2.02+3.;return v+vn(p)*.16;}`;
export const COMMON = /* glsl */ `

#define SOFT_U
uniform float uTime,uWet,uWind,uCloud,uGlow,uNight,uRain,uFade,uFine;uniform vec3 uPlayer,uCam,uRim,uSky,uHor,uGround,uFogC,uFog,uSun,uSunDir;uniform sampler2D uGrain;uniform vec3 uSH[9];vec3 skyLight(vec3 n){float x=n.x,y=n.y,z=n.z;return max(vec3(0.),uSH[0]*.886227+2.*.511664*(uSH[1]*y+uSH[2]*z+uSH[3]*x)+2.*.429043*(uSH[4]*x*y+uSH[5]*y*z+uSH[7]*x*z)+uSH[6]*(.743125*z*z-.247708)+uSH[8]*.429043*(x*x-y*y))*.31831;}` + NOISE + /* glsl */ `
float cloudShade(vec3 w){float c=smoothstep(.46,.68,fbm(w.xz*.028+vec2(uTime*.012,uTime*.007)*(1.+uWind*2.)));return 1.-c*(.42*smoothstep(.05,.5,uCloud)*(1.-smoothstep(.75,1.,uCloud)*.8));}
// Fog thickens with distance from the player, never on top of the fight, so contrast stays high in the centre.
vec3 airy(vec3 col,vec3 w){float d=length(w.xz-uPlayer.xz);float far=1.-exp(-max(0.,d-26.)*uFog.x);
 float roll=fbm(w.xz*.07+vec2(uTime*.05,-uTime*.03));float mist=uFog.y*smoothstep(3.2,-.4,w.y)*smoothstep(.28,.72,roll)*smoothstep(3.,13.,d)*.78;
 float grit=uFog.z*smoothstep(.35,.75,fbm(w.xz*.05+vec2(-uTime*.55,uTime*.12)))*.42*smoothstep(2.,14.,d);
 col=mix(col,uFogC,clamp(max(far,mist),0.,.9));return mix(col,uFogC*vec3(1.05,.86,.62),grit);}`;
export interface Opts { wind?: number; fade?: boolean; rim?: number; double?: boolean; rough?: number; skin?: boolean; /** a part of the same light for walls in the shade */ lift?: number; /** people on benches: they sway, and jump when they cheer */ crowd?: boolean; terrain?: boolean; flash?: boolean; hide?: boolean; /** the fine roughness of clay, wood and stone; only for things that stand still */ grain?: number; /** takes a colour: only the near-white parts are dyed, trim keeps its own */ tint?: boolean; /** knows skin, hair and cloth from each other by the paint's alpha */ people?: boolean }
export function material(o: Opts = {}) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: o.rough ?? 0.86, metalness: 0, side: o.double ? THREE.DoubleSide : THREE.FrontSide });
  G.uGrain.value ??= grain(); const own = { uFlash: { value: new THREE.Color(0, 0, 0) }, uHide: { value: 0 }, uTint: { value: new THREE.Color(1, 1, 1) } }; (m as any).own = own;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, G, own);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vW;uniform float uTime,uWind,uCheer;${o.people ? 'varying vec3 vP;' : ''}${o.terrain ? 'attribute vec3 aMask;varying vec3 vMask;' : ''}`)
      .replace('#include <project_vertex>', /* glsl */ `
      #ifdef USE_INSTANCING
        mat4 wM=modelMatrix*instanceMatrix;
      #else
        mat4 wM=modelMatrix;
      #endif
      ${o.terrain ? 'vMask=aMask;' : ''}${o.people ? 'vP=position;' : ''}
      ${o.crowd ? `{float q=fract(sin(dot(vec2(wM[3].x,wM[3].z),vec2(12.98,78.23)))*43758.5);float k=clamp(uCheer*1.5-q*.7,0.,1.);transformed.y+=max(0.,sin(uTime*(8.+q*3.)+q*6.28))*.3*k;transformed.x+=sin(uTime*(1.1+q)+q*9.)*(.035+.05*k)*transformed.y;transformed.z+=sin(uTime*(.8+q*.6)+q*5.)*.03*transformed.y;}` : ''}
      ${o.wind ? `{vec3 b=vec3(wM[3].x,0.,wM[3].z);float k=max(0.,transformed.y-.25)*${o.wind.toFixed(3)};float g=sin(uTime*(1.1+uWind*1.6)+b.x*.25+b.z*.18)*.6+sin(uTime*2.7+b.x*.7+transformed.x*1.3)*.25+uWind*.55;transformed.x+=g*k*(.25+uWind);transformed.z+=sin(uTime*1.7+b.z*.4+transformed.z)*k*.3*(.25+uWind);
        transformed+=objectNormal*sin(uTime*5.+transformed.x*4.+transformed.y*3.)*.014*(.4+uWind*1.6);}` : ''}
      vW=(wM*vec4(transformed,1.)).xyz;
      #include <project_vertex>`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vW;uniform vec3 uFlash,uTint;uniform float uHide;${o.people ? 'varying vec3 vP;' : ''}${o.terrain ? 'varying vec3 vMask;' : ''}${COMMON}`)
      .replace('#include <clipping_planes_fragment>', o.fade ? /* glsl */ `{vec3 a=uPlayer+vec3(0,1.,0),r=a-uCam;float t=clamp(dot(vW-uCam,r)/dot(r,r),0.,1.);float d=length(vW-(uCam+r*t));float cut=(1.-smoothstep(1.7,3.1,d))*step(t,.965)*uFade*step(.6,vW.y);
        vec2 p=mod(gl_FragCoord.xy,4.);float bay=fract((p.x*2.+p.y*3.)*.3125+floor(p.x*.5)*.125+floor(p.y*.5)*.1875);${o.hide ? 'if(uHide>bay)discard;' : ''}if(cut*.86>bay)discard;}` : '')
      .replace('#include <roughnessmap_fragment>', o.terrain ? TERRAIN : /* glsl */ `float roughnessFactor=roughness;
        #ifdef USE_COLOR_ALPHA
          float mtl=1.-smoothstep(.1,.3,vColor.a),glw=1.-smoothstep(.06,.2,abs(vColor.a-.5));float pane=1.-smoothstep(.02,.04,abs(vColor.a-.42));diffuseColor.rgb*=mix(1.,.07,pane);
        #else
          float mtl=0.,glw=0.,pane=0.;
        #endif
        ${o.tint ? '{float hi=max(diffuseColor.r,max(diffuseColor.g,diffuseColor.b)),lo=min(diffuseColor.r,min(diffuseColor.g,diffuseColor.b));diffuseColor.rgb=mix(diffuseColor.rgb*uTint,diffuseColor.rgb,max(smoothstep(.30,.5,(hi-lo)/max(hi,.001)),1.-smoothstep(.02,.06,hi)));}' : ''}${o.people ? PEOPLE : ''}roughnessFactor=mix(roughnessFactor,.36,mtl);roughnessFactor=mix(roughnessFactor,.42,uWet*.7);diffuseColor.rgb*=1.-.22*uWet*(1.-mtl);${o.grain ? GRAIN(o.grain) : ''}`)
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=mtl*.55;')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=diffuseColor.rgb*mix(glw,14.*uNight,pane)*uGlow*2.6;')
      .replace('#include <normal_fragment_begin>', o.double ? '#include <normal_fragment_begin>\nnormal=normalize(vNormal);' : o.terrain ? '#include <normal_fragment_begin>\n{vec2 b=(gA.ba-.5)*2.+(gB.ba-.5)*1.4;vec3 q=vec3(b.x,0.,b.y)*(.5+.35*path)*(1.-pudd)*gK;normal=normalize(normal+(viewMatrix*vec4(q,0.)).xyz);}' : o.grain ? `#include <normal_fragment_begin>\n{vec3 q=gX>.5?vec3(0.,gA.a-.5,gA.b-.5):gY>.5?vec3(gA.b-.5,0.,gA.a-.5):vec3(gA.b-.5,gA.a-.5,0.);normal=normalize(normal+(viewMatrix*vec4(q,0.)).xyz*${(1.1 * o.grain).toFixed(2)}*gK);}` : '#include <normal_fragment_begin>') // leaves and blades are lit by their painted normals on both sides
      .replace('#include <opaque_fragment>', /* glsl */ `
        vec3 wn=inverseTransformDirection(normal,viewMatrix);vec3 wv=normalize(cameraPosition-vW);
        reflectedLight.directDiffuse*=cloudShade(vW);reflectedLight.indirectDiffuse+=skyLight(wn)*diffuseColor.rgb*(1.-mtl*.55);outgoingLight=reflectedLight.directDiffuse+reflectedLight.indirectDiffuse+reflectedLight.directSpecular+reflectedLight.indirectSpecular+totalEmissiveRadiance;
        vec3 rf=reflect(-wv,wn);vec3 env=mix(uGround,mix(uHor,uSky,smoothstep(.1,.8,rf.y)),smoothstep(-.25,.25,rf.y));outgoingLight+=env*diffuseColor.rgb*mtl*1.2;
        float fres=pow(1.-max(dot(wn,wv),0.),3.);outgoingLight+=env*(.02+.5*fres)*(1.-roughnessFactor)*(1.-roughnessFactor)*(1.-mtl);outgoingLight+=uRim*.6*fres*${(o.rim ?? 0.35).toFixed(2)}*(.35+.65*max(wn.y,0.))*(diffuseColor.rgb*.7+.3);
        ${o.wind ? 'float back=max(dot(-wv,uSunDir),0.);outgoingLight+=diffuseColor.rgb*uSun*pow(back,2.)*.35;' : ''}
        ${o.terrain ? 'outgoingLight+=mix(uHor,uSky,.35)*pudd*(.16+.8*fres);' : ''}
${o.lift ? `outgoingLight+=diffuseColor.rgb*(uHor*.5+uSky*.3)*${(o.lift * 0.35).toFixed(2)};` : ''}${o.skin ? 'outgoingLight+=diffuseColor.rgb*(uHor*.5+uSun*.12+uSky*.2+.04)*(.2+.8*max(dot(wn,wv),0.))*(1.-mtl*.5)*mix(.34,.75,uNight);' : ''} // a little light from the camera, so faces are never lost
        ${o.people ? 'outgoingLight+=diffuseColor.rgb*sk*(vec3(1.,.36,.2)*uSun*smoothstep(-.45,.25,dot(wn,uSunDir))*(1.-smoothstep(.1,.6,dot(wn,uSunDir)))*.16);outgoingLight+=env*fres*(hr*.16+cl*.16)*mix(vec3(1.),diffuseColor.rgb*3.,cl);' : ''}outgoingLight+=uFlash;
        #include <opaque_fragment>`)
      .replace('#include <fog_fragment>', 'gl_FragColor.rgb=airy(gl_FragColor.rgb,vW);');
  };
  m.customProgramCacheKey = () => JSON.stringify(o); return m;
}
/** Skin is warm and a little shiny, hair has a sheen, cloth shows its threads when you stand close. */
const PEOPLE = /* glsl */ `float pA=vColor.a,sk=1.-smoothstep(.008,.015,abs(pA-.97)),hr=1.-smoothstep(.008,.015,abs(pA-.94)),cl=smoothstep(.835,.845,pA)*(1.-smoothstep(.918,.925,pA));float pN=1.-smoothstep(2.5,9.,length(vW-cameraPosition)*.8);
 {float t=sin(vP.y*1500.)*sin((vP.x+vP.z)*1500.);float s=vn(vP.xy*34.+vP.z*21.);diffuseColor.rgb*=1.+cl*(t*.06*pN+(s-.5)*.12)+hr*(vn(vec2((vP.x+vP.z*.7)*420.,vP.y*18.))-.5)*.55*pN;diffuseColor.rgb*=mix(vec3(1.),mix(vec3(1.03,.97,.95),vec3(.97,1.,1.01),s),sk);}
 roughnessFactor=mix(roughnessFactor,.55,sk);roughnessFactor=mix(roughnessFactor,.62,hr);roughnessFactor=mix(roughnessFactor,.93,cl);`;
const GRAIN = (k: number) => /* glsl */ `vec3 gN=abs(normalize(cross(dFdx(vW),dFdy(vW))));float gX=step(gN.y,gN.x)*step(gN.z,gN.x),gY=(1.-gX)*step(gN.z,gN.y),gK=1.-smoothstep(16.,46.,length(vW-cameraPosition)*.6);vec4 gA=texture2D(uGrain,(gX>.5?vW.zy:gY>.5?vW.xz:vW.xy)*.42);float gS=texture2D(uGrain,(gX>.5?vW.zy:gY>.5?vW.xz:vW.xy)*.071+.3).r;diffuseColor.rgb*=1.+((gA.r-.5)*.5+(gS-.5)*.55)*${k.toFixed(2)};`;
const TERRAIN = /* glsl */ `
 float mtl=0.,glw=0.,pane=0.;vec4 gA=texture2D(uGrain,vW.xz*.31),gB=uFine>.5?texture2D(uGrain,(RT*vW.xz)*1.13+.4):gA;float gK=1.-smoothstep(18.,60.,length(vW-cameraPosition)*.6);float n1=fbm(vW.xz*.09),n2=fbm(vW.xz*.55+9.),n3=vn(RT*vW.xz*7.3)*.6+vn(RT*RT*vW.xz*15.1)*.4;
 float path=smoothstep(.34,.62,vMask.x+(n2-.5)*.55+(n3-.5)*.12);float beach=smoothstep(.3,.7,vMask.y+(n2-.5)*.4);
 vec3 grass=mix(vec3(.105,.215,.035),vec3(.30,.37,.055),smoothstep(.3,.72,n1));grass=mix(grass,vec3(.44,.38,.09),smoothstep(.55,.85,fbm(vW.xz*.045+31.))*.65);grass*=.78+.44*n2;
 vec3 earth=mix(vec3(.35,.215,.11),vec3(.49,.33,.18),n2)*(.86+.28*n3);vec3 sand=mix(vec3(.60,.42,.22),vec3(.74,.56,.33),n2);
 vec3 c=mix(grass,earth,path);c=mix(c,sand,beach);float r=length(vW.xz);
 float yard=(1.-smoothstep(10.4,10.9,r))*max(0.,1.-vMask.z);c=mix(c,mix(vec3(.46,.31,.17),vec3(.60,.43,.25),n2)*(.9+.2*n3),yard);
 if(vMask.z<.5){ // rice-flour mandala on the practice yard
  float a=atan(vW.x,vW.z),worn=smoothstep(.25,.6,fbm(vW.xz*.8+4.)),w=0.;
  w+=1.-smoothstep(.05,.09,abs(r-10.2));w+=1.-smoothstep(.03,.06,abs(r-9.85));w+=1.-smoothstep(.03,.06,abs(r-4.6));
  float pet=abs(sin(a*8.));w+=1.-smoothstep(.04,.085,abs(r-(5.1+1.35*pow(pet,.55))));float p2=abs(cos(a*4.));w+=1.-smoothstep(.035,.075,abs(r-(1.5+2.2*pow(p2,.6))));w+=1.-smoothstep(.04,.07,abs(r-1.25));
  vec2 dq=vec2(mod(a*24./6.2832,1.)-.5,0.)*r*6.2832/24.;w+=1.-smoothstep(.1,.15,length(vec2(dq.x,r-9.3)));c=mix(c,vec3(.95,.86,.70),clamp(w,0.,1.)*worn*.8);
  c=mix(c,vec3(.72,.12,.05),(1.-smoothstep(.12,.17,length(vec2(dq.x,r-8.75))))*worn*.8);}
 c*=1.+(gA.r-.5)*.44+(gB.r-.5)*.26;float peb=max(gA.g,gB.g*.6)*gK;c=mix(c,mix(vec3(.30,.25,.20),vec3(.56,.48,.38),gB.r),smoothstep(.2,.6,peb)*(.1+.4*path)*(1.-yard*.6));
 if(vMask.z>1.2){ // worn paving stones
  vec2 q=vW.xz*vec2(.62,.95);float row=floor(q.y);q.x+=mod(row,2.)*.5+h21(vec2(row,3.))*.3;vec2 id=vec2(floor(q.x),row),f=fract(q);float e=min(min(f.x,1.-f.x)/.62,min(f.y,1.-f.y)/.95);float fw=max(fwidth(vW.x),fwidth(vW.z));float gap=mix(smoothstep(.01,.06+fw,e+(n3-.5)*.06),1.,smoothstep(.02,.12,fw)),bare=smoothstep(.47,.60,fbm(vW.xz*.16+41.)*.65+n2*.35);float t=h21(id);
  vec3 st=mix(vec3(.52,.35,.22),vec3(.68,.51,.35),t)*(.86+.28*gA.r)*mix(vec3(1.),vec3(1.06,.93,.86),step(.7,h21(id+7.)));vec3 pv=mix(c*.8,st,gap);c=mix(pv,mix(vec3(.47,.32,.19),vec3(.60,.43,.27),n3),bare*.92*path+(1.-path));}
 float low=smoothstep(.40,.33,fbm(vW.xz*.42+17.)+(n3-.5)*.05);float pudd=low*smoothstep(.45,.9,uWet)*(.12+.88*path)*(1.-beach);
 if(vMask.z>1.2)c*=vColor.rgb;
 diffuseColor.rgb=c*(1.-.34*uWet)*(1.-.45*pudd);float roughnessFactor=mix(mix(.95,.6,uWet),.12,pudd);`;
/** A mark painted on the ground or in the air, with its own small shader. */
export const flat = (frag: string, uniforms: Record<string, THREE.IUniform> = {}, vert = 'gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);', add = true) => new THREE.ShaderMaterial({ uniforms: { ...G, ...uniforms } as any, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, vertexShader: `varying vec2 u;varying vec3 vW;void main(){u=uv;${vert}}`, fragmentShader: `varying vec2 u;varying vec3 vW;${Object.keys(uniforms).map((k) => `uniform float ${k};`).join('')}${COMMON}void main(){${frag}}` });
