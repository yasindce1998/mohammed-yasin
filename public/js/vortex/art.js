import { pad2 } from './data.js';

export const ART_W = 1024;
export const ART_H = 640;
const FONT = '"Anybody", "Arial Narrow", Impact, sans-serif';
const MONO = '"Space Mono", ui-monospace, Menlo, monospace';

function hexToRgb(hex) {
    const n = parseInt(hex.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function mix(a, b, t) {
    const x = hexToRgb(a);
    const y = hexToRgb(b);
    return `rgb(${x.map((v, i) => Math.round(v + (y[i] - v) * t)).join(',')})`;
}

function rgba(hex, a) {
    const [r, g, b] = hexToRgb(hex);
    return `rgba(${r},${g},${b},${a})`;
}

// Small schematic per project, drawn around (0, 0) in a ~260 x 200 box.
function schematic(ctx, id, stroke, fill, alert) {
    ctx.strokeStyle = stroke;
    ctx.fillStyle = fill;
    ctx.lineWidth = 1.6;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const label = (text, x, y, size = 12) => {
        ctx.save();
        ctx.fillStyle = stroke;
        ctx.font = `700 ${size}px ${MONO}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(text, x, y);
        ctx.restore();
    };

    if (id === 'redhands') {
        ctx.beginPath(); ctx.arc(0, 0, 26, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        label('AI', 0, 1, 14);
        for (let i = 0; i < 6; i++) {
            const a = -Math.PI / 2 + (i / 5) * Math.PI * 1.25;
            const x = Math.cos(a) * 115;
            const y = Math.sin(a) * 95;
            ctx.beginPath(); ctx.moveTo(Math.cos(a) * 30, Math.sin(a) * 30); ctx.lineTo(x, y); ctx.stroke();
            ctx.beginPath(); ctx.rect(x - 16, y - 10, 32, 20); ctx.fill(); ctx.stroke();
        }
    } else if (id === 'aegis-shadow') {
        for (const s of [-1, 1]) {
            ctx.save(); ctx.translate(s * 78, 0);
            ctx.beginPath(); ctx.arc(0, 0, 44, 0, Math.PI * 2); ctx.stroke();
            ctx.beginPath(); ctx.arc(0, 0, 22, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            for (let i = 0; i < 8; i++) {
                const a = (i / 8) * Math.PI * 2;
                ctx.beginPath();
                ctx.moveTo(Math.cos(a) * 22, Math.sin(a) * 22);
                ctx.lineTo(Math.cos(a) * 44, Math.sin(a) * 44);
                ctx.stroke();
            }
            ctx.restore();
        }
        ctx.setLineDash([6, 6]);
        ctx.beginPath(); ctx.moveTo(-34, 0); ctx.lineTo(34, 0); ctx.stroke();
        ctx.setLineDash([]);
    } else if (id === 'kubedagger') {
        ctx.strokeRect(-105, -70, 210, 140);
        ctx.strokeRect(-70, -42, 140, 88);
        ctx.strokeRect(-35, -16, 70, 40);
        ctx.save();
        ctx.strokeStyle = alert;
        ctx.fillStyle = alert;
        ctx.lineWidth = 2.4;
        ctx.setLineDash([6, 5]);
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(95, -90); ctx.stroke();
        ctx.setLineDash([]);
        ctx.beginPath(); ctx.arc(95, -90, 6, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
    } else if (id === 'neurontrace') {
        for (let layer = 0; layer < 3; layer++) {
            const lx = -80 + layer * 62;
            for (let n = 0; n < 3 - Math.abs(layer - 1); n++) {
                const ny = (n - 1) * 44 + (layer === 1 ? 0 : 22);
                ctx.beginPath(); ctx.arc(lx, ny, 9, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                if (layer < 2) {
                    for (let m = 0; m < 2; m++) {
                        ctx.beginPath(); ctx.moveTo(lx + 9, ny); ctx.lineTo(lx + 53, (m - 0.5) * 44); ctx.stroke();
                    }
                }
            }
        }
        ctx.save();
        ctx.strokeStyle = alert;
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(58, -85); ctx.lineTo(58, 85); ctx.stroke();
        for (let y = -85; y <= 85; y += 24) {
            ctx.beginPath(); ctx.moveTo(58, y); ctx.lineTo(68, y); ctx.stroke();
        }
        ctx.restore();
    } else if (id === 'barzakh') {
        ['UEFI', 'SHIM', 'GRUB', 'KERNEL'].forEach((s, i) => {
            const x = -110 + i * 74;
            ctx.strokeRect(x - 28, -16, 56, 32);
            label(s, x, 1, 10);
            if (i < 3) {
                ctx.beginPath(); ctx.moveTo(x + 30, 0); ctx.lineTo(x + 44, 0); ctx.stroke();
                ctx.beginPath(); ctx.moveTo(x + 40, -5); ctx.lineTo(x + 46, 0); ctx.lineTo(x + 40, 5); ctx.stroke();
            }
        });
        ctx.save();
        ctx.strokeStyle = alert;
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 4]);
        ctx.beginPath(); ctx.moveTo(-124, 36); ctx.lineTo(124, 36); ctx.stroke();
        ctx.restore();
        ctx.save(); ctx.fillStyle = alert; ctx.font = `700 10px ${MONO}`; ctx.textAlign = 'center';
        ctx.fillText('TRUST BOUNDARY', 0, 54);
        ctx.restore();
    } else if (id === 'warmor') {
        ctx.save(); ctx.translate(-72, 0);
        for (let i = 0; i < 6; i++) {
            const a = (i / 6) * Math.PI * 2;
            const x = Math.cos(a) * 42;
            const y = Math.sin(a) * 42;
            ctx.beginPath(); ctx.arc(x, y, 11, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            const a2 = ((i + 1) / 6) * Math.PI * 2;
            ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(Math.cos(a2) * 42, Math.sin(a2) * 42); ctx.stroke();
        }
        label('eBPF', 0, 0, 11);
        ctx.restore();
        ctx.save(); ctx.translate(72, 0);
        ctx.beginPath();
        for (let i = 0; i < 6; i++) {
            const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
            const x = Math.cos(a) * 40;
            const y = Math.sin(a) * 40;
            if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.closePath(); ctx.fill(); ctx.stroke();
        label('WASM', 0, 0, 11);
        ctx.restore();
        for (let i = 0; i < 3; i++) {
            const y = -18 + i * 18;
            ctx.beginPath(); ctx.moveTo(-26, y); ctx.lineTo(26, y); ctx.stroke();
            ctx.beginPath(); ctx.arc(-2 + i * 4, y, 3, 0, Math.PI * 2); ctx.fillStyle = stroke; ctx.fill();
        }
    } else {
        for (let r = 30; r <= 120; r += 30) {
            ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();
        }
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, 120, -0.55, 0.1); ctx.closePath(); ctx.fill();
        ctx.beginPath(); ctx.moveTo(-10, 34); ctx.lineTo(0, -18); ctx.lineTo(10, 34); ctx.closePath(); ctx.stroke();
        ctx.save();
        ctx.strokeStyle = alert; ctx.fillStyle = alert;
        ctx.beginPath(); ctx.arc(-72, -54, 6, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(-72, -54, 15, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
    }
}

function grid(ctx, x, y, w, h, color, step = 32) {
    ctx.save();
    ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
    ctx.strokeStyle = color;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let gx = x; gx <= x + w; gx += step) { ctx.moveTo(gx, y); ctx.lineTo(gx, y + h); }
    for (let gy = y; gy <= y + h; gy += step) { ctx.moveTo(x, gy); ctx.lineTo(x + w, gy); }
    ctx.stroke();
    ctx.restore();
}

function fitText(ctx, text, maxWidth, size, weight, stretch) {
    let s = size;
    do {
        ctx.font = `${weight} ${s}px ${FONT}`;
        if (stretch && 'fontStretch' in ctx) ctx.fontStretch = stretch;
        s -= 2;
    } while (ctx.measureText(text).width > maxWidth && s > 20);
    return s + 2;
}

function label(ctx, text, x, y, color, align = 'left', size = 15) {
    ctx.font = `700 ${size}px ${MONO}`;
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.textBaseline = 'alphabetic';
    ctx.fontStretch = 'normal';
    ctx.letterSpacing = '2px';
    ctx.fillText(text, x, y);
    ctx.letterSpacing = '0px';
}

function title(ctx, card, x, baseline, maxWidth, color) {
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = color;
    const text = card.title.toUpperCase();
    ctx.fontStretch = 'ultra-condensed';
    const size = fitText(ctx, text, maxWidth, 118, 850, 'ultra-condensed');
    ctx.fillText(text, x, baseline);
    ctx.fontStretch = 'normal';
    return size;
}

function tagLine(ctx, card, x, y, color, maxWidth) {
    ctx.font = `700 15px ${MONO}`;
    ctx.fillStyle = color;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    let text = card.tags.slice(0, 4).join(' · ').toUpperCase();
    while (ctx.measureText(text).width > maxWidth && text.includes(' · ')) {
        text = text.slice(0, text.lastIndexOf(' · '));
    }
    ctx.fillText(text, x, y);
}

export function drawCard(canvas, card) {
    canvas.width = ART_W;
    canvas.height = ART_H;
    const ctx = canvas.getContext('2d');
    const W = ART_W;
    const H = ART_H;
    const base = card.color;
    const ink = card.ink;
    const dark = mix(base, '#000000', 0.78);
    const alert = card.layout === 'full' ? '#ff5b6e' : ink;

    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, W, H);

    const artBox = card.layout === 'side'
        ? { x: Math.round(W * 0.42), y: 0, w: Math.round(W * 0.58), h: H }
        : card.layout === 'band'
            ? { x: 0, y: 0, w: W, h: Math.round(H * 0.6) }
            : { x: 0, y: 0, w: W, h: H };

    // Art field: a dark stage tinted with the project colour.
    const g = ctx.createRadialGradient(
        artBox.x + artBox.w * 0.6, artBox.y + artBox.h * 0.45, 20,
        artBox.x + artBox.w * 0.6, artBox.y + artBox.h * 0.45, Math.max(artBox.w, artBox.h) * 0.8
    );
    g.addColorStop(0, mix(base, '#000000', 0.45));
    g.addColorStop(1, dark);
    ctx.fillStyle = g;
    ctx.fillRect(artBox.x, artBox.y, artBox.w, artBox.h);
    grid(ctx, artBox.x, artBox.y, artBox.w, artBox.h, rgba('#ffffff', 0.05));

    // Giant ghost number
    ctx.save();
    ctx.beginPath(); ctx.rect(artBox.x, artBox.y, artBox.w, artBox.h); ctx.clip();
    ctx.font = `900 ${Math.round(artBox.h * 0.9)}px ${FONT}`;
    ctx.fontStretch = 'condensed';
    ctx.fillStyle = rgba('#ffffff', 0.05);
    ctx.textAlign = 'right';
    ctx.textBaseline = 'top';
    ctx.fillText(pad2(card.index + 1), artBox.x + artBox.w - 18, artBox.y - 24);
    ctx.restore();

    // Schematic
    const scale = Math.min(artBox.w / 300, artBox.h / 230) * (card.layout === 'full' ? 1.25 : 1.02);
    ctx.save();
    const cx = artBox.x + artBox.w * (card.layout === 'full' ? 0.68 : 0.5);
    const cy = artBox.y + artBox.h * (card.layout === 'full' ? 0.42 : 0.5);
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);
    schematic(ctx, card.id, rgba(card.accent, 0.95), rgba(card.accent, 0.12), '#ff5b6e');
    ctx.restore();

    ctx.fillStyle = 'rgba(0,0,0,0.12)';
    for (let y = artBox.y; y < artBox.y + artBox.h; y += 4) ctx.fillRect(artBox.x, y, artBox.w, 1.5);

    // Corner crosshairs on the art field
    ctx.strokeStyle = rgba('#ffffff', 0.35);
    ctx.lineWidth = 1.5;
    const m = 22;
    const cl = 14;
    const { x, y, w, h } = artBox;
    [[x + m, y + m, 1, 1], [x + w - m, y + m, -1, 1], [x + m, y + h - m, 1, -1], [x + w - m, y + h - m, -1, -1]].forEach(([px, py, sx, sy]) => {
        if ((card.layout === 'band' && sy === -1) || (card.layout === 'side' && sx === 1)) return;
        ctx.beginPath(); ctx.moveTo(px, py + sy * cl); ctx.lineTo(px, py); ctx.lineTo(px + sx * cl, py); ctx.stroke();
    });

    // Typography per layout
    if (card.layout === 'band') {
        const top = artBox.h;
        ctx.fillStyle = base;
        ctx.fillRect(0, top, W, H - top);
        label(ctx, `${pad2(card.index + 1)} // ${card.category}`, 44, top + 40, ink);
        label(ctx, `${card.year} · ${card.status}`, W - 44, top + 40, rgba(ink, 0.78), 'right', 13);
        title(ctx, card, 44, H - 66, W - 88, ink);
        tagLine(ctx, card, 46, H - 28, rgba(ink, 0.82), W - 92);
    } else if (card.layout === 'side') {
        ctx.fillStyle = base;
        ctx.fillRect(0, 0, artBox.x, H);
        label(ctx, `${pad2(card.index + 1)} // ${card.category}`, 40, 64, ink);
        label(ctx, `${card.year}`, 40, 92, rgba(ink, 0.78), 'left', 13);
        const lines = card.lines;
        ctx.fillStyle = ink;
        ctx.textAlign = 'left';
        ctx.fontStretch = 'condensed';
        const maxW = artBox.x - 80;
        const size = Math.min(...lines.map((l) => fitText(ctx, l.toUpperCase(), maxW, 74, 850, 'condensed')));
        ctx.font = `850 ${size}px ${FONT}`;
        ctx.fontStretch = 'condensed';
        lines.forEach((l, i) => ctx.fillText(l.toUpperCase(), 40, 250 + i * size * 1.02));
        ctx.fontStretch = 'normal';
        title(ctx, card, 40, H - 72, maxW, ink);
        tagLine(ctx, card, 42, H - 34, rgba(ink, 0.82), maxW);
    } else {
        const shade = ctx.createLinearGradient(0, H * 0.4, 0, H);
        shade.addColorStop(0, 'rgba(0,0,0,0)');
        shade.addColorStop(1, 'rgba(0,0,0,0.78)');
        ctx.fillStyle = shade;
        ctx.fillRect(0, 0, W, H);
        label(ctx, `${pad2(card.index + 1)} // ${card.category}`, 44, 62, ink);
        label(ctx, `${card.year} · ${card.status}`, W - 44, 62, rgba(ink, 0.7), 'right', 13);
        title(ctx, card, 44, H - 70, W - 88, '#ffffff');
        tagLine(ctx, card, 46, H - 32, rgba(ink, 0.85), W - 92);
    }
    return canvas;
}
