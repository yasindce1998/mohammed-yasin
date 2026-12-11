// Opening counter: a hatched dome of slash characters fills from the bottom while
// the count climbs toward real boot milestones. The shutters part once the
// vortex is drawing.

const MIN_MS = 1500;
const OPEN_DELAY_MS = 1400;
const COLS = 40;
const ROWS = 11;
const HALF = 16;

const loaderEl = document.getElementById('loader');
const artEl = document.getElementById('loader-art');
const reducedQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

const start = performance.now();
let milestone = 0;
let ready = false;
let shown = 0;
let raf = 0;
let opened = false;

// Deterministic per-cell noise, so the hatching doesn't shimmer between frames.
function noise(x, y) {
    const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
    return s - Math.floor(s);
}

function art(percent) {
    const edge = (1 - percent / 100) * ROWS;
    const cx = (COLS - 1) / 2;
    const label = `/${String(Math.round(percent)).padStart(2, '0')}`;
    const from = Math.round(cx - label.length / 2);
    const lines = [];
    for (let y = 0; y < ROWS; y++) {
        const v = (y + 0.5) / ROWS;
        const half = HALF * Math.sqrt(1 - Math.pow(1 - v, 2));
        const lit = y + 0.5 >= edge;
        let row = '';
        for (let x = 0; x < COLS; x++) {
            const inside = Math.abs(x - cx) <= half;
            row += lit && inside && noise(x, y) < 0.6 + 0.4 * v ? '/' : ' ';
        }
        if (y === ROWS - 1) row = row.slice(0, from) + label + row.slice(from + label.length);
        lines.push(row);
    }
    return lines.join('\n');
}

function frame(now) {
    const elapsed = now - start;
    const floor = reducedQuery.matches ? 0 : (elapsed / MIN_MS) * 99;
    const target = ready ? 100 : Math.min(99, Math.max(milestone, floor));
    shown += (target - shown) * 0.14;
    if (ready && target - shown < 0.5) shown = 100;
    artEl.textContent = art(shown);
    if (ready && shown >= 100 && elapsed >= MIN_MS) return open();
    raf = requestAnimationFrame(frame);
}

function open() {
    if (opened) return;
    opened = true;
    loaderEl.classList.add('is-open');
    window.dispatchEvent(new CustomEvent('portfolio:loader-open'));
    const done = () => { loaderEl.hidden = true; };
    if (reducedQuery.matches) return done();
    setTimeout(done, OPEN_DELAY_MS);
}

export const loader = {
    step(percent) {
        milestone = Math.max(milestone, Math.min(99, percent));
    },
    ready() {
        ready = true;
    }
};

export function initLoader() {
    if (!loaderEl) return;
    raf = requestAnimationFrame(frame);
    const finish = () => { ready = true; };
    window.addEventListener('portfolio:boot-ready', finish);
    window.addEventListener('portfolio:boot-settled', finish);
    window.addEventListener('portfolio:boot-timeout', finish);
}
