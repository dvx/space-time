uniform sampler2D tDiffuse;
uniform sampler2D depthMap;
uniform mat4 inverseProjection;
uniform mat4 previousClip;
uniform vec3 shipCenter;
uniform float shipScale;
uniform float exposure;
uniform float weights[TAPS];
uniform vec3 contacts[MAX_CONTACTS];
uniform int contactCount;
varying vec2 vUv;

// Keep the bright contact cores sharp through the foreground motion blur.
vec3 contactBloom(vec2 pixels, vec3 surface) {
  vec3 light = vec3(0.0);
  vec2 pixel = vec2(pixels.y / pixels.x, 1.0) / 1080.0;
  for (int i = 0; i < contactCount; ++i) {
    vec3 contact = contacts[i];
    vec2 delta = (vUv - contact.xy) / pixel;
    float radius2 = dot(delta, delta);
    if (radius2 > 14.0 * 14.0) continue;
    float peak = 0.0;
    // A hidden contact should not light up the orange paint in front of it.
    for (int x = -1; x <= 1; ++x) {
      for (int y = -1; y <= 1; ++y) {
        vec3 sampleColor = texture2D(tDiffuse, contact.xy + vec2(x, y) * pixel).rgb;
        peak = max(peak, min(sampleColor.r, sampleColor.g));
      }
    }
    float energy = smoothstep(0.16, 0.8, peak) * min(contact.z, 1.6);
    float core = exp2(-radius2 / 1.8);
    float halo = exp2(-radius2 / 27.0);
    vec3 bounce = vec3(0.075, 0.034, 0.01) * (0.35 + surface.r);
    light += energy * (core * vec3(2.4, 2.3, 2.1) + halo * bounce);
  }
  return light;
}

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
  gl_FragColor = vec4(color + contactBloom(pixels, color), 1.0);
  #include <colorspace_fragment>
}
