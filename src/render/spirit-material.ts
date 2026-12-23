import { simplexNoise } from './phase'

// The Spirit by Edan Kwan. MIT, see licenses/spirit.txt.
// Three's GPUComputationRenderer injects texturePosition and resolution.
export const simulationShader = /* glsl */ `
uniform sampler2D textureDefaultPosition;
uniform float time;
uniform float speed;
uniform float dieSpeed;
uniform float radius;
uniform float curlSize;
uniform float attraction;
uniform vec3 followPosition;

vec4 mod289(vec4 x) {
    return x - floor(x * (1.0 / 289.0)) * 289.0;
}

float mod289(float x) {
    return x - floor(x * (1.0 / 289.0)) * 289.0;
}

vec4 permute(vec4 x) {
    return mod289(((x*34.0)+1.0)*x);
}

float permute(float x) {
    return mod289(((x*34.0)+1.0)*x);
}

vec4 taylorInvSqrt(vec4 r) {
    return 1.79284291400159 - 0.85373472095314 * r;
}

float taylorInvSqrt(float r) {
    return 1.79284291400159 - 0.85373472095314 * r;
}

vec4 grad4(float j, vec4 ip) {
    const vec4 ones = vec4(1.0, 1.0, 1.0, -1.0);
    vec4 p,s;

    p.xyz = floor( fract (vec3(j) * ip.xyz) * 7.0) * ip.z - 1.0;
    p.w = 1.5 - dot(abs(p.xyz), ones.xyz);
    s = vec4(lessThan(p, vec4(0.0)));
    p.xyz = p.xyz + (s.xyz*2.0 - 1.0) * s.www;

    return p;
}

#define F4 0.309016994374947451

vec4 simplexNoiseDerivatives (vec4 v) {
    const vec4  C = vec4( 0.138196601125011,0.276393202250021,0.414589803375032,-0.447213595499958);

    vec4 i  = floor(v + dot(v, vec4(F4)) );
    vec4 x0 = v -   i + dot(i, C.xxxx);

    vec4 i0;
    vec3 isX = step( x0.yzw, x0.xxx );
    vec3 isYZ = step( x0.zww, x0.yyz );
    i0.x = isX.x + isX.y + isX.z;
    i0.yzw = 1.0 - isX;
    i0.y += isYZ.x + isYZ.y;
    i0.zw += 1.0 - isYZ.xy;
    i0.z += isYZ.z;
    i0.w += 1.0 - isYZ.z;

    vec4 i3 = clamp( i0, 0.0, 1.0 );
    vec4 i2 = clamp( i0-1.0, 0.0, 1.0 );
    vec4 i1 = clamp( i0-2.0, 0.0, 1.0 );

    vec4 x1 = x0 - i1 + C.xxxx;
    vec4 x2 = x0 - i2 + C.yyyy;
    vec4 x3 = x0 - i3 + C.zzzz;
    vec4 x4 = x0 + C.wwww;

    i = mod289(i);
    float j0 = permute( permute( permute( permute(i.w) + i.z) + i.y) + i.x);
    vec4 j1 = permute( permute( permute( permute (
             i.w + vec4(i1.w, i2.w, i3.w, 1.0 ))
           + i.z + vec4(i1.z, i2.z, i3.z, 1.0 ))
           + i.y + vec4(i1.y, i2.y, i3.y, 1.0 ))
           + i.x + vec4(i1.x, i2.x, i3.x, 1.0 ));


    vec4 ip = vec4(1.0/294.0, 1.0/49.0, 1.0/7.0, 0.0) ;

    vec4 p0 = grad4(j0,   ip);
    vec4 p1 = grad4(j1.x, ip);
    vec4 p2 = grad4(j1.y, ip);
    vec4 p3 = grad4(j1.z, ip);
    vec4 p4 = grad4(j1.w, ip);

    vec4 norm = taylorInvSqrt(vec4(dot(p0,p0), dot(p1,p1), dot(p2, p2), dot(p3,p3)));
    p0 *= norm.x;
    p1 *= norm.y;
    p2 *= norm.z;
    p3 *= norm.w;
    p4 *= taylorInvSqrt(dot(p4,p4));

    vec3 values0 = vec3(dot(p0, x0), dot(p1, x1), dot(p2, x2));
    vec2 values1 = vec2(dot(p3, x3), dot(p4, x4));

    vec3 m0 = max(0.5 - vec3(dot(x0,x0), dot(x1,x1), dot(x2,x2)), 0.0);
    vec2 m1 = max(0.5 - vec2(dot(x3,x3), dot(x4,x4)), 0.0);

    vec3 temp0 = -6.0 * m0 * m0 * values0;
    vec2 temp1 = -6.0 * m1 * m1 * values1;

    vec3 mmm0 = m0 * m0 * m0;
    vec2 mmm1 = m1 * m1 * m1;

    float dx = temp0[0] * x0.x + temp0[1] * x1.x + temp0[2] * x2.x + temp1[0] * x3.x + temp1[1] * x4.x + mmm0[0] * p0.x + mmm0[1] * p1.x + mmm0[2] * p2.x + mmm1[0] * p3.x + mmm1[1] * p4.x;
    float dy = temp0[0] * x0.y + temp0[1] * x1.y + temp0[2] * x2.y + temp1[0] * x3.y + temp1[1] * x4.y + mmm0[0] * p0.y + mmm0[1] * p1.y + mmm0[2] * p2.y + mmm1[0] * p3.y + mmm1[1] * p4.y;
    float dz = temp0[0] * x0.z + temp0[1] * x1.z + temp0[2] * x2.z + temp1[0] * x3.z + temp1[1] * x4.z + mmm0[0] * p0.z + mmm0[1] * p1.z + mmm0[2] * p2.z + mmm1[0] * p3.z + mmm1[1] * p4.z;
    float dw = temp0[0] * x0.w + temp0[1] * x1.w + temp0[2] * x2.w + temp1[0] * x3.w + temp1[1] * x4.w + mmm0[0] * p0.w + mmm0[1] * p1.w + mmm0[2] * p2.w + mmm1[0] * p3.w + mmm1[1] * p4.w;

    return vec4(dx, dy, dz, dw) * 49.0;
}

vec3 curl( in vec3 p, in float noiseTime, in float persistence ) {

    vec4 xNoisePotentialDerivatives = vec4(0.0);
    vec4 yNoisePotentialDerivatives = vec4(0.0);
    vec4 zNoisePotentialDerivatives = vec4(0.0);

    for (int i = 0; i < 3; ++i) {

        float twoPowI = pow(2.0, float(i));
        float scale = 0.5 * twoPowI * pow(persistence, float(i));

        xNoisePotentialDerivatives += simplexNoiseDerivatives(vec4(p * twoPowI, noiseTime)) * scale;
        yNoisePotentialDerivatives += simplexNoiseDerivatives(vec4((p + vec3(123.4, 129845.6, -1239.1)) * twoPowI, noiseTime)) * scale;
        zNoisePotentialDerivatives += simplexNoiseDerivatives(vec4((p + vec3(-9519.0, 9051.0, -123.0)) * twoPowI, noiseTime)) * scale;
    }

    return vec3(
        zNoisePotentialDerivatives[1] - yNoisePotentialDerivatives[2],
        xNoisePotentialDerivatives[2] - zNoisePotentialDerivatives[0],
        yNoisePotentialDerivatives[0] - xNoisePotentialDerivatives[1]
    );

}

void main() {

    vec2 uv = gl_FragCoord.xy / resolution.xy;

    vec4 positionInfo = texture2D( texturePosition, uv );
    vec3 position = positionInfo.xyz;
    float life = positionInfo.a - dieSpeed;

    if(life < 0.0) {
        positionInfo = texture2D( textureDefaultPosition, uv );
        position = positionInfo.xyz * (1.0 + sin(time * 15.0) * 0.2) * 0.4 * radius;
        position += followPosition;
        life = 0.5 + fract(positionInfo.w * 21.4131 + time);
    } else {
        vec3 delta = followPosition - position;
        position += delta * (0.005 + life * 0.01) * attraction * (1.0 - smoothstep(50.0, 350.0, length(delta))) * speed;
        position += curl(position * curlSize, time, 0.1 + (1.0 - life) * 0.1) * speed;
    }

    gl_FragColor = vec4(position, life);

}
`

