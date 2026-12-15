import * as THREE from './three.js';
import { bgVert, bgFrag, cardVert, cardFrag } from './shaders.js';
import { drawCard } from './art.js';
import { state, clamp, damp, lerp, smoothstep, easeInOut } from './state.js';

const CARD_W = 2.5;
const CARD_H = 1.5625;
const OPEN_MS = 950;
const CLOSE_MS = 850;
const THEMES = {
    dark: { bg: new THREE.Color('#0d0809'), light: 0 },
    light: { bg: new THREE.Color('#f5f3f2'), light: 1 }
};

// Adaptive resolution. Frame intervals are smoothed; sustained slowness steps the
// pixel ratio down a ladder, sustained headroom steps it back up (with a probation
// window so a level that failed once is never retried).
const PERF = {
    warmupFrames: 30,
    slowMs: 24,
    slowHold: 1,
    fastHold: 4,
    minGapMs: 2000,
    probationMs: 8000,
    ema: 0.1,
    maxGapMs: 2500,
    capMs: 120,
    ladder: [1.5, 1, 0.8, 0.6],
    settle: { resize: 600, theme: 600, fly: 1100, step: 800, visible: 600 }
};

export function createScene(canvas, cards) {
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
    renderer.setClearColor(0x0d0809, 1);
    renderer.outputColorSpace = THREE.LinearSRGBColorSpace;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 80);
    const camZ = 10;
    camera.position.set(0, 0, camZ);

    const bgMaterial = new THREE.ShaderMaterial({
        vertexShader: bgVert,
        fragmentShader: bgFrag,
        depthTest: false,
        depthWrite: false,
        uniforms: {
            uRes: { value: new THREE.Vector2(1, 1) },
            uCenter: { value: new THREE.Vector2(0.62, 0.5) },
            uTime: { value: 0 },
            uProgress: { value: 0 },
            uLight: { value: 0 },
            uCase: { value: 0 },
            uBg: { value: THEMES.dark.bg.clone() },
            uAccent: { value: new THREE.Color(cards[0].color) }
        }
    });
    const bg = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), bgMaterial);
    bg.frustumCulled = false;
    bg.renderOrder = -10;
    scene.add(bg);

    const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    const geometry = new THREE.PlaneGeometry(CARD_W, CARD_H, 40, 1);

    const items = cards.map((card, index) => {
        const art = document.createElement('canvas');
        drawCard(art, card);
        const texture = new THREE.CanvasTexture(art);
        texture.anisotropy = maxAniso;
        texture.generateMipmaps = true;
        texture.minFilter = THREE.LinearMipmapLinearFilter;
        const material = new THREE.ShaderMaterial({
            vertexShader: cardVert,
            fragmentShader: cardFrag,
            transparent: true,
            depthWrite: false,
            side: THREE.DoubleSide,
            uniforms: {
                uMap: { value: texture },
                uAccent: { value: new THREE.Color(card.accent) },
                uBend: { value: 0.18 },
                uWave: { value: 0 },
                uTime: { value: 0 },
                uHover: { value: 0 },
                uGlint: { value: 2 },
                uOpacity: { value: 1 },
                uDim: { value: 0 },
                uLight: { value: 0 }
            }
        });
        const mesh = new THREE.Mesh(geometry, material);
        mesh.frustumCulled = false;
        scene.add(mesh);
        return {
            card, index, art, texture, material, mesh,
            hover: 0, glintT: 9, flight: 0, flightTarget: 0, flightRate: 1 / (OPEN_MS / 1000),
            opacity: 1, lastHit: false
        };
    });

    const view = { w: 1, h: 1, vw: 1, vh: 1, tall: false, scale: 1, dpr: 1 };
    const raycaster = new THREE.Raycaster();
    const ndc = new THREE.Vector2();
    const tmpQ = new THREE.Quaternion();
    const tmpE = new THREE.Euler();
    const targetQ = new THREE.Quaternion();
    const rig = { pos: new THREE.Vector3(), quat: new THREE.Quaternion(), scale: 1, bend: 0.18, opacity: 1, dim: 0 };
    const slot = { x: 0, y: 0, w: 1, h: 1, valid: false };
    const pointer = { x: 0, y: 0, tx: 0, ty: 0 };

    const perf = {
        auto: true, manual: 0, level: 0, floorLevel: 0, ladder: [1],
        area: 0, last: 0, frames: 0, avg: 0, n: 0, floor: Infinity,
        slowT: 0, fastT: 0, skipUntil: 0, changed: 0, probationUntil: 0
    };
    const override = parseFloat(new URLSearchParams(location.search).get('quality'));
    if (Number.isFinite(override) && override > 0) {
        perf.auto = false;
        perf.manual = clamp(override, 0.25, 3);
    }

    function buildLadder() {
        const base = Math.min(window.devicePixelRatio || 1, 2);
        perf.ladder = [base, ...PERF.ladder.filter((v) => v < base - 0.05)];
        if (perf.level > perf.ladder.length - 1) perf.level = perf.ladder.length - 1;
        if (perf.floorLevel > perf.level) perf.floorLevel = 0;
    }

    function ratio() {
        return perf.auto ? perf.ladder[perf.level] : perf.manual;
    }

    function holdPerf(ms) {
        perf.skipUntil = Math.max(perf.skipUntil, performance.now() + ms);
    }

    function applyRatio() {
        view.dpr = ratio();
        renderer.setPixelRatio(view.dpr);
    }

    function stepQuality(next, now) {
        if (next > perf.level) {
            // Dropping straight after a step up means the higher level does not fit: stop retrying it.
            if (now < perf.probationUntil) perf.floorLevel = next;
            perf.probationUntil = 0;
        } else {
            perf.probationUntil = now + PERF.probationMs;
        }
        perf.level = next;
        perf.changed = now;
        applyRatio();
        holdPerf(PERF.settle.step);
    }

    function perfTick() {
        const now = performance.now();
        const gap = now - perf.last;
        perf.last = now;
        if (document.hidden) { holdPerf(PERF.settle.visible); return; }
        perf.frames++;
        if (!perf.auto) return;
        if (gap <= 0 || gap > PERF.maxGapMs) { holdPerf(PERF.settle.visible); return; }
        if (perf.frames <= PERF.warmupFrames) return;
        if (now < perf.skipUntil) {
            perf.avg = 0; perf.n = 0; perf.slowT = 0; perf.fastT = 0;
            return;
        }
        const sample = Math.min(gap, PERF.capMs);
        perf.avg = perf.avg ? perf.avg + (sample - perf.avg) * PERF.ema : sample;
        if (++perf.n < 10) return;
        perf.floor = Math.min(perf.floor, perf.avg);
        const g = sample / 1000;
        // A vsync-locked loop never reports less than the refresh interval, so
        // "headroom" is measured relative to the fastest interval seen.
        const upMs = Math.min(20, Math.max(14, perf.floor * 1.15));
        if (perf.avg > PERF.slowMs) { perf.slowT += g; perf.fastT = 0; }
        else { perf.slowT = 0; perf.fastT = perf.avg < upMs ? perf.fastT + g : 0; }
        const since = now - perf.changed;
        if (perf.slowT >= PERF.slowHold && since >= PERF.minGapMs && perf.level < perf.ladder.length - 1) {
            stepQuality(perf.level + 1, now);
        } else if (perf.fastT >= PERF.fastHold && since >= PERF.minGapMs && perf.level > perf.floorLevel) {
            stepQuality(perf.level - 1, now);
        }
    }

    function setQuality(value) {
        const r = value === 'auto' || value == null ? 0 : parseFloat(value);
        if (Number.isFinite(r) && r > 0) {
            perf.auto = false;
            perf.manual = clamp(r, 0.25, 3);
        } else {
            perf.auto = true;
            perf.frames = 0; perf.avg = 0; perf.n = 0; perf.slowT = 0; perf.fastT = 0;
        }
        applyRatio();
        holdPerf(PERF.settle.step);
        return ratio();
    }

    buildLadder();
    perf.last = performance.now();

    let progress = 0;
    let velocity = 0;
    let caseMix = 0;
    let hoverIndex = -1;
    let time = 0;
    let themeName = 'dark';
    let accent = new THREE.Color(cards[0].color);
    let accentTarget = new THREE.Color(cards[0].color);

    function resize(width, height) {
        view.w = Math.max(1, width);
        view.h = Math.max(1, height);
        // A substantially different canvas size gets a fresh chance at higher levels.
        const area = view.w * view.h;
        if (Math.abs(area - perf.area) > perf.area * 0.3) { perf.floorLevel = 0; perf.area = area; }
        buildLadder();
        holdPerf(PERF.settle.resize);
        view.dpr = ratio();
        view.tall = view.w / view.h < 0.85;
        renderer.setPixelRatio(view.dpr);
        renderer.setSize(view.w, view.h, false);
        camera.aspect = view.w / view.h;
        camera.fov = view.tall ? 40 : 34;
        camera.updateProjectionMatrix();
        view.vh = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camZ;
        view.vw = view.vh * camera.aspect;
        bgMaterial.uniforms.uRes.value.set(view.w, view.h);
        bgMaterial.uniforms.uCenter.value.set(view.tall ? 0.5 : 0.64, view.tall ? 0.62 : 0.52);
        view.scale = view.tall ? (view.vw * 0.74) / CARD_W : Math.min(view.vw * 0.36, view.vh * 0.5 * CARD_W / CARD_H) / CARD_W;
    }

    // Spiral rigs. t = card index - scroll progress; 0 is the focused card.
    function rigFor(t) {
        const tall = view.tall;
        const R = tall ? view.vw * 0.2 : view.vw * 0.17;
        const ax = tall ? 0 : view.vw * 0.06;
        const ay = tall ? view.vh * 0.17 : view.vh * 0.04;
        const omega = tall ? 0.95 : 0.9;
        const phi0 = tall ? -Math.PI / 2 : 0;
        const dz = tall ? 3.0 : 2.2;

        const ahead = Math.max(t, 0);
        const behind = Math.min(t, 0);
        const phi = phi0 + t * omega;
        const radius = R * Math.exp(-ahead * 0.1) * (1 + Math.abs(behind) * 0.5);
        const z = -ahead * dz - ahead * ahead * 0.05 + (-behind) * 2.2;
        const cx = ax + Math.cos(phi) * radius * (tall ? 0.7 : 1);
        const cy = ay + Math.sin(phi) * radius * (tall ? 1.0 : 0.62);
        rig.pos.set(cx, cy, z);

        const sc = view.scale * Math.exp(-ahead * 0.07);
        rig.scale = sc;
        tmpE.set(
            Math.sin(phi) * 0.16 * (tall ? 0.3 : 1),
            -Math.cos(phi) * 0.42 * (tall ? 0.4 : 1) - (tall ? 0 : 0.18),
            (phi - phi0) * 0.1 * (tall ? 0.5 : 1)
        );
        rig.quat.setFromEuler(tmpE);
        rig.bend = 0.2 - 0.1 * smoothstep(1.2, 0, Math.abs(t));
        const fadeOut = smoothstep(-1.0, -0.15, t);
        const far = 1 - smoothstep(4.5, 7.5, ahead) * 0.9;
        rig.opacity = fadeOut * far;
        rig.dim = smoothstep(0.1, 3.2, ahead) * 0.55;
    }

    function targetTransform(pos) {
        const nx = ((slot.x + slot.w / 2) / view.w) * 2 - 1;
        const ny = -(((slot.y + slot.h / 2) / view.h) * 2 - 1);
        pos.set(nx * view.vw / 2, ny * view.vh / 2, 0);
        return (slot.w / view.w) * view.vw / CARD_W;
    }

    const tPos = new THREE.Vector3();

    function update(dt) {
        perfTick();
        time += dt;
        const rate = state.reduced ? 1000 : 6.5;
        const prev = progress;
        progress = damp(progress, state.targetProgress ?? 0, rate, dt);
        velocity = damp(velocity, (progress - prev) / Math.max(dt, 1e-4), 8, dt);
        caseMix = damp(caseMix, state.caseOpen ? 1 : 0, state.reduced ? 1000 : 5, dt);

        pointer.x = damp(pointer.x, pointer.tx, 3, dt);
        pointer.y = damp(pointer.y, pointer.ty, 3, dt);
        const par = state.reduced || view.tall ? 0 : 1;
        camera.position.x = pointer.x * 0.22 * par;
        camera.position.y = pointer.y * 0.12 * par;
        camera.lookAt(camera.position.x * 0.2, camera.position.y * 0.2, 0);

        accent.lerp(accentTarget, 1 - Math.exp(-5 * dt));
        const u = bgMaterial.uniforms;
        u.uTime.value = state.reduced ? 0 : time;
        u.uProgress.value = progress;
        u.uCase.value = caseMix;
        u.uAccent.value.copy(accent);
        const th = THEMES[themeName];
        u.uLight.value = damp(u.uLight.value, th.light, 8, dt);
        u.uBg.value.lerp(th.bg, 1 - Math.exp(-8 * dt));
        renderer.setClearColor(u.uBg.value, 1);

        const wave = state.reduced ? 0 : clamp(Math.abs(velocity) * 0.5, 0, 1);

        for (const it of items) {
            const t = it.index - progress;
            rigFor(t);
            let pos = rig.pos;
            let scale = rig.scale;
            let bend = rig.bend;
            let opacity = rig.opacity;
            let dim = rig.dim;
            let quat = rig.quat;

            if (it.flight !== it.flightTarget) {
                const step = dt * it.flightRate;
                it.flight = it.flight < it.flightTarget
                    ? Math.min(it.flightTarget, it.flight + step)
                    : Math.max(it.flightTarget, it.flight - step);
            }
            const isCase = state.caseIndex === it.index;
            if (it.flight > 0 && slot.valid) {
                const f = easeInOut(it.flight);
                const ts = targetTransform(tPos);
                pos = rig.pos.clone().lerp(tPos, f);
                scale = lerp(rig.scale, ts, f);
                bend = lerp(rig.bend, 0.0001, f);
                opacity = lerp(rig.opacity, 1, Math.min(1, f * 3));
                dim = lerp(rig.dim, 0, f);
                targetQ.identity();
                quat = tmpQ.copy(rig.quat).slerp(targetQ, f);
                it.mesh.renderOrder = 10;
            } else {
                it.mesh.renderOrder = 0;
                if (caseMix > 0.001 && !isCase) {
                    opacity *= 1 - 0.9 * caseMix;
                    dim = lerp(dim, 0.8, caseMix);
                }
            }

            const hovered = hoverIndex === it.index && !state.caseOpen;
            it.hover = damp(it.hover, hovered ? 1 : 0, 9, dt);
            if (hovered && !it.lastHit) it.glintT = 0;
            it.lastHit = hovered;
            it.glintT += dt;
            const lift = it.hover * 0.12;

            it.mesh.position.copy(pos);
            it.mesh.position.z += lift;
            it.mesh.quaternion.copy(quat);
            it.mesh.scale.setScalar(scale * (1 + it.hover * 0.025));
            it.mesh.visible = opacity > 0.01;
            it.opacity = opacity;

            const m = it.material.uniforms;
            m.uBend.value = bend;
            m.uWave.value = wave * (1 - (it.flight > 0 ? 1 : 0));
            m.uTime.value = time;
            m.uHover.value = it.hover;
            m.uGlint.value = 1.35 - clamp(it.glintT / 0.9, 0, 1) * 1.7;
            m.uOpacity.value = opacity;
            m.uDim.value = dim;
            m.uLight.value = u.uLight.value;
        }
        renderer.render(scene, camera);
    }

    function pick(clientX, clientY, rect) {
        ndc.set(((clientX - rect.left) / rect.width) * 2 - 1, -(((clientY - rect.top) / rect.height) * 2 - 1));
        raycaster.setFromCamera(ndc, camera);
        const live = items.filter((it) => it.opacity > 0.4 && it.mesh.visible);
        const hits = raycaster.intersectObjects(live.map((it) => it.mesh), false);
        if (!hits.length) return -1;
        // Prefer the card nearest the camera.
        return live.find((it) => it.mesh === hits[0].object).index;
    }

    return {
        renderer,
        resize,
        update,
        pick,
        setHover(i) { hoverIndex = i; },
        setPointer(nx, ny) { pointer.tx = nx; pointer.ty = ny; },
        setAccent(hex) { accentTarget.set(hex); },
        setTheme(name) {
            if (name !== themeName) holdPerf(PERF.settle.theme);
            themeName = name;
        },
        setSlot(rect) {
            slot.x = rect.left; slot.y = rect.top; slot.w = rect.width; slot.h = rect.height; slot.valid = rect.width > 4;
        },
        fly(index, open) {
            const it = items[index];
            holdPerf(PERF.settle.fly);
            it.flightRate = 1 / ((open ? OPEN_MS : CLOSE_MS) / 1000);
            if (state.reduced) it.flightRate = 1000;
            it.flightTarget = open ? 1 : 0;
        },
        flightDone(index) {
            const it = items[index];
            return it.flight === it.flightTarget;
        },
        setQuality,
        get quality() { return ratio(); },
        get perf() { return { auto: perf.auto, level: perf.level, ladder: perf.ladder.slice(), avgMs: perf.avg, floorMs: perf.floor, frames: perf.frames }; },
        get progress() { return progress; },
        get view() { return view; },
        art: items.map((it) => it.art),
        dispose() { renderer.dispose(); }
    };
}
