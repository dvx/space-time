// Each cylinder is the object's center on the desk (xz), radius and height.
uniform vec4 deskCylinders[DESK_CYLINDERS];
uniform float deskFeet[DESK_CYLINDERS];

vec3 deskPoint(vec3 surface) {
  return cameraPosition + (vec4(surface, 0.0) * viewMatrix).xyz;
}

float deskContact(vec3 surface) {
  vec2 point = deskPoint(surface).xz;
  float shade = 1.0;
  for (int i = 0; i < DESK_CYLINDERS; ++i) {
    if (deskFeet[i] <= 0.0) continue;
    float edge = distance(point, deskCylinders[i].xy) - deskFeet[i];
    shade *= mix(0.08, 1.0, smoothstep(-0.01, 0.014, edge));
  }
  return shade;
}

#if NUM_RECT_AREA_LIGHTS > 0
RectAreaLight visibleStrip(RectAreaLight light, vec3 surface) {
  // The holo pad's area light is horizontal.
  float halfHeight = dot(light.halfHeight, viewMatrix[1].xyz);
  if (halfHeight < 0.001) return light;

  vec3 point = deskPoint(surface);
  vec3 ray = (vec4(light.position - surface, 0.0) * viewMatrix).xyz;
  float distanceSquared = max(dot(ray.xz, ray.xz), 0.000001);
  float bottom = ray.y - halfHeight;
  float blocked = 0.0;
  for (int i = 0; i < DESK_CYLINDERS; ++i) {
    vec4 prop = deskCylinders[i];
    if (prop.z <= 0.0) continue;
    vec2 offset = prop.xy - point.xz;
    float t = saturate(dot(offset, ray.xz) / distanceSquared);

    // Project the rim onto the strip. The width of the emitter softens
    // the sides of the shadow as it travels across the desk.
    float distanceToAxis = length(offset - t * ray.xz);
    float blur = 0.006 + t * length(light.halfWidth);
    float coverage = 1.0 - smoothstep(prop.z - blur, prop.z + blur, distanceToAxis);
    float cutoff = (prop.w - point.y) / max(t, 0.001);
    blocked = max(blocked, coverage * saturate((cutoff - bottom) / (2.0 * halfHeight)));
  }

  // Keep the top fixed and let Three's area lighting evaluate the visible part.
  light.position += blocked * light.halfHeight;
  light.halfHeight *= 1.0 - blocked;
  return light;
}
#endif
