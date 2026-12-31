uniform float age;
uniform float opacity;
varying vec2 offset;

void main() {
  // Match the Lab's four corner arms. Leave the beam itself unobstructed.
  float halfSize = 32. + 8. * smoothstep(0., .1, age);
  float arm = 6. + halfSize * .13;
  vec2 p = abs(offset);
  float edge = max(p.x, p.y) - halfSize;
  float tip = halfSize - arm - min(p.x, p.y);
  float d = max(abs(edge) - .95, tip);
  float aa = max(.25, .55 * fwidth(d));
  float corners = 1. - smoothstep(-aa, aa, d);
  float wash = .05 * smoothstep(0., .1, age) * (1. - smoothstep(-1., 1., edge));
  vec3 glow = vec3(.37, .83, 1.) * .16 * exp(-.5 * max(d, 0.));
  float strength = .84 * (1. - smoothstep(.2, .82, age));
  // The frame stays centered on the projected strike after the beams merge.
  float radius = length(offset);
  float aaRing = max(.25, .55 * fwidth(radius));
  float ring = 1. - smoothstep(.75 - aaRing, .75 + aaRing, abs(radius - 8.));
  vec3 brackets = (vec3(.82, .94, 1.) * (corners + wash) + glow) * strength;
  vec3 marker = vec3(ring) + vec3(.37, .83, 1.) * .12 * exp(-.5 * abs(radius - 8.));
  gl_FragColor = vec4(brackets + marker * smoothstep(.24, .55, age), opacity);
}
