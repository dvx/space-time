uniform float age;
uniform vec4 ink;
uniform float visibility;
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
  float glow = .16 * exp(-.5 * max(d, 0.));
  float strength = .84 * (1. - smoothstep(.2, .82, age));
  gl_FragColor = vec4(ink.rgb, ink.a * visibility * (corners + glow) * strength);
}
