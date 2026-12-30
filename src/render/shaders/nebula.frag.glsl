varying vec2 vUv;
uniform vec3 sky;

// Fine-to-coarse domain warp adapted from Nebularity. Bend each larger
// fold with the smaller ripples so that the detail follows the gas.
vec2 turbulence(vec2 p) {
  vec2 drift = vec2(0.0);
  float scale = 64.0;
  for (int i = 0; i < 6; i++) {
    vec2 q = p * scale + drift;
    drift = 0.235 * vec2(snoise(q), snoise(q.yx + 8.5));
    scale *= 0.5;
  }
  return drift;
}

// The edge of each sheet catches more light than its diffuse interior.
float sheet(float distance) {
  float d = abs(distance);
  return 0.35 * exp(-28.0 * d) + 0.65 * exp(-430.0 * d);
}

void main() {
  vec2 p = (vUv - 0.5) * vec2(4.0, 1.0);
  vec2 flow = turbulence(p * 1.35 + vec2(2.7, 6.2));
  vec2 curl = turbulence(p * vec2(2.35, 3.4) + vec2(8.5, 1.3));
  vec2 gas = p + flow * vec2(0.22, 0.105) + curl * 0.034;
  float cloud = snoise(gas * 1.6 + 0.72);
  float y = gas.y + 0.063 * cloud;
  float dust = snoise(gas * 4.5 + vec2(10.0, 4.1));
  float halo = exp(-18.0 * y * y);
  float core = exp(-40.0 * y * y);
  vec2 wisps = p + 0.055 * flow + 0.018 * curl;
  float lace = snoise(wisps * vec2(15.0, 38.0)) + 0.56 * snoise(wisps * 91.0) + 0.24 * snoise(p * 285.0);
  float density = max(0.0, 0.57 + 0.36 * cloud + 1.7 * flow.y + 0.78 * curl.x + 0.19 * lace);
  float transmission = 1.0 - 0.84 * smoothstep(0.05, 0.78, dust + 1.1 * flow.x + 0.65 * curl.y + 0.21 * lace);
  vec3 haze = mix(vec3(0.22, 0.14, 0.211), vec3(0.12, 0.2, 0.28), smoothstep(-0.15, 0.15, y + 0.23 * dust));
  vec3 light = haze * (0.25 * halo + 0.45 * core) * density;

  float ripple = snoise(wisps * vec2(2.7, 7.3));
  float wave = y - 0.026 * ripple + 0.0015 * lace;
  light += vec3(0.12, 0.17, 0.26) * sheet(wave - 0.087 + 0.1 * flow.x) * (0.65 + 0.58 * cloud);
  light += vec3(0.2, 0.15, 0.17) * sheet(wave + 0.071 - 0.066 * dust) * (0.66 + 0.58 * cloud);
  light += vec3(0.18, 0.19, 0.22) * sheet(y + 0.076 * dust + 0.13 * curl.y) * density;
  light += vec3(0.095, 0.09, 0.082) * sheet(ripple * 0.115 + 0.13 * curl.x + 0.022 * lace) * core;
  float stars = smoothstep(0.92, 1.0, snoise(412.0 * p)) * halo;
  light *= 0.8 * transmission;
  light += vec3(0.53, 0.55, 0.6) * stars;
  float edge = 1.0 - smoothstep(0.32, 0.5, max(abs(p.x) * 0.25, abs(p.y)));
  gl_FragColor = sRGBTransferEOTF(vec4(sky + edge * light, 1.0));
}
