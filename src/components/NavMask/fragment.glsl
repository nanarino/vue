#version 300 es
// 教學實例：Threshold 與 Edge Band
// https://shader01.hkz404.com/lessons/burn-dissolve/
// 輪廓和顏色都來自銀杏葉 PNG。溶解仍用這一課的閾值和燒邊。
precision highp float;
precision highp int;
in vec2 v_uv;
out vec4 outColor;
uniform vec2 u_resolution;
uniform float u_time;
uniform sampler2D u_clover;
uniform vec4 u_fit;
const float PI = 3.14159265359;

const float SPEED = 1.0;
const float EDGE_WIDTH = 0.040;
const float GLOW_STRENGTH = 1.0;

float valueNoise(vec2 p);
float leafMask(vec2 p);
vec3 leafColor(vec2 p);

mat2 rotate(float a) {
    float c = cos(a);
    float s = sin(a);
    return mat2(c, s, -s, c);
}

float fbm(vec2 p) {
    float sum = 0.0;
    float weight = 0.0;
    float a = 0.5;
    for (int i = 0; i < 5; i++) {
        sum += valueNoise(p) * a;
        weight += a;
        p = rotate(0.47) * p * 2.03 + vec2(7.1, 3.7);
        a *= 0.5;
    }
    return sum / weight;
}

vec4 burnDissolve(vec2 p, float t) {
    float panel = leafMask(p);
    vec3 leaf = leafColor(p);
    float alongY = p.y * 0.5 + 0.5;
    vec2 noisePos = p * 2.1 + vec2(3.4, 1.1);
    float field = 0.65 * fbm(noisePos) + 0.35 * alongY;
    // 出畫時相位已經過了平底。葉柄一出現就在燒，不會先完整停一下。
    // 終點仍是 π，時長和遮罩的 DISSOLVE_S 一致。
    const float START = 1.15;
    float duration = PI / 0.65;
    float angle = min(START + (PI - START) * min(t * SPEED / duration, 1.0), PI);
    float progress = 0.5 - 0.5 * cos(angle);
    float remain = smoothstep(progress - 0.009, progress + 0.009, field);
    float inner = smoothstep(
        progress + EDGE_WIDTH,
        progress + EDGE_WIDTH + 0.055,
        field
    );
    float band = max(remain - inner, 0.0);
    vec3 charred = mix(
        leaf,
        vec3(0.08, 0.035, 0.018),
        smoothstep(0.0, 0.75, band) * 0.88
    );
    vec3 fire = mix(
        vec3(1.0, 0.18, 0.018),
        vec3(1.0, 0.87, 0.36),
        smoothstep(0.86, 0.99, band)
    );
    vec3 surface = mix(charred, fire, smoothstep(0.62, 0.88, band));
    // 預乘透明。溶解掉的地方 alpha 為 0，頁面直接透出來。
    float cover = panel * remain;
    float glow =
        exp(-abs(field - progress) / (EDGE_WIDTH * 0.4 + 0.006)) *
        panel *
        GLOW_STRENGTH;
    vec3 glowColor = vec3(0.40, 0.11, 0.012) * glow * 0.45;
    return vec4(surface * cover + glowColor, clamp(cover + glow * 0.45, 0.0, 1.0));
}

// ===== 雜訊，以及三葉草輪廓（溶解本體仍用上面的 burnDissolve） =====
float hash21(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

float valueNoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    float a = hash21(i);
    float b = hash21(i + vec2(1.0, 0.0));
    float c = hash21(i + vec2(0.0, 1.0));
    float d = hash21(i + vec2(1.0, 1.0));
    return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

vec2 cloverUv(vec2 p) {
    return mix(u_fit.xy, u_fit.zw, p * 0.5 + 0.5);
}

float leafMask(vec2 p) {
    return texture(u_clover, cloverUv(p)).a;
}

vec3 leafColor(vec2 p) {
    return texture(u_clover, cloverUv(p)).rgb;
}

void main() {
    vec2 p =
        (v_uv * 2.0 - 1.0) * vec2(u_resolution.x / u_resolution.y, 1.0);
    outColor = burnDissolve(p, u_time);
}
