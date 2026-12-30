// Bobby Roe's threejs-earth shell with the sun and view weighting from the
// Three.js r174 Earth example. Both MIT, see public/sources.txt.
import * as THREE from 'three'

export function getFresnelMat(radius: number) {
  return new THREE.ShaderMaterial({
    uniforms: {
      sunDirection: { value: new THREE.Vector3() },
      dayColor: { value: new THREE.Color(0xb6d5ff) },
      twilightColor: { value: new THREE.Color(0x938ba8) },
      // View cosine on the shell where the ray grazes the unit globe.
      horizon: { value: Math.sqrt(1 - 1 / (radius * radius)) },
      schematic: { value: 0 },
    },
    transparent: true,
    depthWrite: false,
    vertexShader: `
      varying vec3 vNormalWorld;
      varying vec3 vToEye;

      void main() {
        vec4 world = modelMatrix * vec4(position, 1.0);
        vNormalWorld = mat3(modelMatrix) * normal;
        vToEye = cameraPosition - world.xyz;
        gl_Position = projectionMatrix * viewMatrix * world;
      }
    `,
    fragmentShader: `
      uniform vec3 sunDirection, dayColor, twilightColor;
      uniform float horizon, schematic;
      varying vec3 vNormalWorld;
      varying vec3 vToEye;

      void main() {
        vec3 n = normalize(vNormalWorld);
        float sun = dot(n, sunDirection);
        float facing = clamp(dot(n, normalize(vToEye)), 0.0, 1.0);
        float daylight = smoothstep(-0.28, 0.65, sun);
        vec3 tint = mix(twilightColor, dayColor, smoothstep(-0.2, 0.75, sun));

        // Haze grows across the dayside, then thins above the horizon.
        float grazing = 1.0 - facing;
        float haze = (0.07 + 0.48 * grazing * grazing) * daylight;
        float falloff = pow(min(facing / horizon, 1.0), 4.0);
        gl_FragColor = vec4(tint, haze * falloff * (1.0 - schematic));
        #include <colorspace_fragment>
      }
    `,
  })
}
