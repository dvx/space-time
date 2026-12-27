uniform sampler2D tDiffuse;
uniform sampler2D depthMap;
uniform mat4 inverseProjection;
uniform mat4 previousClip;
uniform vec3 shipCenter;
uniform float shipScale;
uniform float exposure;
uniform float weights[TAPS];
varying vec2 vUv;

void main() {
  float depth = texture2D(depthMap, vUv).x;
  vec4 point = inverseProjection * vec4(vec3(vUv, depth) * 2.0 - 1.0, 1.0);
  vec4 last = previousClip * point;
  vec2 travel = vUv - 0.5 - 0.5 * last.xy / max(0.00001, last.w);

  // The camera follows the ship. Its hull has almost no relative velocity.
  float tracking = smoothstep(22.0, 41.0, distance(point.xyz / point.w, shipCenter) / shipScale);
  vec2 pixels = vec2(textureSize(tDiffuse, 0));
  // Only nearby surfaces streak. Keep the horizon and distant lights stable.
  float foreground = 1.0 - smoothstep(0.65, 2.75, -point.z / point.w);
  float limit = 18.0 * pixels.y / 1080.0;
  travel *= foreground * tracking * min(exposure, limit / max(0.001, length(travel * pixels)));

  vec3 color = vec3(0.0);
  for (int i = 0; i < TAPS; ++i) {
    float t = float(i) / float(TAPS - 1) - 0.5;
    color += weights[i] * texture2D(tDiffuse, vUv + t * travel).rgb;
  }
  gl_FragColor = vec4(color, 1.0);
  #include <colorspace_fragment>
}
