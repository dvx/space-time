uniform float charge;
uniform float thrust;
uniform bool reflected;
varying vec2 ribbon;
varying float eyeDepth;
varying float distanceBack;

void main() {
  float age = uv.y * uv.y;
  float edge = uv.x * 2.0 - 1.0;
  float width = (1.0 + 0.55 * charge + 1.15 * thrust) * (1.0 - 0.52 * age);
  vec3 path = position + vec3(edge * width, 0.0, 0.0);
  vec4 view = modelViewMatrix * vec4(path, 1.0);
  gl_Position = projectionMatrix * view;
  // Let the light pass the chase lens without moving the near plane for
  // the hull or overriding the oblique clipping plane of the mirror.
  if (!reflected) gl_Position.z = max(gl_Position.z, -0.9999 * gl_Position.w);
  eyeDepth = -view.z;
  distanceBack = -position.z;
  ribbon = vec2(edge, age);
}