// Simo Santavirta's alternating triangles, instanced over the position texture.
export const vertexShader = /* glsl */ `
uniform sampler2D texturePosition;
uniform float height;
uniform float flipRatio;
uniform float grainScale;
uniform vec2 synth;
uniform vec3 tint;
uniform vec3 highlight;
varying vec2 vUv;
varying vec4 vLight;
${simplexNoise}

void main() {
    int width = textureSize(texturePosition, 0).x;
    ivec2 texel = ivec2(gl_InstanceID % width, gl_InstanceID / width);
    vec4 particle = texelFetch(texturePosition,texel,0);
    vec4 mvPosition = modelViewMatrix * vec4(particle.xyz * .01, 1.);

    // Stable variation keeps the wisps translucent between bright grains.
    float seed = fract(float(gl_InstanceID) * .618034);
    float glint = pow(seed, 12.);
    float fade = smoothstep(0., .24, particle.w) * (1. - smoothstep(42., 62., length(particle.xyz)));
    vLight = vec4(mix(tint, highlight, .55 * glint), (.012 + .22 * glint) * fade);

    // Six soft swells suggest the Synth key. Sample the noise around the
    // rim so neighboring grains roll together, even across the last turn.
    if (synth.x > 0.) {
        float id = float(gl_InstanceID);
        float t = synth.y;
        float turn = 6.2831853 * fract(id * .213537 + t * .043);
        float strand = fract(id * .414214) - .5;
        float crest = cos(6. * turn + .68 * sin(2. * turn + t) + .9 * strand);
        vec2 radial = vec2(-sin(turn), cos(turn));
        float depth = snoise(1.45 * radial + vec2(.23, -.32) * t + .16 * strand);
        float ripple = snoise(2.8 * radial + vec2(-.34, .21) * t + .25 * strand);
        float scatter = fract(id * .732051);
        float drift = pow(scatter, 4.);
        float radius = .332 + .014 * crest + .019 * ripple;
        radius += .016 * sin(3. * turn - 2.1 * t + strand * 3.);
        radius += strand * (.026 + .12 * drift);
        vec3 ring = vec3(radius * radial, .12 * depth + .09 * strand);
        ring += particle.xyz * (.00045 + .003 * drift);
        // The detector looks almost straight on. A little shear and
        // light falloff make the front and back folds visible.
        ring.xy += vec2(.1, -.07) * ring.z;
        float gather = smoothstep(.13 * scatter, .88 + .12 * scatter, synth.x);
        vec3 center = modelViewMatrix[3].xyz;
        mvPosition.xyz = mix(mvPosition.xyz, center + length(modelViewMatrix[0].xyz) * ring, gather);
        vLight.a *= 1. + (.35 + 2. * ring.z) * gather;
    }

    float pixel = 2. * -mvPosition.z / (projectionMatrix[1][1] * height);
    // Detector tips use fewer grains, with a wider footprint at a distance.
    float size = max(2. * pixel, length(modelViewMatrix[0].xyz) * grainScale * mix(.037, .06, glint));
    vec2 corner = (gl_InstanceID % 2 == 0) ? position.xy : -position.xy;
    mvPosition.xy += mix(corner,-corner,flipRatio) * size;
    vUv = position.xy + .5;
    gl_Position = projectionMatrix * mvPosition;
}
`

export const fragmentShader = /* glsl */ `
uniform sampler2D aura;
varying vec2 vUv;
varying vec4 vLight;

void main() {
    gl_FragColor = texture2D(aura, vUv) * vLight;
    #include <colorspace_fragment>
}
`
