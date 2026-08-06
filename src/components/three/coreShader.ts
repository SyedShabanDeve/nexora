/**
 * Shader for the Nexora core: a breathing, noise-displaced shell lit by a
 * fresnel rim rather than a light source, so it reads as energy contained
 * in glass instead of a lit solid.
 */

export const coreVertex = /* glsl */ `
  uniform float uTime;
  uniform float uAmp;
  uniform float uSpeed;

  varying vec3 vNormal;
  varying vec3 vView;
  varying float vNoise;

  vec3 hash3(vec3 p) {
    p = vec3(
      dot(p, vec3(127.1, 311.7,  74.7)),
      dot(p, vec3(269.5, 183.3, 246.1)),
      dot(p, vec3(113.5, 271.9, 124.6))
    );
    return -1.0 + 2.0 * fract(sin(p) * 43758.5453123);
  }

  float gnoise(vec3 p) {
    vec3 i = floor(p);
    vec3 f = fract(p);
    vec3 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(
        mix(dot(hash3(i + vec3(0,0,0)), f - vec3(0,0,0)),
            dot(hash3(i + vec3(1,0,0)), f - vec3(1,0,0)), u.x),
        mix(dot(hash3(i + vec3(0,1,0)), f - vec3(0,1,0)),
            dot(hash3(i + vec3(1,1,0)), f - vec3(1,1,0)), u.x), u.y),
      mix(
        mix(dot(hash3(i + vec3(0,0,1)), f - vec3(0,0,1)),
            dot(hash3(i + vec3(1,0,1)), f - vec3(1,0,1)), u.x),
        mix(dot(hash3(i + vec3(0,1,1)), f - vec3(0,1,1)),
            dot(hash3(i + vec3(1,1,1)), f - vec3(1,1,1)), u.x), u.y), u.z);
  }

  float fbm(vec3 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 4; i++) {
      v += a * gnoise(p);
      p *= 2.03;
      a *= 0.5;
    }
    return v;
  }

  void main() {
    float t = uTime * uSpeed;
    float n = fbm(normal * 1.45 + vec3(0.0, t * 0.6, t * 0.25));
    // Slow global swell so the core feels like it is breathing.
    float breathe = sin(uTime * 0.55) * 0.035;

    vec3 displaced = position + normal * (n * uAmp + breathe);

    vec4 mv = modelViewMatrix * vec4(displaced, 1.0);
    vNormal = normalize(normalMatrix * normal);
    vView = normalize(-mv.xyz);
    vNoise = n;

    gl_Position = projectionMatrix * mv;
  }
`;

export const coreFragment = /* glsl */ `
  uniform vec3  uColorA;
  uniform vec3  uColorB;
  uniform vec3  uColorRim;
  uniform float uTime;

  varying vec3 vNormal;
  varying vec3 vView;
  varying float vNoise;

  void main() {
    float fres = pow(1.0 - clamp(dot(vNormal, vView), 0.0, 1.0), 2.4);

    vec3 col = mix(uColorA, uColorB, clamp(vNoise * 0.9 + 0.5, 0.0, 1.0));
    col += uColorRim * fres * 1.9;

    // Faint vertical sweep, like a scanner passing over the surface.
    float sweep = smoothstep(0.86, 1.0, sin(vNoise * 7.0 - uTime * 1.1));
    col += uColorRim * sweep * 0.35;

    float alpha = 0.16 + fres * 0.92 + sweep * 0.18;
    gl_FragColor = vec4(col, clamp(alpha, 0.0, 1.0));
  }
`;
