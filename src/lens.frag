#version 300 es
precision highp float;
uniform sampler2D uPhoto, uMask;
uniform vec3 uRes, uCam, uCam2;   // width, height, dpr | photo x, y at screen centre, scale
uniform vec3 uState;              // passage through the lens, world change, seconds in this world
uniform vec2 uLight;
uniform float uTime;
uniform ivec2 uWorlds;            // previous, current
out vec4 o;

const vec2 SIZE = vec2(1364., 1354.);
const vec4 BOX = vec4(340., 540., 620., 250.);
const vec2 EYE = vec2(800., 654.), EYE_L = vec2(511., 680.);
const vec3 SARI = vec3(1., .784, 0.);

float lum(vec3 c) { return dot(c, vec3(.3, .59, .11)); }

vec3 photo(vec2 q, float lod) { return textureLod(uPhoto, q / SIZE, lod).rgb; }
vec3 framed(vec2 q, float lod) {                   // for crops that show the edge of the photo
  vec2 e = smoothstep(vec2(0.), vec2(90., 60.), q) * smoothstep(vec2(0.), vec2(90., 60.), SIZE - q);
  return photo(q, lod) * e.x * e.y;
}
vec2 lens(vec2 q, float lod) {
  vec2 u = (q - BOX.xy) / BOX.zw;
  vec2 i = step(vec2(0.), u) * step(u, vec2(1.));
  return textureLod(uMask, u, lod).rg * i.x * i.y;
}

vec2 disc(float i, float n) { return sqrt(i / n) * vec2(cos(i * 2.4), sin(i * 2.4)); }
vec3 blurred(vec2 q, float amount) {
  vec3 c = vec3(0.);
  for (float i = 0.; i < 24.; i++) c += photo(q + disc(i, 24.) * 13. * amount, 1.5 * amount) / 24.;
  return c;
}

// The photo, with the glass lit and throwing its colour on his cheeks.
vec3 portrait(vec2 q, float lod) {
  vec3 c = photo(q, lod);
  float near = smoothstep(.15, .55, uState.x);     // focus moves from his face to what is in the glass
  if (near > 0.) c = blurred(q, near);
  float l = lum(c);
  vec2 m = lens(q, 0.);
  float glass = m.r + m.g;
  float rim = dot(lens(q, 4.5), vec2(1.));
  vec2 throwTo = vec2(10., 96.) + uLight * vec2(46., 20.);
  float spill = 0.;
  for (float i = 0.; i < 20.; i++) spill += dot(lens(q - throwTo + disc(i, 20.) * 34., 4.), vec2(1.)) / 20.;
  c += SARI * spill * (1. - glass) * smoothstep(.02, .6, l) * .8 * (1. - near);
  vec3 g = SARI * mix(.8, 1.04, smoothstep(.04, .24, l)) * mix(.62, 1., smoothstep(.35, .85, rim));
  return mix(c, g, glass);
}

// What each song does to him, taken from its title.
vec3 song(int id, vec2 q, float lod) {
  if (id == 0) {                                   // Sarı: yellow
    float l = lum(framed(q, lod));
    return mix(SARI, vec3(1., .96, .5), smoothstep(.03, .62, l));
  }
  if (id == 1) {                                   // Sıfırdan Başladım: started from zero
    vec3 c = framed(q, lod);
    float t = 1. - exp(-uState.z * .32), l = lum(c);
    return mix(vec3(l), c, smoothstep(.5, 1., t)) * smoothstep(1. - t, 1.25 - t * 1.1, l + .12 * t) * .85;
  }
  if (id == 2) {                                   // Dərin: deep
    float a = uTime * .7;
    vec2 d = q + vec2(sin(q.y * .021 + a) + .5 * sin(q.y * .047 - a * 1.4), .7 * sin(q.x * .018 + a * .8)) * 13.;
    float l = lum(framed(d, lod + 2.2));
    float down = smoothstep(1250., 150., q.y);
    return mix(vec3(.02, .02, .07), vec3(.56, .53, .86), pow(l, .8)) * (.45 + .9 * down) + vec3(.03, .025, .08) * down;
  }
  if (id == 3) {                                   // Tunel: the lens holds him, whose lens holds him
    const float K = 17.;
    float t = smoothstep(.12, 1., fract(uState.z / 9.)), z = pow(K, t);   // rests on his face, then goes in
    q = EYE + (q - EYE) / z;
    lod -= log2(z);
    vec2 m = lens(q, 0.);
    vec3 face = t > .15 ? blurred(q, smoothstep(.15, .6, t)) * mix(1., .7, t) : framed(q, max(lod, 0.));
    face *= smoothstep(700., 420., length(q - vec2(655., 560.)));
    float glass = max(m.r, m.g);
    if (glass == 0.) return face;
    for (int i = 0; i < 3; i++) {
      q = EYE + (q - (m.g > m.r ? EYE_L : EYE)) * K;
      lod += log2(K);
      m = lens(q, 0.);
      if (max(m.r, m.g) < .5) break;
    }
    return mix(face, framed(q, max(lod, 0.)) * smoothstep(700., 420., length(q - vec2(655., 560.))), glass);
  }
  return framed(q, lod);                            // Doğrular: nothing in the way
}

void main() {
  vec2 s = vec2(gl_FragCoord.x, uRes.y * uRes.z - gl_FragCoord.y) / uRes.z - uRes.xy * .5;
  vec2 q = uCam.xy + s / uCam.z, r = uCam2.xy + s / uCam2.z;
  float lod2 = max(0., -log2(uCam2.z * uRes.z));

  vec3 inside = song(uWorlds.y, r, lod2);
  if (uState.y < 1.) {                             // the next song opens out of his lens
    vec2 c = EYE + (r - EYE) / (.02 * pow(2200., uState.y));
    inside = mix(song(uWorlds.x, r, lod2), inside, lens(c, 0.).r);
  }
  vec3 col = inside;
  if (uState.x < 1.) {
    col = portrait(q, max(0., -log2(uCam.z * uRes.z)));
    col = mix(col, inside, lens(q, 0.).r * smoothstep(.3, .8, uState.x));
  }
  col += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5) / 255.;   // dither, hides banding
  o = vec4(col, 1.);
}
