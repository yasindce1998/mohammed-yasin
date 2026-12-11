// Synthesised UI sounds. Nothing is downloaded: every effect is built from
// oscillators and a noise buffer with Web Audio, so the CSP stays unchanged.
// Sound starts off. The AudioContext is only resumed from a user gesture,
// because browsers block audio before the first interaction.

const KEY = 'rw-sound';
const BUS_GAIN = 0.32;
const MIN_GAP_MS = { tick: 70 };
const last = {};

let enabled = false;
try { enabled = localStorage.getItem(KEY) === 'on'; } catch (e) { /* storage can be blocked */ }

let ctx = null;
let bus = null;
let noise = null;

function context() {
    if (ctx) return ctx;
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return null;
    ctx = new Ctor();
    bus = ctx.createGain();
    bus.gain.value = BUS_GAIN;
    bus.connect(ctx.destination);
    noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    return ctx;
}

function envelope(param, t, peak, dur) {
    param.setValueAtTime(0.0001, t);
    param.exponentialRampToValueAtTime(peak, t + Math.min(0.012, dur * 0.2));
    param.exponentialRampToValueAtTime(0.0001, t + dur);
}

function tone(type, from, to, dur, peak, at = 0) {
    const t = ctx.currentTime + at;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from, t);
    osc.frequency.exponentialRampToValueAtTime(to, t + dur);
    envelope(amp.gain, t, peak, dur);
    osc.connect(amp).connect(bus);
    osc.start(t);
    osc.stop(t + dur + 0.05);
}

function whoosh(from, to, dur, peak, q = 1.2, at = 0) {
    const t = ctx.currentTime + at;
    const src = ctx.createBufferSource();
    const filter = ctx.createBiquadFilter();
    const amp = ctx.createGain();
    src.buffer = noise;
    filter.type = 'bandpass';
    filter.Q.value = q;
    filter.frequency.setValueAtTime(from, t);
    filter.frequency.exponentialRampToValueAtTime(to, t + dur);
    envelope(amp.gain, t, peak, dur);
    src.connect(filter).connect(amp).connect(bus);
    src.start(t, Math.random() * 0.5);
    src.stop(t + dur + 0.05);
}

const sounds = {
    click: () => tone('sine', 620, 420, 0.06, 0.2),
    tick: () => tone('triangle', 1500, 900, 0.035, 0.14),
    open: () => {
        whoosh(260, 3200, 0.5, 0.3);
        tone('sine', 160, 480, 0.42, 0.1);
    },
    close: () => {
        whoosh(2800, 240, 0.42, 0.26);
        tone('sine', 420, 140, 0.36, 0.09);
    },
    // A rev that climbs and settles on a bright ping.
    intro: () => {
        whoosh(200, 2600, 1.0, 0.22, 0.9);
        tone('triangle', 90, 360, 0.9, 0.08);
        tone('sine', 880, 880, 0.5, 0.14, 1.0);
    }
};

export const sfx = {
    get enabled() { return enabled; },

    setEnabled(on) {
        enabled = !!on;
        try { localStorage.setItem(KEY, enabled ? 'on' : 'off'); } catch (e) { /* storage can be blocked */ }
        const c = enabled ? context() : null;
        if (c) c.resume().then(() => sounds.intro()).catch(() => {});
    },

    play(name) {
        if (!enabled || !ctx || ctx.state !== 'running' || !sounds[name]) return;
        const now = performance.now();
        const gap = MIN_GAP_MS[name] || 0;
        if (now - (last[name] || 0) < gap) return;
        last[name] = now;
        sounds[name]();
    }
};

export function initSound() {
    const unlock = () => {
        if (!enabled) return;
        const c = context();
        if (c && c.state !== 'running') c.resume().catch(() => {});
    };
    window.addEventListener('pointerdown', unlock, { passive: true });
    window.addEventListener('keydown', unlock);
    document.addEventListener('click', (event) => {
        const el = event.target.closest && event.target.closest('button, a');
        if (!el || el.matches('#cap-open, #case-close, #btn-sound')) return;
        sfx.play('click');
    });
}
