import * as THREE from 'three';

/** Shared by every surface that can be under water. */
export const waterU = {
  uWater: { value: new THREE.Vector4(0, 1, 0, 0) },      // plane: normal and height, world space
  uTubPos: { value: new THREE.Vector4(0, 0, 0, 3.05) },  // tub centre and radius
  uTime: { value: 0 },
  uLight: { value: new THREE.Vector4(0, 0, 0, 0) },      // lantern pool: x z radius, w = 1 when dark
  uNight: { value: 0 },
  uTint: { value: new THREE.Color('#2f9fa6') },
};
const NOISE = `
float h31(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float vn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),
mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
`;
export const CAUSTIC = `
float caustic(vec2 p,float t){vec2 q=p*1.35;float a=sin(q.x*2.1+t*.9+sin(q.y*1.7-t*.6)*1.3)+sin(q.y*2.4-t*.8+sin(q.x*1.9+t*.5)*1.4)+sin((q.x+q.y)*1.6+t*.7);return pow(max(0.,1.-abs(a)*.62),3.);}
`;
const POOL = `
float pool(vec3 w){ if(uLight.w<.5) return 1.; float d=length(w.xz-uLight.xy); return smoothstep(uLight.z+.42,uLight.z-.18,d); }
`;
type Kind = 'food' | 'felt' | 'plain' | 'tub' | 'wood';

/**
 * One painted material for everything solid. Colour, gloss and glow come from the vertices.
 * food: tinted only slightly under water so its colour survives. felt: fuzzy, with a soft bright edge.
 */
export function painted(kind: Kind, opt: { side?: THREE.Side } = {}): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0, side: opt.side ?? THREE.FrontSide });
  m.envMapIntensity = kind === 'felt' || kind === 'wood' ? 0.35 : 0.6;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, waterU);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
attribute vec2 aSurf; varying vec2 vSurf; varying vec3 vW; varying vec3 vO;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
vSurf=aSurf; vO=position;
vec4 wq=vec4(position,1.);
#ifdef USE_INSTANCING
wq=instanceMatrix*wq;
#endif
vW=(modelMatrix*wq).xyz;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec2 vSurf; varying vec3 vW; varying vec3 vO;
uniform vec4 uWater; uniform vec4 uTubPos; uniform float uTime; uniform vec4 uLight; uniform float uNight; uniform vec3 uTint;
${NOISE}${CAUSTIC}${POOL}`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(vSurf.x, .06, 1.);')
      .replace('#include <normal_fragment_maps>', kind === 'felt' ? `
{ vec3 q=vO*34.; float e=.6; float a=vn(q)+.5*vn(q*2.3); vec3 g=vec3(vn(q+vec3(e,0,0))+.5*vn((q+vec3(e,0,0))*2.3)-a, vn(q+vec3(0,e,0))+.5*vn((q+vec3(0,e,0))*2.3)-a, vn(q+vec3(0,0,e))+.5*vn((q+vec3(0,0,e))*2.3)-a);
normal=normalize(normal-(viewMatrix*vec4(g,0.)).xyz*.42*smoothstep(.35,.95,vSurf.x)); }` : '')
      .replace('#include <opaque_fragment>', `
{ float nv=clamp(dot(normalize(normal),normalize(vViewPosition)),0.,1.);
${kind === 'felt' ? 'outgoingLight+=diffuseColor.rgb*pow(1.-nv,2.2)*.34*smoothstep(.35,.95,vSurf.x)*(1.-uNight*.6);' : ''}
${kind === 'wood' ? 'float gr=vn(vec3(vW.x*.9,vW.y*4.,vW.z*9.+vn(vW*1.2)*2.2)); outgoingLight*=.84+.3*gr;' : ''}
${kind === 'food' ? `
 float dep=uWater.w-dot(uWater.xyz,vW);
 bool inside=length(vW.xz-uTubPos.xz)<uTubPos.w && vW.y>uTubPos.y-.5;
 outgoingLight*=mix(.5,1.,smoothstep(0.,.42,nv));               // dark edge parts neighbours
 if(inside && dep>0.){
   float k=smoothstep(0.,.06,dep);
   vec3 lit=diffuseColor.rgb*(1.-uNight*.55);
   outgoingLight=mix(outgoingLight, outgoingLight*.72+lit*.3*mix(.55,1.,smoothstep(0.,.5,nv)), k);   // lift the shade so colour still reads
   outgoingLight=mix(outgoingLight, uTint*(1.-uNight*.7), k*min(.17,.07+dep*.075));
   outgoingLight+=lit*caustic(vW.xz,uTime)*.22*k;
 }
 if(inside) outgoingLight*=mix(.022,1.,pool(vW));` : ''}
${kind === 'tub' ? `
 float dep=uWater.w-dot(uWater.xyz,vW); float rr=length(vO.xz);
 if(dep>0. && rr<3.3 && vSurf.x>.2){ float k=smoothstep(0.,.05,dep); float dk=smoothstep(0.,1.5,dep);
   outgoingLight=mix(outgoingLight, outgoingLight*mix(vec3(.55,.88,.92),vec3(.12,.46,.54),dk), k);
   outgoingLight+=vec3(.55,.85,.8)*caustic(vW.xz,uTime)*.17*k*(1.-uNight*.75); }
 if(vSurf.x>.2) outgoingLight*=mix(.022,1.,pool(vW));` : ''}
 outgoingLight+=diffuseColor.rgb*vSurf.y;
}
#include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'painted-' + kind;
  return m;
}

/** The top of the water: almost clear, with moving glints and a bright shoreline. */
export function waterSurface(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { uTime: waterU.uTime, uNight: waterU.uNight, uLight: waterU.uLight, uR: { value: 3 }, uRip: { value: [0, 1, 2, 3].map(() => new THREE.Vector4(0, 0, -9, 0)) } },
    vertexShader: 'varying vec2 vP; varying vec3 vW; void main(){vP=position.xz; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader: `uniform float uTime,uNight,uR; uniform vec4 uLight; uniform vec4 uRip[4]; varying vec2 vP; varying vec3 vW; ${CAUSTIC}${POOL}
void main(){ float r=length(vP)/uR; float g=caustic(vP*.8+3.,uTime*.8)*.16; float edge=smoothstep(.93,.985,r)*.5; float a=.045+g*.55+edge;
 vec3 c=mix(vec3(.70,.93,.94),vec3(1.),edge+g);
 for(int i=0;i<4;i++){ float t=uTime-uRip[i].z; if(t>0.&&t<1.4){ float d=length(vP-uRip[i].xy); float w=exp(-pow((d-t*1.9)*7.,2.)); a+=w*.55*(1.-t/1.4)*uRip[i].w; } }
 float p=pool(vW); c*=mix(.12,1.,p)*(1.-uNight*.45); a*=mix(.5,1.,p);
 gl_FragColor=vec4(c,a); #include <colorspace_fragment>
}`.replace(' #include', '\n#include'),
  });
}
