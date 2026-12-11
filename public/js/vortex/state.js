export const reducedQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

export const state = {
    reduced: reducedQuery.matches,
    theme: 'dark',
    active: 0,
    targetProgress: 0,
    caseIndex: -1,
    caseOpen: false,
    indexOpen: false,
    dragging: false,
    touching: false
};

reducedQuery.addEventListener('change', (event) => { state.reduced = event.matches; });

export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const damp = (current, target, rate, dt) => current + (target - current) * (1 - Math.exp(-rate * dt));
export const smoothstep = (a, b, x) => {
    const t = clamp((x - a) / (b - a), 0, 1);
    return t * t * (3 - 2 * t);
};
export const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
