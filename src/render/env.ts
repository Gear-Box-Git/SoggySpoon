import * as THREE from 'three';
/** Soft studio surroundings for reflections in enamel and water, built from a few glowing panels. */
export function makeEnv(r: THREE.WebGLRenderer, night = false): THREE.Texture {
  const s = new THREE.Scene();
  const k = night ? 0.32 : 1;
  const room = new THREE.Mesh(new THREE.SphereGeometry(20, 24, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, uniforms: { a: { value: new THREE.Color(night ? '#1c3350' : '#cfe6f2').multiplyScalar(night ? 0.9 : 1) }, b: { value: new THREE.Color(night ? '#1d2a26' : '#9fb089') } },
    vertexShader: 'varying float y; void main(){y=normalize(position).y; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'uniform vec3 a,b; varying float y; void main(){gl_FragColor=vec4(mix(b,a,smoothstep(-.25,.35,y)),1.);}',
  }));
  s.add(room);
  const panel = (x: number, y: number, z: number, w: number, h: number, i: number, c = '#ffffff') => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i * k), side: THREE.DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m);
  };
  panel(-7, 10, 5, 6, 5, 7, '#fff4e0'); panel(8, 7, 4, 3, 6, 3, '#eaf4ff'); panel(0, 12, -6, 9, 3, 2.5);
  const g = new THREE.PMREMGenerator(r), t = g.fromScene(s, 0.03).texture;
  g.dispose();
  return t;
}
