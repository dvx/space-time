uniform float charge;
uniform float thrust;
uniform bool reflected;
uniform float nearPlane;
varying vec2 ribbon;
varying float clipZ;
varying float eyeDepth;
varying float distanceBack;

void main() {
  // Restore the projected depth for occlusion, saturating at the near plane.
  gl_FragDepth = reflected ? gl_FragCoord.z : max(0.0, 0.5 + 0.5 * clipZ * gl_FragCoord.w);
  float x = abs(ribbon.x);
  float age = ribbon.y;
  // Tighten the luminous bands at ignition. Keep a pixel of coverage
  // across each edge as the ship recedes into the distance.
  float pixel = 0.5 * fwidth(ribbon.x);
  float inner = max(pixel, mix(0.053, 0.012, thrust));
  float outer = max(pixel, mix(0.105, 0.022, thrust));
  float core = 1.0 - smoothstep(0.068 - inner, 0.068 + inner, x);
  float bloom = 1.0 - smoothstep(0.175 - outer, 0.175 + outer, x);
  float haze = exp2(-12.0 * x * x) * (0.55 - 0.3 * thrust);
  vec3 color = vec3(1.7, 2.6, 3.0) * core
    + vec3(0.008, 0.3, 1.0) * bloom
    + vec3(0.012, 0.026, 0.57) * haze;
  float tail = 1.0 - smoothstep(0.18, 1.0, age);
  // Keep the hot reflection under the nozzles and let it dissipate on
  // the glass before it can reappear on a separate bank of panels.
  float brightness = reflected ? 0.24 * (1.0 - smoothstep(0.0, 64.0, distanceBack)) : 1.0;
  float gain = brightness * charge * tail * (0.74 + 0.54 * thrust);
  // The direct streaks run past the frame. Keep the glass pass short.
  float falloff = reflected ? smoothstep(1.25 * nearPlane, 2.5 * nearPlane, eyeDepth)
                            : smoothstep(0.18 * nearPlane, 0.65 * nearPlane, eyeDepth);
  gl_FragColor = vec4(color, gain * falloff);
  #include <colorspace_fragment>
}
