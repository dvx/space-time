uniform sampler2D detector;
uniform float aspect, radius, highlight, collapse, zoom, opacity, time, rayAngle;
uniform vec2 center;
uniform vec3 destination;
varying vec2 st;

vec2 turn(vec2 p, float angle) {
  float c = cos(angle), s = sin(angle);
  return mat2(c, s, -s, c) * p;
}

vec3 lens(vec2 p) {
  float d = length(p);
  float aperture = radius * exp2(zoom * 4.);
  float idle = 1. - smoothstep(.03, .38, zoom);
  float waveStrength = idle * (1. - smoothstep(0., .08, collapse)) * smoothstep(.007, .013, radius);
  float reach = max(aperture * 3.2, waveStrength > .001 ? .185 : 0.);
  if (collapse == 0. && d > reach) return texture2D(detector, st).rgb;

  float pull = smoothstep(.02, .96, collapse);
  float close = smoothstep(.69, 1., collapse);
  float horizon = aperture * (1. + 1.2 * sin(3.14159 * pull)) * (1. - close);
  float r = d / max(.0001, horizon);
  vec2 dir = p / max(d, .00001);
  vec2 tang = vec2(-dir.y, dir.x);
  float field = 1. - smoothstep(1.06, 3.2, r);

  // Radiating gravitational ripples tinted with the destination universe's color.
  float wavePull = 0.;
  float waveShear = 0.;
  float waveDisp = 0.;
  vec3 waveLight = vec3(0.);
  if (waveStrength > .001) {
    float edge = max(0., d - horizon);
    float angle = atan(dir.y, dir.x);
    float quad = .72 + .28 * cos(2. * angle - time * 1.25);
    for (int i = 0; i < 2; i++) {
      float phase = fract(time * .32 + float(i) * .5);
      float crest = mix(.003, .155, pow(phase, .82));
      float delta = edge - crest;
      float width = mix(.0045, .012, phase);
      float band = exp2(-delta * delta / (width * width));
      float dipole = -(delta / width) * band;
      float env = smoothstep(0., .12, phase) * pow(1. - phase, 1.85);
      float shimmer = (.55 + .45 * sin(angle * 3. + time * 1.8 + float(i) * 2.1)) * quad;
      wavePull += dipole * env * .014 * quad;
      waveShear += band * env * .005 * sin(2. * angle - time * 1.25);
      waveDisp += band * env * .0026;
      vec3 tint = mix(mix(vec3(1.), destination, .68), destination, phase);
      waveLight += tint * band * env * (.2 + .08 * highlight) * shimmer;
    }
    wavePull *= waveStrength;
    waveShear *= waveStrength;
    waveDisp *= waveStrength;
    waveLight *= waveStrength;
  }

  // Inverse ray map. Bend distant beams around the rim, then pull in the
  // near tracks first and wind the outer bands behind them.
  float spin = pull * .55 / (d + .095);
  float source = d + field * .035 / (.50 + r * r) - wavePull;
  source = (source + pull * .086) / (1. - .92 * pull);
  vec2 ray = turn(dir, -.11 * field - spin);
  vec2 uv = center + (ray * source - tang * waveShear) / vec2(aspect, 1.);
  vec3 light;
  if (waveDisp > .00004) {
    vec2 split = dir * waveDisp / vec2(aspect, 1.);
    light = vec3(
      texture2D(detector, uv - split).r,
      texture2D(detector, uv).g,
      texture2D(detector, uv + split).b
    );
  } else {
    light = texture2D(detector, uv).rgb;
  }
  if (collapse > 0.) {
    vec2 trail = (uv - center) * .008 * pull;
    for (int i = 1; i <= 4; i++) light += texture2D(detector, uv + trail * float(i)).rgb;
    light *= .2 + .13 * pull;
    light *= 1. - smoothstep(.67, .77, source);
  }
  // Keep the four rays distinct from the bent tracks. The white point gives
  // way to the actual sample as the inspection camera approaches.
  // Idle spin: the star slowly rotates on its own, inviting a click through.
  float idleSpin = idle * time * .22;
  vec2 rays = turn(p, rayAngle + idleSpin);
  vec2 q = abs(rays) / max(horizon, .0001);
  // The white core and soft glow stay steady; only the four rays flicker.
  float star = 2.6 * exp2(-r * r * 19.) + .32 * exp2(-r * r * 3.6);
  // Chaotic ray flicker: layered incommensurate sines with a sharpened
  // envelope, so the spikes sputter organically instead of pulsing on a beat.
  float rayFlicker = 1.
    + .34 * sin(time * 13.7 + 2.1)
    + .22 * sin(time * 23.3 + 4.7)
    + .16 * sin(time * 37.9 + 1.3)
    + .10 * sin(time * 61.1 + 5.9);
  rayFlicker = mix(1., rayFlicker, idle);
  star += (1.6 * exp2(-q.x * 2.65 - q.y * 20.)
        + 1.4 * exp2(-q.y * 3.35 - q.x * 20.)) * rayFlicker;
  float flicker = .986 + .014 * sin(time * 7.3)
    + .006 * sin(time * 11.1 + r * 9.);
  star *= mix(1., flicker, idle);
  // Tint the star with the destination color so the center and rays carry
  // the track's hue instead of reading as plain white.
  vec3 starColor = mix(vec3(1.), destination, .82);
  light += destination * (.012 + .018 * highlight) * flicker
    * exp2(-r * r * 34.) * idle;
  light *= mix(1., smoothstep(.37, 1.15, r), smoothstep(.007, .013, radius));
  light += waveLight * smoothstep(.55, 1.15, r);
  light += starColor * (star * field * (1. + .45 * highlight) * (1. - smoothstep(.03, .38, zoom)));
  float spark = smoothstep(.82, .96, collapse);
  light += destination * spark * exp2(-75. * d);
  light += vec3(.72, .89, 1.) * spark * exp2(-16. * abs(p.x) - 520. * abs(p.y));
  return light;
}

void main() {
  vec3 light = lens((st - center) * vec2(aspect, 1.));
  if (opacity < 1.) light = mix(texture2D(detector, st).rgb, light, opacity);
  gl_FragColor = vec4(light, opacity);
  #include <colorspace_fragment>
}
