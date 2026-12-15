// Discoverability hints: a one-shot scroll cue under the meter, a label per
// meter tick, and a first-visit nudge on the sound toggle.

const SCROLL_KEY = 'rw-scroll-hint';
const SOUND_KEY = 'rw-sound-hint';
const SHOW_DELAY_MS = 900;
const SOUND_HINT_MS = 6000;

function read(storage, key) {
    try { return storage.getItem(key); } catch (e) { return null; }
}

function write(storage, key, value) {
    try { storage.setItem(key, value); } catch (e) { /* storage can be blocked */ }
}

export function labelTicks(meter, cards) {
    meter.querySelectorAll('.tick').forEach((tick, i) => {
        const card = cards[i];
        if (card) tick.dataset.label = `${String(i + 1).padStart(2, '0')} ${card.title}`;
    });
}

function scrollHint(meter, state) {
    if (read(sessionStorage, SCROLL_KEY) || window.scrollY > 4 || state.caseOpen) return;
    const hint = document.createElement('div');
    hint.className = 'scroll-hint';
    hint.setAttribute('aria-hidden', 'true');
    const text = document.createElement('span');
    text.textContent = 'Scroll or drag';
    hint.append(text, document.createElement('i'));
    meter.appendChild(hint);

    const startY = window.scrollY;
    const events = ['wheel', 'touchstart', 'pointerdown', 'keydown'];
    let timer = 0;
    const dismiss = () => {
        clearTimeout(timer);
        events.forEach((name) => window.removeEventListener(name, dismiss));
        window.removeEventListener('scroll', onScroll);
        write(sessionStorage, SCROLL_KEY, '1');
        hint.classList.remove('on');
        setTimeout(() => hint.remove(), 600);
    };
    const onScroll = () => { if (Math.abs(window.scrollY - startY) > 2) dismiss(); };
    events.forEach((name) => window.addEventListener(name, dismiss, { passive: true }));
    window.addEventListener('scroll', onScroll, { passive: true });
    timer = setTimeout(() => requestAnimationFrame(() => hint.classList.add('on')), SHOW_DELAY_MS);
}

function soundHint(button) {
    if (read(localStorage, SOUND_KEY)) return;
    write(localStorage, SOUND_KEY, '1');
    button.classList.add('sound-hint');
    const stop = () => {
        clearTimeout(timer);
        button.classList.remove('sound-hint');
        ['click', 'pointerenter', 'focus'].forEach((name) => button.removeEventListener(name, stop));
    };
    const timer = setTimeout(stop, SOUND_HINT_MS);
    ['click', 'pointerenter', 'focus'].forEach((name) => button.addEventListener(name, stop));
}

export function initHints({ meter, sound, cards, state }) {
    labelTicks(meter, cards);
    window.addEventListener('portfolio:loader-open', () => {
        scrollHint(meter, state);
        soundHint(sound);
    }, { once: true });
}
