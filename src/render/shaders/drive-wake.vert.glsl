uniform float charge;
uniform float thrust;
uniform bool reflected;
varying vec2 ribbon;
varying float clipZ;
varying float eyeDepth;
varying float distanceBack;

void main() {
  float age = uv.y * uv.y;
  float edge = uv.x * 2.0 - 1.0;
  float width = (1.0 + 0.55 * charge + 1.15 * thrust) * (1.0 - 0.52 * age);
  vec3 path = position + vec3(edge * width, 0.0, 0.0);
  vec4 view = modelViewMatrix * vec4(path, 1.0);
  gl_Position = projectionMatrix * view;
  // At ignition long triangles cross the eye. Clamping their vertices
  // separately can put the foreground behind the glass. Defer the clamp
  // to the fragment shader and keep the mirror's oblique clipping plane.
  clipZ = gl_Position.z;
  if (!reflected) gl_Position.z = 0.0;
  eyeDepth = -view.z;
  distanceBack = -position.z;
  ribbon = vec2(edge, age);
}
