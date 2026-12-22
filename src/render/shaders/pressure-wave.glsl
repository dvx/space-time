varying vec2 disc;

void main() {
  float r = length(disc);
  vec2 direction = disc / max(r, .001);
  float ray = snoise(direction * 52. + r * 2.);
  float shimmer = snoise(direction * 170. + r * 4.);
  float edge = smoothstep(.965, 1., r);

  vec3 heat = vec3(.91, 1., 1.) + vec3(.13, .06, .01) * (ray + .5 * shimmer);
  gl_FragColor = vec4(mix(heat, vec3(.44, .89, 1.), edge), 1.);
}
