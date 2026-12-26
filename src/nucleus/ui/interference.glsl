// Receiver interference shared by the dialogue and Synth displays.
// Coordinates are in logical pixels so the tear widths survive a DPI change.
struct Interference {
  float shift, fringe, weight, scan, light;
};
Interference interference(vec2 p, float height, bool face, float time, float burst) {
  float tick = floor(time * 22.);
  float wobble = sin(.135 * p.y - 6. * time) + .28 * sin(.48 * p.y + 13. * time);
  float lane = floor(p.y / 2.5);
  float jump = 2. * rand(vec2(tick, lane)) - 1.;
  float tear = smoothstep(.78, .97, rand(vec2(lane, tick))) * (.15 + burst);
  float grit = rand(floor(p) + tick);
  float block = rand(vec2(floor(p.x / 22.), lane + tick));
  float shift = wobble * (.24 + 2.25 * burst);
  shift += jump * tear * 12.;
  float fringe = .16 + .8 * tear;
  float weight = min(.87, .18 + .45 * burst + tear * .63);
  float scan = 0.;
  // Horizontal interference runs across the receiver. Only the
  // portrait has a periodic scan pattern and moving bright sweep.
  float light = tear * (.1 + block * .25) * (.45 + grit);
  if (face) {
    float sweep = 1. - smoothstep(0., .115, abs(1. - height - (fract(time * .39) * 1.3 - .15)));
    shift = wobble * .94 + jump * (tear * 10. + sweep * 1.7);
    fringe = .5 + tear + sweep * .6;
    weight = 1.;
    scan = .44 * pow2(.5 - .5 * cos(p.y * PI2 / 3. + .28 * wobble));
    light += .075 * grit + .15 * sweep;
  }
  return Interference(shift, fringe, weight, scan, light);
}
