import columns from './shaders/digital-rain.glsl?raw'
import simplexNoise from './shaders/simplex-noise.glsl?raw'
export { simplexNoise }
// Adapted from Rezmason's Matrix rain pass and Felix Turner's Bad TV
// and RGB Shift passes and Keijiro Takahashi’s KinoGlitch. See licenses/phase.txt for revisions and MIT credits.
import * as T from 'three'
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const clock = { value: 0 }
export const effect = { value: 0 }
try {
  if (localStorage.getItem('spacetime.effect') === 'matrix') effect.value = 1
} catch {}
export function chooseEffect(name: string) {
  effect.value = name === 'vcr' ? 0 : 1
  try {
    localStorage.setItem('spacetime.effect', name)
  } catch {}
}
// Thresholded horizontal cuts and channel damage from KinoGlitch. Group
// adjacent scanlines, with both long tears and smaller broken fragments.

export const tracking = `
uniform float time;
uniform float seed;
${simplexNoise}
vec3 blockDamage(vec2 pos,float surge){
  float tick=floor(time*8.0+seed);
  vec2 strip=vec2(floor(pos.y+seed*27.),tick);
  float n=fract(sin(dot(strip,vec2(12.9898,78.233)))*43758.5453);
  float dx=fract(sin(dot(strip,vec2(37.214,13.54)))*12821.232);
  float cell=fract(sin(dot(strip+floor(pos.x),vec2(45.62,17.231)))*25358.17);
  float thresh=1.001-(.21+.18*surge)*1.001;
  float wd=step(thresh,pow(n,2.5));
  float wc=step(thresh,pow(n,3.5));
  float wf=step(thresh,pow(cell,3.5));
  return vec3((dx-.5)*(.072*wd+.022*wf),wc,wf);
}
float deflection(float row, float distortion, float distortion2){
  const float speed=0.41;
  vec2 p=vec2(0.,row+seed);
  float ty = time*speed;
float yt = p.y - ty;
float offset = snoise(vec2(yt*3.0,0.0))*0.2;
offset = offset*distortion * offset*distortion * offset;
offset += snoise(vec2(yt*50.0,0.0))*distortion2*0.001;
  return offset;
}
`

