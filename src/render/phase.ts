import * as T from 'three'
import simplexNoise from './shaders/simplex-noise.glsl?raw'
export { simplexNoise }

// Adapted from Felix Turner's Bad TV and RGB Shift passes and Keijiro
// Takahashi’s KinoGlitch. See licenses/phase.txt for revisions and MIT credits.
const clock = { value: 0 }

// Thresholded horizontal cuts and channel damage from KinoGlitch. Group
// adjacent scanlines, with both long tears and smaller broken fragments.
const tracking = `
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
    },
    depthTest: false,
    depthWrite: false,
    transparent: true,
    blending: T.AdditiveBlending,
    toneMapped: false,
    vertexShader: `varying vec2 vUv;
      void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader:
      tracking +
      `
    uniform vec2 resolution;
    uniform sampler2D tDiffuse;
    uniform float intensity;
    varying vec2 vUv;
    float energy(vec3 c){return max(c.r,max(c.g,c.b));}
    void main(){
      vec2 pixel=1./resolution;
      float density=${small ? '34.' : '166.'};
      vec2 grid=vUv*resolution*pixel.y*density;
      float row=floor(grid.y*2.)/(2.*density);
      float drift=snoise(vec2(time*1.87,seed+7.));
      float surge=smoothstep(.16,.61,drift);
      float tear=smoothstep(.32,.78,snoise(vec2(row*15.-time*4.,seed)));
      float trackingError=deflection(vUv.y,1.86,2.7)*(.25+surge*.52+tear*.83);
      vec3 damage=blockDamage(vec2(grid.x*.21,grid.y*${small ? '.78' : '.57'}),surge);
      trackingError+=damage.x*${small ? '2.1' : '.77'};
      float aspect=resolution.y/resolution.x;
      vec2 p=vUv+vec2(trackingError*aspect,0.);
      vec2 offset=vec2((.0021+.0026*surge+abs(trackingError)*.18)*aspect,0.);
      vec3 cga=texture2D(tDiffuse,p).rgb;
      vec3 cr=texture2D(tDiffuse,p+offset).rgb;
      vec3 cb=texture2D(tDiffuse,p-offset).rgb;
      vec3 color=vec3(cr.r,cga.g,cb.b);
      vec3 echo=texture2D(tDiffuse,p-vec2(.007*aspect,0.)).rgb;
      color=color*.95+echo*.06;
      vec3 broken=mix(color.grb,vec3(.14,.92,1.)*energy(color),.58);
      color=mix(color,broken,.52*damage.y);
      color=mix(color,color.brg,.36*damage.z);
      float echoMask=damage.y*energy(texture2D(tDiffuse,vUv).rgb);
      color+=vec3(.87,.06,.36)*echoMask*.31;
      gl_FragColor=vec4(color,intensity);
      #include <colorspace_fragment>
    }`,
  })
}

// Bend the emission textures of distant charges and beams per scanline.
export function phase(node: T.Object3D) {
  const seed = { value: Math.random() * 25 }
  node.traverse((o) => {
    if (!(o instanceof T.Sprite) || !o.material.map) return
    o.material.customProgramCacheKey = () => 'bad-tv-core'
    o.material.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, { time: clock, seed })
      shader.fragmentShader =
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
         float mask=1.-smoothstep(.08,.34,length(p-.5));
         d=clamp(.64*d+3.2*damage.x,-.12,.12)*mask;
         vec4 texel=texture2D(map,vec2(p.x+d,p.y));
         float fringe=texture2D(map,vec2(p.x-d*.75,p.y)).a;
         float echo=fringe*damage.y*mask;
         diffuseColor.rgb*=texel.rgb;
         diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.gbr,.42*damage.y*mask);
         diffuseColor.rgb+=vec3(.86,.06,.33)*echo;
         diffuseColor.a*=max(texel.a,echo*.54);
      `,
        )
    }
  })
}
export function watchPhases(redraw: (time: number) => void) {
  function tick(now: number) {
    if (!document.hidden) {
      clock.value = now * 0.001
      redraw(now)
    }
    requestAnimationFrame(tick)
  }
  requestAnimationFrame(tick)
}
