uniform float age;
uniform vec3 beamA;
uniform vec3 beamB;
varying vec2 offset;

// An uneven spray of hot fragments. Each sector ejects one sliver along
// a fixed ray, with its own speed, length and cooling time.
float sparks(vec2 p, float r) {
  float sector = atan(p.y, p.x) * (92.0 / 6.2831853);
  vec3 seed = fract(sin(floor(sector) * vec3(41.3, 17.9, 91.7)) * 4375.7);
  float across = abs(fract(sector) - (0.16 + seed.x * 0.68)) * r;
  float width = 0.008 + 9.0 * fwidth(r);
  float front = (0.06 + 0.31 * seed.y * seed.y) * (1.0 - exp(-3.8 * age));
  float trail = (front - r) / (0.009 + 0.055 * seed.z);
  float spark = (1.0 - smoothstep(0.0, width, across)) * exp2(-3.0 * trail * trail);
  return spark * exp2(-age * (4.0 + 7.0 * seed.x));
}

// Three pairs of diffraction spikes, with a white spine and spectral edges.
vec3 diffraction(vec2 p, float r) {
  float axis = min(abs(p.x), abs(0.5 * abs(p.x) - 0.8660254 * abs(p.y)));
  float spread = axis / (0.0024 + 0.021 * r);
  vec3 prism = 0.7 + 0.30 * cos(vec3(0.0, 2.1, 4.2) + 47.0 * r - 4.0 * age + spread);
  vec3 spine = vec3(1.0, 0.96, 0.88) * exp2(-3.4 * spread);
  return (spine + prism * exp2(-0.92 * spread)) * exp2(-11.5 * r - 8.0 * age);
}

void main() {
  vec2 p = offset;
  float r = length(p);
  vec3 hue = mix(beamB, beamA, smoothstep(-0.14, 0.14, p.x));
  vec3 hot = mix(hue, vec3(1.0, 0.94, 0.85), 0.68);

  // The camera streak dies first. The surrounding glare cools more slowly.
  float peak = exp2(-12.0 * age);
  float glow = exp2(-4.6 * age);
  vec2 d = abs(p);
  float streak = exp2(-5.8 * d.x - 510.0 * d.y) + 0.25 * exp2(-9.0 * d.x - 83.0 * d.y);
  vec3 light = hot * 3.1 * streak * peak + 6.0 * diffraction(p, r);
  light += mix(hue, hot, 0.24) * 0.85 * exp2(-11.0 * r) * glow;

  if (r < 0.42) {
    vec2 ray = p / max(r, 0.0001);
    float fringe = snoise(ray * 18.0 + r * 5.0);
    float rays = snoise(ray * 75.0 + r * 2.0);
    float corona = exp2(-r * (35.0 + 14.0 * fringe + 7.0 * rays));
    float front = (r - 0.018 - 0.22 * (1.0 - exp(-3.5 * age))) / (0.005 + age * 0.038);
    float wave = exp2(-front * front) * (1.0 + 0.42 * fringe);
    light += hot * (2.7 * corona + 0.6 * wave) * glow;
    light += hot * 4.2 * sparks(p, r);
    // Hold the white-hot core for 100 ms, then let red linger as it cools.
    float cooling = max(age - 0.1, 0.0);
    vec3 core = exp2(-vec3(12.0, 15.0, 16.0) * cooling);
    light += 8.0 * exp2(-1050.0 * r * r) * core;
    light += vec3(3.0 * exp2(-105.0 * r) * glow);
  }

  float fade = (1.0 - smoothstep(0.42, 0.48, d.y)) * (1.0 - smoothstep(0.60, 0.80, d.x));
  gl_FragColor = vec4(light, fade);
}
