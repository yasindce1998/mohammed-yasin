export const bgVert = /* glsl */`
varying vec2 vUv;
void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 1.0, 1.0);
}`;

export const bgFrag = /* glsl */`
precision highp float;
varying vec2 vUv;
uniform vec2 uRes;
uniform vec2 uCenter;
uniform float uTime;
uniform float uProgress;
uniform float uLight;
uniform float uCase;
uniform vec3 uBg;
uniform vec3 uAccent;

float hash(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
}

void main() {
    float aspect = uRes.x / uRes.y;
    vec2 p = (vUv - uCenter) * vec2(aspect, 1.0);
    float r = length(p);
    float a = atan(p.y, p.x);

    float swirl = a + r * 1.6 - uProgress * 0.9;
    float rays = pow(abs(sin(swirl * 5.0 + uTime * 0.04)), 18.0);
    rays += 0.55 * pow(abs(sin(swirl * 11.0 - uTime * 0.03)), 40.0);
    rays *= smoothstep(1.5, 0.05, r) * smoothstep(0.02, 0.18, r);

    float ring = abs(fract(r * 2.6 - uProgress * 0.42 - uTime * 0.015) - 0.5);
    float rings = smoothstep(0.47, 0.5, ring) * smoothstep(1.4, 0.15, r);

    float halo = exp(-r * 2.6);
    float core = exp(-r * r * 38.0);

    float g = rays * 0.34 + rings * 0.5 + halo * 0.5 + core * 0.9;
    g *= 0.85 + uCase * 0.35;

    vec3 darkCol = uBg + uAccent * g * 0.62;
    vec3 lightCol = mix(uBg, uAccent, clamp(g * 0.34, 0.0, 0.55));
    vec3 col = mix(darkCol, lightCol, uLight);

    vec2 q = vUv - 0.5;
    col *= 1.0 - dot(q, q) * mix(0.55, 0.12, uLight);

    float n = hash(gl_FragCoord.xy + fract(uTime * 0.37) * 91.0) - 0.5;
    col += n * mix(0.045, 0.03, uLight);
    gl_FragColor = vec4(col, 1.0);
}`;

export const cardVert = /* glsl */`
varying vec2 vUv;
uniform float uBend;
uniform float uWave;
uniform float uTime;
void main() {
    vUv = uv;
    vec3 pos = position;
    float k = max(uBend, 0.0001);
    float ang = pos.x * k;
    pos.x = sin(ang) / k;
    pos.z += (cos(ang) - 1.0) / k;
    pos.z += sin(pos.x * 2.2 + uTime * 1.4) * 0.025 * uWave;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
}`;

export const cardFrag = /* glsl */`
precision highp float;
varying vec2 vUv;
uniform sampler2D uMap;
uniform vec3 uAccent;
uniform float uHover;
uniform float uGlint;
uniform float uOpacity;
uniform float uDim;
uniform float uLight;

float roundBox(vec2 p, vec2 b, float r) {
    vec2 d = abs(p) - b + r;
    return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - r;
}

void main() {
    vec2 size = vec2(2.5, 1.5625);
    vec2 p = (vUv - 0.5) * size;
    float d = roundBox(p, size * 0.5, 0.06);
    float mask = 1.0 - smoothstep(-0.006, 0.006, d);
    if (mask < 0.003) discard;

    vec2 uv = vUv;
    uv += (vUv - 0.5) * (-0.012 * uHover);
    vec3 col = texture2D(uMap, uv).rgb;

    float band = smoothstep(0.16, 0.0, abs(vUv.x * 0.8 + vUv.y * 0.5 - uGlint));
    col += band * 0.34 * (0.5 + uHover);

    float edge = smoothstep(-0.05, 0.0, d) * (1.0 - smoothstep(-0.004, 0.004, d));
    col = mix(col, uAccent, edge * (0.25 + uHover * 0.65));

    col = mix(col, vec3(dot(col, vec3(0.299, 0.587, 0.114))) * mix(0.35, 0.8, uLight), uDim * 0.55);
    col *= 1.0 - uDim * mix(0.5, 0.18, uLight);
    gl_FragColor = vec4(col, mask * uOpacity);
}`;