// Both the palette and the full-resolution, isolated 3D nucleus are sampled
// as one signal. A torn line offsets the whole orbit, including every mote.
export function phaseMaterial(texture: T.Texture, small = false) {
  return new T.ShaderMaterial({
    uniforms: {
      tDiffuse: { value: texture },
      time: clock,
      seed: { value: Math.random() * 25 },
      resolution: { value: new T.Vector2(196, 196) },
      intensity: { value: 1 },
      digital: effect,
      sideOffset: { value: 0 },
    },
    depthTest: false,
    depthWrite: false,
    transparent: true,
    blending: T.AdditiveBlending,
    toneMapped: false,
    vertexShader: `varying vec2 vUv;uniform float sideOffset;
      void main(){vUv=uv;gl_Position=vec4(position.x+sideOffset,position.y,0.,1.);}`,
    fragmentShader:
      tracking +
      columns +
      `
    uniform vec2 resolution;
    uniform sampler2D tDiffuse;
    uniform float intensity;
    uniform float digital;
    varying vec2 vUv;
    float energy(vec3 c){return max(c.r,max(c.g,c.b));}
    void main(){
      vec2 pixel=1./resolution;
      float density=${small ? '34.' : '166.'};
      vec2 grid=vUv*resolution*pixel.y*density;
      vec2 cell=floor(grid);
      float row=floor(grid.y*2.)/(2.*density);
      float drift=snoise(vec2(time*1.87,seed+7.));
      float surge=smoothstep(.16,.61,drift);
      float band=deflection(row,1.82,2.5);
      float tear=smoothstep(.32,.78,snoise(vec2(row*15.-time*4.,seed)));
      float trackingError=band*(.16+surge*.31+tear*(1.1+surge*1.7));
      if(digital<.5)trackingError=deflection(vUv.y,1.86,2.7)*(.25+surge*.52+tear*.83);
      else trackingError*=.38;
      vec3 damage=blockDamage(vec2(grid.x*.21,grid.y*${small ? '.78' : '.57'}),surge)*(1.-digital);
      trackingError+=damage.x*${small ? '2.1' : '.77'};
      float aspect=resolution.y/resolution.x;
      vec2 p=vUv+vec2(trackingError*aspect,0.);
      vec2 offset=vec2(mix(.0021+.0026*surge+abs(trackingError)*.18,.0006,digital)*aspect,0.);
      vec3 cga=texture2D(tDiffuse,p).rgb;
      vec3 cr=texture2D(tDiffuse,p+offset).rgb;
      vec3 cb=texture2D(tDiffuse,p-offset).rgb;
      vec3 color=vec3(cr.r,cga.g,cb.b);
      if(digital<.5){
        vec3 echo=texture2D(tDiffuse,p-vec2(.007*aspect,0.)).rgb;
        color=color*.95+echo*.06;
        vec3 broken=mix(color.grb,vec3(.14,.92,1.)*energy(color),.58);
        color=mix(color,broken,.52*damage.y);
        color=mix(color,color.brg,.36*damage.z);
        float echoMask=damage.y*energy(texture2D(tDiffuse,vUv).rgb);
        color+=vec3(.87,.06,.36)*echoMask*.31;
        gl_FragColor=vec4(color,intensity);
        #include <colorspace_fragment>
        return;
      }
      vec2 glyph=cell+vec2(floor(seed*13.),0.);
      float rain=getRainBrightness(time,glyph);
      float head=step(.935,rain);
      float trail=pow(rain,2.75);
      vec2 sampleUV=(cell+.5)/density*vec2(aspect,1.);
      vec2 above=vec2(0.,(.5+rain*6.)/density);
      vec3 signal=texture2D(tDiffuse,sampleUV+above).rgb;
      float coverage=max(energy(cga),energy(signal));
      coverage=max(coverage,.75*energy(texture2D(tDiffuse,sampleUV+vec2(0.,.022)).rgb));
      if(coverage+energy(color)<.00026)discard;
      vec2 q=fract(grid);
      float fleck=step(.21,randomFloat(cell+floor(time*8.)))*step(.18,q.x)*step(.23,q.y);
      vec3 code=mix(vec3(.035,1.,.35),vec3(.45,1.,.78),head);
      float scan=.86+.14*sin(gl_FragCoord.y*2.08-time*.85);
      color*=scan*(.84+.19*rain);
      color+=code*sqrt(coverage)*(.12+fleck*1.45)*trail*(1.+tear);
      color+=vec3(.04,.41,.23)*tear*energy(cr)*surge;
      gl_FragColor=vec4(color,intensity);
      #include <colorspace_fragment>
    }`,
  })
}

// Distant charges and beams are smaller than the code grid. Bend their
// emission textures per scanline with the same live tracking signal.
export function phase(node: T.Object3D) {
  if (reduced.matches) return
  const seed = { value: Math.random() * 25 }
  node.traverse((o) => {
    if (!(o instanceof T.Sprite) || !o.material.map) return
    o.material.customProgramCacheKey = () => 'bad-tv-core'
    o.material.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, { time: clock, seed, digital: effect })
      shader.fragmentShader =
        'uniform float digital;' +
        tracking +
        shader.fragmentShader.replace(
          '#include <map_fragment>',
          `
         vec2 p=vMapUv;
         // Displace short, irregular sections of the core. Leave the soft
         // outer halo continuous, even when a block is offset.
         float row=gl_FragCoord.y*.36;
         vec3 damage=blockDamage(vec2(p.x*3.,row),.48);
         float d=deflection(floor(p.y*52.)/52.,2.6,6.);
         if(digital<.5){
            float mask=1.-smoothstep(.08,.34,length(p-.5));
            d=clamp(.64*d+3.2*damage.x,-.12,.12)*mask;
            vec4 texel=texture2D(map,vec2(p.x+d,p.y));
            float fringe=texture2D(map,vec2(p.x-d*.75,p.y)).a;
            float echo=fringe*damage.y*mask;
            diffuseColor.rgb*=texel.rgb;
            diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.gbr,.42*damage.y*mask);
            diffuseColor.rgb+=vec3(.86,.06,.33)*echo;
            diffuseColor.a*=max(texel.a,echo*.54);
         }else{
            diffuseColor*=texture2D(map,vec2(clamp(p.x+d+damage.x*1.9,0.,1.),p.y));
            diffuseColor.rgb+=vec3(.03,.68,.28)*min(1.,abs(d)*25.);
         }
      `,
        )
    }
  })
}
export function watchPhases(redraw: (time: number) => void) {
  function tick(now: number) {
    if (!reduced.matches && !document.hidden) {
      clock.value = now * 0.001
      redraw(now)
    }
    requestAnimationFrame(tick)
  }
  requestAnimationFrame(tick)
}
