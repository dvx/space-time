// Polar texture warp adapted from knowdawg's Polar Coordinate Black Hole (CC0).
// https://godotshaders.com/shader/polar-coordinate-black-hole/
uniform sampler2D feed;
uniform vec2 emblem;

vec3 orbisHorizon(vec2 screen, vec2 uv, vec2 edge, out float shadow) {
  vec2 p = (screen - .5) * extent - emblem;
  float r = length(p);
  float horizon = r - 14.5;
  shadow = 1. - smoothstep(-.8, .4, horizon);
  if (horizon < -1.) return vec3(0.);

  // Every damaged scanline pulls toward the O, then snaps back on the next tick.
  float tick = floor(time * 14.);
  float row = floor(p.y / 2.);
  float slice = rand(vec2(row, tick));
  float tear = smoothstep(.65, 1., slice);
  float block = rand(vec2(floor(p.x / 14.), row + tick));
  float pull = 1. - smoothstep(16., 72., r);
  vec2 dir = p / r;
  vec2 shift = dir * (pull * (5. + 8. * burst) + tear * (8. + 19. * block + 27. * burst));
  shift.y += pull * dir.x * 3.;
  vec2 split = edge + vec2(1. + tear * 8., 0.) / extent;
  vec3 type = readFrame(uv + shift / extent, split);
  vec3 signal = vec3(type.g * 1.55, type.r * .53, type.b * .15);
  signal *= 1. - .9 * step(.78, block) * step(.45, slice);

  // Wind the actual scrolling instructions around the shadow. Quantize only
  // the incoming data so the black disc stays perfectly round.
  vec2 q = floor(p) + .5;
  float angle = atan(q.y, q.x) / PI2;
  float depth = length(q);
  // Account for the feed's own upward scroll before adding a slow inward drift.
  float turn = fract(angle + depth * .014 - time * .06);
  vec2 polar = vec2(240. + 204. * turn, depth * 2.3 + time * 26.);
  vec3 data = texture2D(feed, fract(polar / extent)).rgb;
  float halo = 1. - smoothstep(17., 32., r);
  float hot = .6 + .4 * sin(angle * PI2 * 3. + time);
  vec3 red = vec3(1., .066, .04);
  signal += red * halo * (.1 + data.r * 3. + data.g * 2.);
  signal += red * (.42 + hot) * exp(-abs(horizon) * .34);
  signal += vec3(1.6, .76, .47) * (.6 + hot) * exp(-horizon * horizon * .86);

  // Broken horizontal packets accelerate as they approach the rim.
  float lane = floor((p.y - .08 * p.x) / 1.5);
  float travel = abs(p.x) * (.14 + .0009 * abs(p.x)) + time * 4.3;
  float packet = rand(vec2(floor(travel), lane));
  float disk = exp(-abs(lane) * .46) * (1. - smoothstep(25., 122., abs(p.x)));
  signal += vec3(1.6, .26, .13) * disk * (.13 + 2.3 * pow(packet, 4.));
  return signal * (1. - shadow);
}
