// Scale the disk, refraction and electrical arcs together at the beam tip.
const float lensScale = .5;
uniform vec2 center;
uniform float aperture, strength, travel;

// Interpolate between kinks so the edge holds its shape as it flickers.
float fracture(float y, float seed) {
  float i = floor(y);
  return mix(noise(vec2(i, seed)), noise(vec2(i + 1., seed)), fract(y)) - .5;
}

vec3 tearLens(vec2 p, vec2 uv, vec2 pixel) {
  float born = smoothstep(.012, .13, travel);
  float breach = smoothstep(0., .065, amount) * (1. - smoothstep(.065, .39, amount));
  float opening = max(aperture, breach);
  float radius = (7. + 9. * smoothstep(0., 1., travel) + 6. * opening + 9. * breach) * born;
  float r = length(p);
  vec2 dir = p / max(.001, r);
  float edge = r - radius;

  // Bend the actual detector cells around the sphere, keeping the inner
  // rim fixed. Perturb just the corona so it can never shake the lens.
  float field = exp2(-.0038 * edge * edge);
  float pull = strength * field * radius * .68;
  vec3 color = detectorColor(uv - pixel * dir * pull);

  float tick = floor(time * 16.);
  float grain = fracture(dir.x * 13., tick) + fracture(dir.y * 15., tick + 7.);
  float broken = fracture(dir.x * 8., 19.) + fracture(dir.y * 9., 11.);
  float d = abs(edge - .72 * broken - .36 * grain);
  float hot = .63 + .37 * sin(5. * dir.y + 3. * dir.x + time * 3.2);
  float fringe = smoothstep(-.67, .55, dot(dir, vec2(.76, .65)));
  vec3 rim = mix(vec3(1., .052, .12), vec3(.046, .55, 1.), fringe);
  vec3 light = rim * .54 * exp2(-1.9 * (d - 1.25) * (d - 1.25));
  light += vec3(1.85, 1.94, 2.) * exp2(-2.9 * d * d);
  light += (.11 * rim + vec3(.018, .052, .18)) * exp2(-.074 * d * d);
  light += vec3(.03, .098, .25) * (1. + .6 * opening) * exp2(-.009 * d * d);
  light *= .62 + .55 * hot + .16 * grain;

  // Branches of charge flare along the rim and briefly bridge the gap.
  float branch = edge - 2.5 - 3.8 * broken - 1.7 * grain;
  light += vec3(.18, .58, 1.) * exp2(-2. * branch * branch) * pow(hot, 4.);
  float beat = floor(time * 3.);
  float jump = noise(vec2(beat, 91.));
  float spark = smoothstep(.60 - .23 * opening, .95, jump) * exp2(-12. * fract(time * 3.));
  float arc = p.y - radius * (1.7 * noise(vec2(beat, 4.)) - .85) - 5. * fracture(p.x * .41, beat);
  vec3 bridge = vec3(.9, 1.7, 2.) * spark * exp2(-arc * arc) * (1. - smoothstep(.1, 2., edge));
  light += vec3(.44, .81, 1.) * breach * exp2(-.002 * dot(p, p));

  // The disk occludes the detector image and the geometry drawn after it.
  // Only the electric bridge can cross the black center.
  if (edge <= 0.) gl_FragDepth = 0.;
  float outside = smoothstep(-1.3, -.3, edge);
  return color * mix(1., outside, strength) + (light * outside + bridge) * strength * born;
}

void main() {
  gl_FragDepth = 1.;
  vec2 pixel = vec2(1. / aspect, 1.) * (lensScale / 1080.);
  vec2 p = (screen - center) / pixel;
  vec3 color;
  if (strength > 0. && travel > .012 && dot(p,p) < 96. * 96.) {
    color = tearLens(p, screen, pixel);
  } else {
    color = detectorColor(screen);
  }
  gl_FragColor = vec4(color, 1.);
  #include <colorspace_fragment>
}
