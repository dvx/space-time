// Emissive dissolve after Jatin Chopra (Codrops). See sources.txt and licenses.txt.
// Evaluate the same field on the surface and at each spark's point of origin.
import * as T from 'three'
import type { Track } from './detector-tracks'
import { simplexNoise } from './phase'

const field = `
uniform float eventTime;
${simplexNoise}
float burnAt(vec3 p){
   vec2 q=p.xy+vec2(.47,-.81)*p.z;
   float roughness=.027*snoise(q*14.0)+.012*snoise(q*61.0);
   return .33+.43*log(1.0+2.0*length(p))+roughness;
}
`

type Band = T.InstancedMesh<T.BoxGeometry, T.MeshBasicMaterial>

// Sample the existing cone walls, curved tracks and rings in detector coordinates.
// Weight triangles by area so sampling doesn't pile up at the collision.
function sampleSources(fan: T.Mesh, tracks: Track[], bands: Band[]) {
  const positions: number[] = [],
    seeds: number[] = [],
    p = new T.Vector3(),
    tri = new T.Triangle()
  const rand = Math.random
  function add() {
    positions.push(p.x, p.y, p.z)
    seeds.push(rand(), rand(), rand(), rand())
  }
  const xyz = fan.geometry.attributes.position
  for (let i = 0; i < xyz.count; i += 3) {
    tri.setFromAttributeAndIndices(xyz, i, i + 1, i + 2)
    const count = Math.floor(tri.getArea() * 2600 + rand())
    for (let k = 0; k < count; k++) {
      const u = Math.sqrt(rand()),
        v = rand()
      p.copy(tri.a)
        .multiplyScalar(1 - u)
        .addScaledVector(tri.b, u * (1 - v))
        .addScaledVector(tri.c, u * v)
      add()
    }
  }
  for (const { curve } of tracks) {
    const n = Math.ceil(curve.at(-1)!.length() * 48)
    for (let i = 0; i < n; i++) {
      const f = Math.sqrt((i + rand()) / n) * (curve.length - 1),
        j = Math.floor(f)
      p.lerpVectors(curve[j], curve[j + 1], f - j)
      add()
    }
  }
  const cell = new T.Matrix4()
  for (const band of bands) {
    for (let i = 0; i < band.count; i++) {
      band.getMatrixAt(i, cell)
      p.setFromMatrixPosition(cell)
      add()
    }
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('seed', new T.Float32BufferAttribute(seeds, 4))
  return geometry
}

export function dissolve(
  event: T.Group,
  fan: T.Mesh<T.BufferGeometry, T.MeshBasicMaterial>,
  traces: T.LineSegments<T.BufferGeometry, T.LineBasicMaterial>,
  dots: T.Points<T.BufferGeometry, T.PointsMaterial>,
  ribbons: T.Mesh<T.BufferGeometry, T.MeshBasicMaterial>,
  tracks: Track[],
  bands: Band[],
) {
  const time = { value: 0 },
    height = { value: 1 }
  // All outgoing geometry is debris. The center nucleus is a separate object.
  for (const object of [fan, traces, dots, ribbons, ...bands]) {
    object.material.onBeforeCompile = (shader) => {
      shader.uniforms.eventTime = time
      const vary = 'varying vec3 vSource;\n'
      shader.vertexShader =
        vary +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
            #ifdef USE_INSTANCING
              vSource=(instanceMatrix*vec4(position,1.)).xyz;
            #else
              vSource=position;
            #endif`,
        )
      shader.fragmentShader =
        vary +
        field +
        shader.fragmentShader.replace(
          '#include <color_fragment>',
          `#include <color_fragment>
            if(eventTime>.28){
               float remaining=burnAt(vSource)-eventTime;
               if(remaining<-.004)discard;
               float edge=1.0-smoothstep(0.,.019,remaining);
               diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.0,.135,.003),edge);
               diffuseColor.a*=smoothstep(-.004,.002,remaining)*(1.+.8*edge);
            }`,
        )
    }
  }
  const sparks = new T.Points(
    sampleSources(fan, tracks, bands),
    new T.ShaderMaterial({
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      depthTest: false,
      toneMapped: false,
      uniforms: { eventTime: time, screenHeight: height },
      vertexShader: `
         ${field}
         attribute vec4 seed;
         uniform float screenHeight;
         varying float glow;
         varying float heat;
         void main(){
            float age=eventTime-burnAt(position);
            float life=age/(.13+.19*seed.w);
            if(life<0. || life>=1.){
               gl_PointSize=1.;
               gl_Position=vec4(2.,2.,2.,1.);
               return;
            }
            vec3 outward=normalize(position);
            vec3 side=normalize(vec3(-outward.y,outward.x,0.));
            vec3 up=cross(outward,side);
            // Detach at the hot edge, fan outward and drift as the sparks cool.
            float phase=6.2831853*seed.y;
            float travel=life*(1.45-.45*life);
            float bend=sin(phase+life*4.)-sin(phase);
            vec3 drift=side*cos(phase)+up*sin(phase);
            vec3 p=position+travel*(outward*(.07+.23*seed.x)+drift*(.015+.11*seed.z));
            p+=.014*bend*side+.009*life*up;
            vec4 eye=modelViewMatrix*vec4(p,1.);
            gl_Position=projectionMatrix*eye;
            heat=(1.-life)*(.65+.35*seed.z);
            glow=(.5+.5*seed.x)*(1.-smoothstep(.12,1.,life))*(1.-smoothstep(.87,1.,eventTime));
            gl_PointSize=max(1.5,screenHeight*(.003+.008*seed.z*seed.z)*(.6+.4*heat)*10.5/-eye.z);
         }`,
      fragmentShader: `
         varying float glow;
         varying float heat;
         void main(){
            vec2 uv=gl_PointCoord*2.-1.;
            float d=dot(uv,uv);
            float core=exp(-19.*d);
            float halo=.26*exp(-4.6*d);
            vec3 ember=mix(vec3(1.,.15,.012),vec3(1.,.54,.095),heat);
            gl_FragColor=vec4(ember,(1.45*core+halo)*glow);
         }`,
    }),
  )
  sparks.frustumCulled = false
  sparks.onBeforeRender = (renderer) => {
    height.value = renderer.domElement.height
  }
  event.add(sparks)
  // The fork samples and particle tips have their own materials. Shrink
  // them at the same radial front as the traces after each track update.
  const emitters = tracks.flatMap(({ midpoint, tip }) => [midpoint?.node, tip])
  return (progress: number) => {
    const t = progress > 0 ? 0.28 + 0.72 * progress : 0
    time.value = t
    sparks.visible = t > 0 && t < 1
    fan.visible = t < 0.8
    if (!progress) return
    for (const node of emitters) {
      if (!node) continue
      const arrival = 0.33 + 0.43 * Math.log1p(2 * node.position.length())
      const fade = T.MathUtils.smoothstep(t, arrival - 0.05, arrival + 0.025)
      if (fade === 1) node.visible = false
      else node.scale.multiplyScalar(1 - fade)
    }
  }
}
