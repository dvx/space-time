uniform sampler2D scaleMap;
uniform sampler2D scanMap;
uniform vec4 ink;
uniform float turn;
uniform float bearing;
uniform float zoom;
uniform float readout;
uniform float time;
varying vec2 pane;

void main() {
  // Work in the printed scale's units. Keep the nameplate upright while
  // the segmented rim and the numbered scale turn in opposite directions.
  vec2 p = (pane - .5) * 768. / zoom;
  float r = length(p);
  float angle = r > 280. ? turn : r > 225. ? -bearing : 0.;
  float c = cos(angle), s = sin(angle);
  vec2 uv = .5 + mat2(c, s, -s, c) * p / 768.;
  float markings = texture2D(scaleMap, uv).a;
  float glow = textureLod(scaleMap, uv, 3.5).a;
  float sweep = pow(max(0., cos(atan(p.y, p.x) + time * .24)), 16.);
  float lit = ink.a + .18 * sweep;
  float aura = exp(-105. * pow(abs(r / 768. - .335), 2.)) * .036;
  float wash = aura * (1. - smoothstep(315., 376., r));

  vec2 labelUV = .5 + (p - vec2(0., -190.)) / vec2(180., 40.);
  float label = texture2D(scanMap, labelUV).a * readout;
  gl_FragColor = vec4(ink.rgb, lit * (markings + .5 * glow + 1.4 * label) + wash);
}
