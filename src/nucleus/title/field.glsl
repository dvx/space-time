uniform float time;
uniform float scan;
uniform float wave;
varying vec3 vNormalView;
varying vec3 vEye;

void main() {
  vec3 normal = normalize(vNormalView);
  float incidence = clamp(dot(normal, normalize(vEye)), 0., 1.);
  float r = sqrt(1. - incidence * incidence);

  // Thin luminous cross-sections pass through the transparent outer shell.
  float section = normal.y + 0.13 * normal.x;
  float band = 0.5 + 0.5 * cos(155. * section - time * 3.1);
  float sweep = exp(-12. * abs(section - 0.87 * sin(1.6 * time)));
  float flicker = 0.89 + 0.06 * sin(37. * time) + 0.05 * sin(71. * time);
  float rim = pow(1. - incidence, 2.6);
  float film = (0.025 + 0.16 * pow(band, 5.) + 0.42 * sweep + 0.81 * rim) * flicker;

  // The acoustic fronts leave the core on each beat and dissolve at the rim.
  float phase = r * 3.25 - time * (5.4 / 6.2831853);
  float distanceToWave = abs(fract(phase + 0.5) - 0.5);
  float ring = exp(-distanceToWave * 42.) + 0.23 * exp(-distanceToWave * 7.);
  float burst = ring * smoothstep(0.05, 0.26, r) * (1. - smoothstep(0.48, 1., r));
  vec3 light = vec3(0.16, 0.83, 1.) * scan * film + vec3(1., 0.28, 0.09) * wave * burst;
  gl_FragColor = vec4(light, 1.);
}
