uniform vec3 hit;
uniform float age;
uniform float energy;
varying vec3 surface;
varying vec3 eye;
varying vec3 facing;

void main() {
  // Measure travel before stretching the field, just like the debris paths.
  vec3 point = normalize(surface);
  float angle = acos(clamp(dot(point, hit), -1.0, 1.0));
  float front = 3.0 * age - angle;
  float spread = 0.07 + 0.08 * age;
  float ripple = exp2(-pow(abs(front) / spread, 2.0));
  float core = exp2(-23.0 * angle * angle - 9.0 * age);
  float trail = smoothstep(-spread, 0.0, front) * exp2(-3.6 * max(0.0, front));
  float fade = 1.0 - smoothstep(0.06, 1.0, age);
  float aft = 1.0 - 0.7 * smoothstep(0.0, 1.5, hit.z - point.z);
  float contact = energy * (2.5 * core + fade * aft * (1.12 * ripple + 0.72 * trail));

  float edge = 1.0 - abs(dot(normalize(eye), normalize(facing)));
  float rim = pow(edge, 2.5) * energy * 0.7 * fade;
  vec3 ice = mix(vec3(0.06, 0.55, 1.0), vec3(0.85, 1.0, 1.0), min(1.0, 3.0 * core));
  gl_FragColor = vec4(ice, 0.11 * min(0.94, contact + rim));
  #include <colorspace_fragment>
}
