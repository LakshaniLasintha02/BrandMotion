// =====================================================
// BrandMotion
// Branded animated posts, banners and stories.
// Everything is drawn on an HTML canvas as a pure function
// of time, so the preview, GIF, video and PNG always match.
// =====================================================


// ===================================
// 1. SMALL HELPERS
// ===================================

const $ = id => document.getElementById(id);

const clamp = (v, a, b) => Math.min(Math.max(v, a), b);

const frac = v => v - Math.floor(v);

// Seeded random so shapes are identical on every frame
function rnd(i, salt = 0) {
    return frac(Math.sin(i * 127.1 + salt * 311.7) * 43758.5453);
}

const ease = {
    out: t => 1 - Math.pow(1 - t, 3),
    back: t => {
        const c1 = 1.70158, c3 = c1 + 1;
        return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
    }
};

// Progress (0..1) of an animation that starts at `start` and lasts `dur`
const seg = (p, start, dur) => clamp((p - start) / dur, 0, 1);


// ===================================
// 2. COLOR HELPERS
// ===================================

function hex2rgb(hex) {

    let h = hex.replace("#", "");

    if (h.length === 3) h = h.split("").map(c => c + c).join("");

    const n = parseInt(h, 16);

    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];

}

function rgb2hex(r, g, b) {

    return "#" + [r, g, b]
        .map(v => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, "0"))
        .join("");

}

// Blend color a toward color b (t = 0..1)
function mix(a, b, t) {

    const A = hex2rgb(a), B = hex2rgb(b);

    return rgb2hex(
        A[0] + (B[0] - A[0]) * t,
        A[1] + (B[1] - A[1]) * t,
        A[2] + (B[2] - A[2]) * t
    );

}

function luminance(hex) {

    const [r, g, b] = hex2rgb(hex).map(v => {
        v /= 255;
        return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    });

    return 0.2126 * r + 0.7152 * g + 0.0722 * b;

}

// Readable text color on top of a background color
function contrast(hex) {
    return luminance(hex) > 0.45 ? "#111827" : "#ffffff";
}

function rgba(hex, alpha) {
    const [r, g, b] = hex2rgb(hex);
    return `rgba(${r},${g},${b},${alpha})`;
}

// Colors used by every part of the design, based on the chosen "look"
function palette(st) {

    const P = st.primary, A = st.accent;

    if (st.look === "light") {

        return {
            bgA: "#ffffff", bgB: mix(P, "#ffffff", 0.9),
            text: "#14162b", muted: "#4b516b",
            accent: P, accentText: contrast(P),
            deco: P, decoAlpha: 0.1
        };

    }

    if (st.look === "dark") {

        return {
            bgA: "#0b0e1a", bgB: mix(P, "#0b0e1a", 0.7),
            text: "#ffffff", muted: "rgba(255,255,255,0.75)",
            accent: A, accentText: contrast(A),
            deco: "#ffffff", decoAlpha: 0.07
        };

    }

    const text = contrast(P);

    return {
        bgA: P, bgB: mix(P, "#000000", 0.42),
        text: text,
        muted: text === "#ffffff" ? "rgba(255,255,255,0.82)" : "rgba(17,24,39,0.75)",
        accent: A, accentText: contrast(A),
        deco: text, decoAlpha: 0.09
    };

}


// ===================================
// 3. FORMATS & TEMPLATES
// ===================================

// w/h = preview size, ew/eh = full size used for the PNG download
const FORMATS = {
    "li-post":      { label: "LinkedIn / Instagram post (1:1)",   w: 720,  h: 720, ew: 1080, eh: 1080 },
    "li-landscape": { label: "LinkedIn link post (1.91:1)",       w: 840,  h: 440, ew: 1200, eh: 628 },
    "li-banner":    { label: "LinkedIn banner (4:1)",             w: 1000, h: 250, ew: 1584, eh: 396 },
    "story":        { label: "Story / Reel / TikTok (9:16)",      w: 450,  h: 800, ew: 1080, eh: 1920 },
    "yt":           { label: "YouTube thumbnail (16:9)",          w: 800,  h: 450, ew: 1280, eh: 720 }
};

// badge: which shape the "Badge text" appears in (null = no badge)
const TEMPLATES = {

    promo: {
        name: "Promo Offer", badge: "burst", decor: "none",
        example: {
            eyebrow: "Weekend special",
            headline: "Fresh bread. Fair prices.",
            sub: "Enjoy 20% off all pastries this Saturday and Sunday.",
            highlight: "20% OFF",
            cta: "Order now",
            footer: "sunrisebakery.com"
        }
    },

    announcement: {
        name: "Announcement", badge: null, decor: "bar",
        example: {
            eyebrow: "Big news",
            headline: "We're opening our second branch!",
            sub: "Find us on Galle Road, Colombo, from 1 July.",
            highlight: "",
            cta: "Get directions",
            footer: "sunrisebakery.com"
        }
    },

    quote: {
        name: "Quote", badge: null, decor: "quote", quote: true,
        example: {
            eyebrow: "",
            headline: "The best sourdough in town. I'm here every Saturday!",
            sub: "Nadeesha P., regular customer",
            highlight: "",
            cta: "",
            footer: "sunrisebakery.com"
        }
    },

    product: {
        name: "Product Launch", badge: "ring", decor: "glow",
        example: {
            eyebrow: "New",
            headline: "Meet our Seeded Sourdough",
            sub: "Baked slowly with whole grains, seeds and plenty of love.",
            highlight: "$6",
            cta: "Shop now",
            footer: "sunrisebakery.com"
        }
    },

    event: {
        name: "Event Invite", badge: "date", decor: "none",
        example: {
            eyebrow: "You're invited",
            headline: "Sourdough Baking Workshop",
            sub: "A hands-on class for beginners. Colombo, 6 PM.",
            highlight: "14 JUN",
            cta: "Reserve your seat",
            footer: "sunrisebakery.com"
        }
    },

    testimonial: {
        name: "Testimonial", badge: null, decor: "none", quote: true, stars: true,
        example: {
            eyebrow: "",
            headline: "Warm, fresh and always on time. Our whole office loves it.",
            sub: "Kasun R., Office Manager",
            highlight: "",
            cta: "",
            footer: "sunrisebakery.com"
        }
    },

    hiring: {
        name: "We're Hiring", badge: null, decor: "slash",
        example: {
            eyebrow: "We're hiring",
            headline: "Join our baking team",
            sub: "Pastry Chef · Full-time · Colombo",
            highlight: "",
            cta: "Apply today",
            footer: "careers@sunrisebakery.com"
        }
    }

};

const SWATCHES = [
    { name: "Navy & Amber",  primary: "#1e3a8a", accent: "#f59e0b" },
    { name: "Forest & Lime", primary: "#14532d", accent: "#a3e635" },
    { name: "Berry & Pink",  primary: "#831843", accent: "#fb7185" },
    { name: "Teal & Coral",  primary: "#0f766e", accent: "#fb923c" },
    { name: "Charcoal & Sky", primary: "#1f2937", accent: "#38bdf8" },
    { name: "Violet & Gold", primary: "#4c1d95", accent: "#fbbf24" }
];

const GIF_LIB_URL =
    "https://cdnjs.cloudflare.com/ajax/libs/gif.js/0.2.0/gif.js";

const GIF_WORKER_URL =
    "https://cdnjs.cloudflare.com/ajax/libs/gif.js/0.2.0/gif.worker.js";

const HOLD_PROGRESS = 0.75;   // moment used for still images (everything visible)


// ===================================
// 4. ELEMENTS & STATE
// ===================================

const canvas = $("animationCanvas");
const ctxMain = canvas.getContext("2d");

const templateSelect = $("templateSelect");
const useExampleBtn = $("useExampleBtn");

const fields = {
    eyebrow: $("eyebrowInput"),
    headline: $("headlineInput"),
    sub: $("subInput"),
    highlight: $("highlightInput"),
    cta: $("ctaInput"),
    footer: $("footerInput")
};

const nameInput = $("nameInput");
const logoInput = $("logoInput");
const primaryColor = $("primaryColor");
const accentColor = $("accentColor");
const fontSelect = $("fontSelect");
const lookSelect = $("lookSelect");
const formatSelect = $("formatSelect");
const bgSelect = $("bgSelect");
const bgInput = $("bgInput");
const bgPhotoGroup = $("bgPhotoGroup");
const durationSelect = $("durationSelect");
const fadeCheck = $("fadeCheck");

const playBtn = $("playBtn");
const pauseBtn = $("pauseBtn");
const gifBtn = $("gifBtn");
const mp4Btn = $("mp4Btn");
const pngBtn = $("pngBtn");
const statusMessage = $("statusMessage");

let logoImg = null;
let bgImg = null;

let contentEdited = false;   // true once the user types their own text

let state = null;

let playing = false;
let elapsed = 0;
let lastTs = 0;
let rafId = 0;

let busy = false;


function getState() {

    return {
        tpl: templateSelect.value,
        eyebrow: fields.eyebrow.value,
        headline: fields.headline.value,
        sub: fields.sub.value,
        highlight: fields.highlight.value,
        cta: fields.cta.value,
        footer: fields.footer.value,
        name: nameInput.value.trim(),
        primary: primaryColor.value,
        accent: accentColor.value,
        font: fontSelect.value,
        look: lookSelect.value,
        format: formatSelect.value,
        bg: bgSelect.value,
        duration: Number(durationSelect.value),
        fade: fadeCheck.checked,
        logoImg: logoImg,
        bgImg: bgImg
    };

}

function loadExample() {

    const ex = TEMPLATES[templateSelect.value].example;

    Object.keys(fields).forEach(key => {
        fields[key].value = ex[key];
    });

    contentEdited = false;

}


// ===================================
// 5. TEXT HELPERS
// ===================================

let g = ctxMain;   // the context currently being drawn on

function wrapLines(text, maxW) {

    const lines = [];

    text.split("\n").forEach(paragraph => {

        let line = "";

        paragraph.split(/\s+/).filter(Boolean).forEach(word => {

            const test = line ? line + " " + word : word;

            if (g.measureText(test).width > maxW && line) {
                lines.push(line);
                line = word;
            } else {
                line = test;
            }

        });

        lines.push(line);

    });

    return lines;

}

// Find the biggest font size (<= maxSize) at which the text fits the box
function fitText(text, maxW, maxH, maxSize, weight, fam, lh = 1.15) {

    let size = Math.max(maxSize, 8);

    for (let i = 0; i < 40; i++) {

        g.font = `${weight} ${size}px ${fam}`;

        const lines = wrapLines(text, maxW);

        const widest = Math.max(...lines.map(l => g.measureText(l).width));

        if ((lines.length * size * lh <= maxH && widest <= maxW) || size <= 8) {
            return { lines, size, lh, weight, h: lines.length * size * lh };
        }

        size *= 0.94;

    }

    g.font = `${weight} 8px ${fam}`;

    return { lines: wrapLines(text, maxW), size: 8, lh, weight, h: 8 * lh };

}

function drawLines(fit, x, y, fam, color) {

    g.font = `${fit.weight} ${fit.size}px ${fam}`;

    g.fillStyle = color;

    g.textAlign = "left";

    g.textBaseline = "top";

    fit.lines.forEach((line, i) => {
        g.fillText(line, x, y + i * fit.size * fit.lh);
    });

}

function roundRect(x, y, w, h, r) {

    r = Math.min(r, w / 2, h / 2);

    g.beginPath();
    g.moveTo(x + r, y);
    g.arcTo(x + w, y, x + w, y + h, r);
    g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r);
    g.arcTo(x, y, x + w, y, r);
    g.closePath();

}


// ===================================
// 6. LAYOUT (one design, five formats)
// ===================================

function getLayout(W, H, st, meta) {

    const B = Math.sqrt(W * H);          // size unit that works for every shape
    const m = B * 0.07;                  // outer margin
    const aspect = W / H;

    const hasBadge = !!(meta.badge && st.highlight.trim());

    const cls = aspect > 2.6 ? "wide" : aspect > 1.25 ? "land" : "tall";

    const L = { W, H, B, m, cls, hasBadge, badge: null };

    if (cls === "tall") {

        const logoH = B * 0.075;

        const r = B * (W < H * 0.8 ? 0.17 : 0.15);

        L.logo = { x: m, y: m, h: logoH, stacked: false };

        if (hasBadge) {
            L.badge = { cx: W - m - r, cy: m + r, r: r };
        }

        const top = hasBadge ? m + r * 2 + B * 0.03 : m + logoH + B * 0.05;

        const bottom = H - m - B * 0.05;

        L.box = { x: m, y: top, w: W - m * 2, h: bottom - top };

        L.footer = { x: m, y: H - m - B * 0.026, size: B * 0.026 };

    } else if (cls === "land") {

        const logoH = B * 0.08;

        L.logo = { x: m, y: m, h: logoH, stacked: false };

        const r = Math.min(H * 0.27, W * 0.16);

        if (hasBadge) {
            L.badge = { cx: W - m - r - W * 0.02, cy: H * 0.52, r: r };
        }

        const right = hasBadge ? L.badge.cx - r - W * 0.04 : W - m;

        const top = m + logoH + B * 0.03;

        const bottom = H - m - B * 0.04;

        L.box = { x: m, y: top, w: right - m, h: bottom - top };

        L.footer = { x: m, y: H - m - B * 0.024, size: B * 0.024 };

    } else {

        // Wide banner: logo on the left, message in the middle, badge on the right
        const logoH = H * 0.4;

        L.logo = { x: m, y: H / 2 - logoH * 0.62, h: logoH, stacked: true, maxW: W * 0.2 };

        const r = H * 0.36;

        if (hasBadge) {
            L.badge = { cx: W - m - r - W * 0.015, cy: H / 2, r: r };
        }

        const left = W * 0.27;

        let right = hasBadge ? L.badge.cx - r - W * 0.03 : W - m;

        if (!hasBadge && st.cta.trim()) {

            const size = Math.max(H * 0.1, 10);

            g.font = `bold ${size}px ${st.font}`;

            const ctaW = g.measureText(st.cta.trim() + "  \u2192").width + size * 2.4;

            right = W - m - ctaW - W * 0.03;

        }

        L.box = { x: left, y: H * 0.1, w: right - left, h: H * 0.8 };

        L.footer = null;

    }

    return L;

}


// ===================================
// 7. BACKGROUNDS
// ===================================

function drawBackground(W, H, st, pal, p, B) {

    const grad = g.createLinearGradient(0, 0, W, H);

    grad.addColorStop(0, pal.bgA);
    grad.addColorStop(1, pal.bgB);

    g.fillStyle = grad;
    g.fillRect(0, 0, W, H);

    let style = st.bg;

    if (style === "photo" && !st.bgImg) style = "shapes";

    if (style === "photo") {

        const img = st.bgImg;

        const zoom = 1 + 0.07 * (1 - Math.cos(p * Math.PI * 2)) / 2;

        const cover = Math.max(W / img.width, H / img.height) * zoom;

        g.drawImage(img, W / 2 - img.width * cover / 2, H / 2 - img.height * cover / 2,
                    img.width * cover, img.height * cover);

        const overlay = g.createLinearGradient(0, 0, W, H);

        const o1 = st.look === "light" ? "#ffffff" : pal.bgA;
        const o2 = st.look === "light" ? "#ffffff" : pal.bgB;

        overlay.addColorStop(0, rgba(o1, st.look === "light" ? 0.82 : 0.78));
        overlay.addColorStop(1, rgba(o2, st.look === "light" ? 0.6 : 0.6));

        g.fillStyle = overlay;
        g.fillRect(0, 0, W, H);

    } else if (style === "waves") {

        for (let k = 0; k < 3; k++) {

            g.fillStyle = rgba(pal.deco, pal.decoAlpha * (0.8 + k * 0.5));

            g.beginPath();
            g.moveTo(0, H);

            for (let x = 0; x <= W; x += 8) {

                const y = H * (0.72 + k * 0.08)
                    + Math.sin(x / (B * 0.22) + (p + k / 3) * Math.PI * 2 * (k + 1)) * B * 0.025;

                g.lineTo(x, y);

            }

            g.lineTo(W, H);
            g.closePath();
            g.fill();

        }

    } else if (style === "shapes") {

        for (let i = 0; i < 7; i++) {

            const a = (p + i / 7) * Math.PI * 2;

            const x = rnd(i) * W + Math.sin(a) * B * 0.03;
            const y = rnd(i, 1) * H + Math.cos(a) * B * 0.03;
            const r = B * (0.06 + rnd(i, 2) * 0.16);

            g.fillStyle = rgba(pal.deco, pal.decoAlpha * (0.7 + rnd(i, 3)));

            g.beginPath();
            g.arc(x, y, r, 0, Math.PI * 2);
            g.fill();

            if (i % 3 === 0) {

                g.strokeStyle = rgba(pal.deco, pal.decoAlpha * 1.6);
                g.lineWidth = B * 0.004;

                g.beginPath();
                g.arc(x, y, r * 1.35, 0, Math.PI * 2);
                g.stroke();

            }

        }

    } else if (style === "stripes") {

        const spacing = B * 0.09;

        g.strokeStyle = rgba(pal.deco, pal.decoAlpha * 0.9);
        g.lineWidth = spacing * 0.35;

        const offset = p * spacing;     // one spacing per loop = seamless

        for (let x = -H; x < W + H; x += spacing) {

            g.beginPath();
            g.moveTo(x + offset, H);
            g.lineTo(x + offset + H, 0);
            g.stroke();

        }

    }

}


// ===================================
// 8. DECORATION, LOGO, BADGE
// ===================================

function drawDecor(st, pal, meta, L, stackTop, stackH, p, ex) {

    const { W, H, B } = L;

    const a = ease.out(seg(p, 0, 0.3)) * ex;

    if (a <= 0) return;

    g.save();

    if (meta.decor === "bar") {

        g.globalAlpha = a;
        g.fillStyle = pal.accent;

        const x = L.box.x - B * 0.035;

        roundRect(x, stackTop, B * 0.012, stackH * ease.out(seg(p, 0.05, 0.3)), B * 0.006);

        g.fill();

    } else if (meta.decor === "quote" && L.cls !== "wide") {

        g.globalAlpha = 0.4 * a;
        g.fillStyle = pal.accent;
        g.font = `bold ${B * 0.3}px Georgia, serif`;
        g.textAlign = "left";
        g.textBaseline = "alphabetic";

        g.fillText("“", L.box.x - B * 0.01, stackTop + B * 0.16);

    } else if (meta.decor === "glow") {

        const cx = L.badge ? L.badge.cx : W * 0.78;
        const cy = L.badge ? L.badge.cy : H * 0.3;

        const glow = g.createRadialGradient(cx, cy, 0, cx, cy, B * 0.55);

        glow.addColorStop(0, rgba(pal.accent, 0.4));
        glow.addColorStop(1, rgba(pal.accent, 0));

        g.globalAlpha = a;
        g.fillStyle = glow;
        g.fillRect(0, 0, W, H);

    } else if (meta.decor === "slash" && L.cls !== "wide") {

        const slide = (1 - ease.out(seg(p, 0, 0.35))) * W * 0.3;

        g.globalAlpha = ex;
        g.translate(slide, 0);

        const band = W * 0.05;

        const x0 = W * 0.82, y0 = H;

        g.fillStyle = rgba(pal.accent, 0.95);

        g.beginPath();
        g.moveTo(x0, y0);
        g.lineTo(x0 + band, y0);
        g.lineTo(W + band, H * 0.58);
        g.lineTo(W, H * 0.58);
        g.closePath();
        g.fill();

        g.fillStyle = rgba(pal.accent, 0.35);

        g.beginPath();
        g.moveTo(x0 - band * 2.2, y0);
        g.lineTo(x0 - band * 1.2, y0);
        g.lineTo(W - band * 0.2, H * 0.58);
        g.lineTo(W - band * 1.2, H * 0.58);
        g.closePath();
        g.fill();

    }

    g.restore();

}

function drawLogo(st, pal, L, fam, p, ex) {

    const a = ease.out(seg(p, 0, 0.15));

    if (a <= 0) return;

    const { B } = L;

    const lg = L.logo;

    const name = st.name;

    g.save();

    g.globalAlpha = a * ex;

    g.translate(0, (1 - a) * -B * 0.03);

    // ---- mark (uploaded logo or monogram) ----
    let markW = lg.h;

    if (st.logoImg) {

        const ratio = st.logoImg.width / st.logoImg.height;

        markW = Math.min(lg.h * ratio, lg.stacked ? lg.maxW : lg.h * 3);

        const markH = markW / ratio;

        g.drawImage(st.logoImg, lg.x, lg.y + (lg.h - markH) / 2, markW, markH);

    } else if (name) {

        g.fillStyle = pal.accent;

        g.beginPath();
        g.arc(lg.x + lg.h / 2, lg.y + lg.h / 2, lg.h / 2, 0, Math.PI * 2);
        g.fill();

        g.fillStyle = pal.accentText;
        g.font = `bold ${lg.h * 0.52}px ${fam}`;
        g.textAlign = "center";
        g.textBaseline = "middle";

        g.fillText(name.charAt(0).toUpperCase(), lg.x + lg.h / 2, lg.y + lg.h / 2 + lg.h * 0.03);

    }

    // ---- name ----
    if (name) {

        g.fillStyle = pal.text;
        g.textBaseline = "middle";

        if (lg.stacked) {

            const size = Math.max(lg.h * 0.26, 10);

            g.font = `bold ${size}px ${fam}`;
            g.textAlign = "left";

            g.fillText(name, lg.x, lg.y + lg.h + size * 0.9, lg.maxW);

        } else {

            const size = lg.h * 0.46;

            const x = lg.x + markW + lg.h * 0.3;

            const limit = (L.badge && L.cls === "tall")
                ? L.badge.cx - L.badge.r - B * 0.02
                : L.W - L.m;

            g.font = `bold ${size}px ${fam}`;
            g.textAlign = "left";

            g.fillText(name, x, lg.y + lg.h / 2, Math.max(limit - x, 20));

        }

    }

    g.restore();

}

function drawBadge(st, pal, meta, L, fam, p, ex) {

    const b = L.badge;

    if (!b) return;

    const a = seg(p, 0.1, 0.3);

    if (a <= 0) return;

    const pop = ease.back(a);

    const text = st.highlight.trim();

    g.save();

    g.globalAlpha = clamp(a * 3, 0, 1) * ex;

    g.translate(b.cx, b.cy);

    g.scale(pop, pop);

    const r = b.r;

    if (meta.badge === "burst") {

        // 14-point starburst; rotating by one point per loop is seamless
        g.save();

        g.rotate(-0.1 + p * Math.PI * 2 / 14);

        g.fillStyle = pal.accent;

        g.beginPath();

        for (let i = 0; i < 28; i++) {

            const ang = (i / 28) * Math.PI * 2;

            const rad = i % 2 === 0 ? r : r * 0.86;

            const x = Math.cos(ang) * rad, y = Math.sin(ang) * rad;

            i ? g.lineTo(x, y) : g.moveTo(x, y);

        }

        g.closePath();
        g.fill();
        g.restore();

        const words = text.split(/\s+/);

        const label = words.length <= 3 ? words.join("\n") : text;

        const fit = fitText(label, r * 1.3, r * 1.1, r * 0.62, "bold", fam, 1.0);

        g.save();
        g.fillStyle = pal.accentText;
        g.font = `bold ${fit.size}px ${fam}`;
        g.textAlign = "center";
        g.textBaseline = "top";
        fit.lines.forEach((line, i) => g.fillText(line, 0, -fit.h / 2 + i * fit.size * fit.lh));
        g.restore();

    } else if (meta.badge === "ring") {

        g.fillStyle = pal.accent;

        g.beginPath();
        g.arc(0, 0, r * 0.9, 0, Math.PI * 2);
        g.fill();

        g.save();

        g.rotate(p * Math.PI * 2);

        g.strokeStyle = pal.accent;
        g.lineWidth = r * 0.05;
        g.setLineDash([r * 0.12, r * 0.1]);

        g.beginPath();
        g.arc(0, 0, r, 0, Math.PI * 2);
        g.stroke();

        g.restore();

        const fit = fitText(text, r * 1.2, r * 0.9, r * 0.7, "bold", fam, 1.0);

        g.fillStyle = pal.accentText;
        g.font = `bold ${fit.size}px ${fam}`;
        g.textAlign = "center";
        g.textBaseline = "top";

        fit.lines.forEach((line, i) => g.fillText(line, 0, -fit.h / 2 + i * fit.size * fit.lh));

    } else if (meta.badge === "date") {

        const w = r * 1.55, h = r * 1.7;

        g.shadowColor = "rgba(0,0,0,0.25)";
        g.shadowBlur = r * 0.2;
        g.shadowOffsetY = r * 0.06;

        g.fillStyle = "#ffffff";

        roundRect(-w / 2, -h / 2, w, h, r * 0.18);
        g.fill();

        g.shadowColor = "transparent";

        g.save();

        roundRect(-w / 2, -h / 2, w, h, r * 0.18);
        g.clip();

        g.fillStyle = pal.accent;
        g.fillRect(-w / 2, -h / 2, w, h * 0.36);

        g.restore();

        const parts = text.split(/\s+/);

        const day = parts[0];

        const month = parts.slice(1).join(" ") || "";

        g.textAlign = "center";
        g.textBaseline = "middle";

        g.fillStyle = pal.accentText;
        g.font = `bold ${r * 0.3}px ${fam}`;

        g.fillText(month.toUpperCase(), 0, -h / 2 + h * 0.18, w * 0.85);

        g.fillStyle = "#111827";

        const dayFit = fitText(day, w * 0.8, h * 0.5, r * 0.85, "bold", fam, 1.0);

        g.font = `bold ${dayFit.size}px ${fam}`;

        g.fillText(day, 0, h * 0.17);

    }

    g.restore();

}

function drawStars(x, y, size, a, pal) {

    g.save();

    g.fillStyle = pal.accent;

    for (let i = 0; i < 5; i++) {

        const sa = ease.out(seg(a, i * 0.12, 0.4));

        const cx = x + size / 2 + i * size * 1.25;

        const cy = y + size / 2;

        g.save();
        g.translate(cx, cy);
        g.scale(sa, sa);

        g.beginPath();

        for (let k = 0; k < 10; k++) {

            const ang = -Math.PI / 2 + (k / 10) * Math.PI * 2;

            const rad = k % 2 === 0 ? size / 2 : size / 4.4;

            const px = Math.cos(ang) * rad, py = Math.sin(ang) * rad;

            k ? g.lineTo(px, py) : g.moveTo(px, py);

        }

        g.closePath();
        g.fill();
        g.restore();

    }

    g.restore();

}


// ===================================
// 9. MESSAGE STACK (label, headline, details, button)
// ===================================

function buildStack(st, pal, L, meta, fam) {

    const { B, H } = L;

    const compact = L.cls === "wide";

    const boxW = L.box.w, boxH = L.box.h;

    const headline = st.headline.trim() || "Your headline here";

    const steps = [1, 0.88, 0.76, 0.66, 0.56, 0.48, 0.4];

    let result = null;

    for (const f of steps) {

        const items = [];

        const gap = B * 0.022 * f;

        if (!compact && meta.decor === "quote") {

            items.push({ k: "spacer", h: B * 0.1 * f, a: [0, 0.1] });

        }

        if (!compact && meta.stars) {

            items.push({ k: "stars", h: B * 0.05 * f, a: [0.08, 0.2] });

        } else if (!compact && st.eyebrow.trim()) {

            const size = B * 0.028 * f;

            g.font = `bold ${size}px ${fam}`;

            items.push({
                k: "eyebrow", text: st.eyebrow.trim().toUpperCase(),
                size: size, h: size * 1.25, a: [0.08, 0.15]
            });

        }

        const hFit = fitText(
            headline,
            boxW,
            boxH * (compact ? 0.62 : 0.5),
            compact ? H * 0.26 * f : B * (meta.quote ? 0.07 : 0.1) * f,
            meta.quote ? "italic bold" : "bold",
            fam,
            1.12
        );

        items.push({ k: "headline", fit: hFit, h: hFit.h, a: [0.14, 0.25] });

        if (st.sub.trim()) {

            const sFit = fitText(
                st.sub.trim(),
                boxW,
                boxH * (compact ? 0.3 : 0.2),
                compact ? H * 0.12 * f : B * 0.036 * f,
                "normal",
                fam,
                1.3
            );

            items.push({ k: "sub", fit: sFit, h: sFit.h, a: [0.3, 0.2] });

        }

        if (!compact && st.cta.trim()) {

            const size = B * 0.03 * f;

            const text = st.cta.trim() + "  →";

            g.font = `bold ${size}px ${fam}`;

            const w = Math.min(g.measureText(text).width + size * 2.4, boxW);

            items.push({
                k: "cta", text: text, size: size, w: w,
                h: size * 2.5, a: [0.42, 0.2], extraGap: gap * 0.8
            });

        }

        if (compact && st.footer.trim()) {

            const size = Math.max(H * 0.075, 9);

            items.push({ k: "footer", text: st.footer.trim(), size: size, h: size * 1.2, a: [0.5, 0.15] });

        }

        let total = 0;

        items.forEach((it, i) => {
            total += it.h + (i ? gap + (it.extraGap || 0) : 0);
        });

        result = { items, total, gap };

        if (total <= boxH) break;

    }

    return result;

}

function drawStackItem(it, x, y, st, pal, L, fam, p, ex) {

    const { B } = L;

    const a = seg(p, it.a[0], it.a[1]);

    if (a <= 0) return;

    const e = ease.out(a);

    g.save();

    g.globalAlpha = e * ex;

    g.translate(0, (1 - e) * B * 0.04);

    if (it.k === "spacer") {

        // empty space reserved for the decoration

    } else if (it.k === "stars") {

        drawStars(x, y, it.h, a, pal);

    } else if (it.k === "eyebrow") {

        g.font = `bold ${it.size}px ${st.font}`;
        g.fillStyle = pal.accent;
        g.textAlign = "left";
        g.textBaseline = "top";

        // letter-spaced label
        if ("letterSpacing" in g) g.letterSpacing = `${it.size * 0.16}px`;

        g.fillText(it.text, x, y);

        if ("letterSpacing" in g) g.letterSpacing = "0px";

    } else if (it.k === "headline") {

        drawLines(it.fit, x, y, fam, pal.text);

    } else if (it.k === "sub") {

        drawLines(it.fit, x, y, fam, pal.muted);

    } else if (it.k === "cta") {

        const pop = ease.back(a);

        const pulse = 1 + 0.02 * Math.sin(p * Math.PI * 2 * 3) * seg(p, 0.65, 0.1);

        g.globalAlpha = clamp(a * 2, 0, 1) * ex;

        g.translate(x + it.w / 2, y + it.h / 2);

        g.scale(pop * pulse, pop * pulse);

        g.fillStyle = pal.accent;

        roundRect(-it.w / 2, -it.h / 2, it.w, it.h, it.h / 2);

        g.fill();

        g.fillStyle = pal.accentText;
        g.font = `bold ${it.size}px ${fam}`;
        g.textAlign = "center";
        g.textBaseline = "middle";

        g.fillText(it.text, 0, it.size * 0.05);

    } else if (it.k === "footer") {

        g.font = `normal ${it.size}px ${fam}`;
        g.fillStyle = pal.muted;
        g.textAlign = "left";
        g.textBaseline = "top";

        g.fillText(it.text, x, y, L.box.w);

    }

    g.restore();

}


// ===================================
// 10. MAIN RENDER (pure function of progress p, 0..1)
// ===================================

function render(c, W, H, st, p) {

    g = c;

    g.save();

    g.setLineDash([]);

    g.shadowColor = "transparent";

    g.globalAlpha = 1;

    const meta = TEMPLATES[st.tpl];

    const pal = palette(st);

    const fam = st.font;

    const L = getLayout(W, H, st, meta);

    drawBackground(W, H, st, pal, p, L.B);

    // Content fades out at the end so the GIF loops smoothly
    const ex = st.fade ? 1 - ease.out(seg(p, 0.92, 0.08)) : 1;

    const stack = buildStack(st, pal, L, meta, fam);

    const stackTop = L.box.y + Math.max(0, (L.box.h - stack.total) / 2);

    drawDecor(st, pal, meta, L, stackTop, stack.total, p, ex);

    drawLogo(st, pal, L, fam, p, ex);

    drawBadge(st, pal, meta, L, fam, p, ex);

    // message
    let y = stackTop;

    stack.items.forEach((it, i) => {

        if (i) y += stack.gap + (it.extraGap || 0);

        drawStackItem(it, L.box.x, y, st, pal, L, fam, p, ex);

        y += it.h;

    });

    // wide banner: button goes to the right when there is no badge
    if (L.cls === "wide" && !L.badge && st.cta.trim()) {

        const a = seg(p, 0.42, 0.2);

        if (a > 0) {

            const size = Math.max(H * 0.1, 10);

            const text = st.cta.trim() + "  →";

            g.font = `bold ${size}px ${fam}`;

            const w = g.measureText(text).width + size * 2.4;

            const h = size * 2.5;

            g.save();

            g.globalAlpha = clamp(a * 2, 0, 1) * ex;

            g.translate(W - L.m - w / 2, H / 2);

            g.scale(ease.back(a), ease.back(a));

            g.fillStyle = pal.accent;

            roundRect(-w / 2, -h / 2, w, h, h / 2);

            g.fill();

            g.fillStyle = pal.accentText;
            g.textAlign = "center";
            g.textBaseline = "middle";

            g.fillText(text, 0, size * 0.05);

            g.restore();

        }

    }

    // footer (not used on the wide banner, where it is part of the message)
    if (L.footer && st.footer.trim()) {

        const a = seg(p, 0.55, 0.15);

        g.save();

        g.globalAlpha = a * ex;

        g.font = `normal ${L.footer.size}px ${fam}`;
        g.fillStyle = pal.muted;
        g.textAlign = "left";
        g.textBaseline = "top";

        g.fillText(st.footer.trim(), L.footer.x, L.footer.y, L.W - L.m * 2);

        g.restore();

    }

    g.restore();

}


// ===================================
// 11. PREVIEW CANVAS & PLAYBACK
// ===================================

function applyFormat() {

    const f = FORMATS[formatSelect.value];

    if (canvas.width !== f.w || canvas.height !== f.h) {
        canvas.width = f.w;
        canvas.height = f.h;
    }

}

function currentProgress() {

    const total = state.duration * 1000;

    return (elapsed % total) / total;

}

function drawPreview() {

    render(ctxMain, canvas.width, canvas.height, state, currentProgress());

}

function tick(ts) {

    if (!playing) return;

    if (!lastTs) lastTs = ts;

    elapsed += ts - lastTs;

    lastTs = ts;

    drawPreview();

    rafId = requestAnimationFrame(tick);

}

function play() {

    if (playing) return;

    playing = true;

    lastTs = 0;

    rafId = requestAnimationFrame(tick);

}

function pause() {

    playing = false;

    cancelAnimationFrame(rafId);

}

// Called whenever any setting changes
function update(restart) {

    state = getState();

    applyFormat();

    if (restart) elapsed = 0;

    if (!playing) drawPreview();

    scheduleThumbs();

}


// ===================================
// 12. TEMPLATE GALLERY
// ===================================

const templateGrid = $("templateGrid");

let thumbTimer = 0;

function buildGallery() {

    Object.keys(TEMPLATES).forEach(id => {

        const card = document.createElement("button");

        card.type = "button";
        card.className = "template-card";
        card.dataset.id = id;

        card.innerHTML =
            '<canvas width="360" height="360"></canvas>' +
            "<span>" + TEMPLATES[id].name + "</span>";

        card.addEventListener("click", () => {

            templateSelect.value = id;

            loadExample();

            update(true);

            play();

            document.getElementById("create")
                .scrollIntoView({ behavior: "smooth" });

            statusMessage.textContent =
                TEMPLATES[id].name + " template loaded. Add your own text and brand.";

        });

        templateGrid.appendChild(card);

    });

}

function scheduleThumbs() {

    clearTimeout(thumbTimer);

    thumbTimer = setTimeout(drawThumbs, 120);

}

function drawThumbs() {

    templateGrid.querySelectorAll(".template-card").forEach(card => {

        const c = card.querySelector("canvas");

        const id = card.dataset.id;

        const st = { ...getState(), ...TEMPLATES[id].example, tpl: id, fade: false };

        render(c.getContext("2d"), c.width, c.height, st, HOLD_PROGRESS);

    });

    g = ctxMain;

}


// ===================================
// 13. EXPORT
// ===================================

function slug() {

    const text = ((state.name || "brandmotion") + "-" + TEMPLATES[state.tpl].name)
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "")
        .slice(0, 40);

    return text || "brandmotion";

}

function downloadBlob(blob, filename) {

    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");

    link.href = url;
    link.download = filename;

    document.body.appendChild(link);
    link.click();
    link.remove();

    setTimeout(() => URL.revokeObjectURL(url), 1000);

}

function loadScript(url) {

    return new Promise((resolve, reject) => {

        const script = document.createElement("script");

        script.src = url;
        script.onload = resolve;
        script.onerror = () => reject(new Error("Could not load " + url));

        document.head.appendChild(script);

    });

}

function setBusy(value) {

    busy = value;

    gifBtn.disabled = value;
    mp4Btn.disabled = value;
    pngBtn.disabled = value;

}

async function withExport(job) {

    if (busy) return;

    const wasPlaying = playing;

    pause();

    setBusy(true);

    state = getState();

    try {
        await job();
    } catch (error) {
        console.error(error);
        statusMessage.textContent = "Export failed: " + error.message;
    }

    setBusy(false);

    applyFormat();

    drawPreview();

    if (wasPlaying) play();

}

function exportPNG() {

    withExport(async () => {

        const f = FORMATS[state.format];

        // Draw the finished design at full size on a spare canvas
        const big = document.createElement("canvas");

        big.width = f.ew;
        big.height = f.eh;

        render(big.getContext("2d"), f.ew, f.eh, { ...state, fade: false }, HOLD_PROGRESS);

        g = ctxMain;

        const blob = await new Promise(r => big.toBlob(r, "image/png"));

        downloadBlob(blob, slug() + ".png");

        statusMessage.textContent = "PNG downloaded (" + f.ew + " x " + f.eh + ").";

    });

}

function exportGIF() {

    withExport(async () => {

        statusMessage.textContent = "Preparing GIF encoder...";

        if (typeof GIF === "undefined") {
            await loadScript(GIF_LIB_URL);
        }

        const workerResponse = await fetch(GIF_WORKER_URL);

        const workerUrl = URL.createObjectURL(await workerResponse.blob());

        const fps = 12;

        const frames = Math.max(2, Math.round(state.duration * fps));

        const gif = new GIF({
            workers: 2,
            quality: 10,
            width: canvas.width,
            height: canvas.height,
            workerScript: workerUrl
        });

        for (let i = 0; i < frames; i++) {

            render(ctxMain, canvas.width, canvas.height, state, i / frames);

            gif.addFrame(canvas, { copy: true, delay: 1000 / fps });

            statusMessage.textContent =
                "Capturing frames... " + Math.round(((i + 1) / frames) * 100) + "%";

            if (i % 4 === 0) await new Promise(r => setTimeout(r, 0));

        }

        await new Promise(resolve => {

            gif.on("progress", pr => {
                statusMessage.textContent =
                    "Encoding GIF... " + Math.round(pr * 100) + "%";
            });

            gif.on("finished", blob => {

                downloadBlob(blob, slug() + ".gif");

                URL.revokeObjectURL(workerUrl);

                statusMessage.textContent = "GIF downloaded!";

                resolve();

            });

            gif.render();

        });

    });

}

function getVideoType() {

    const types = [
        "video/mp4;codecs=avc1",
        "video/mp4",
        "video/webm;codecs=vp9",
        "video/webm;codecs=vp8",
        "video/webm"
    ];

    return types.find(t => window.MediaRecorder && MediaRecorder.isTypeSupported(t)) || "";

}

function exportVideo() {

    if (!canvas.captureStream || !window.MediaRecorder) {

        statusMessage.textContent =
            "Video export isn't supported in this browser. Try Chrome or Edge.";

        return;

    }

    const mimeType = getVideoType();

    if (!mimeType) {

        statusMessage.textContent = "No supported video format in this browser.";

        return;

    }

    withExport(() => new Promise((resolve, reject) => {

        const ext = mimeType.startsWith("video/mp4") ? "mp4" : "webm";

        const recorder = new MediaRecorder(canvas.captureStream(30), {
            mimeType: mimeType,
            videoBitsPerSecond: 6000000
        });

        const chunks = [];

        recorder.ondataavailable = e => {
            if (e.data.size > 0) chunks.push(e.data);
        };

        recorder.onerror = () => reject(new Error("recording failed"));

        recorder.onstop = () => {

            downloadBlob(new Blob(chunks, { type: mimeType }), slug() + "." + ext);

            statusMessage.textContent = ext === "mp4"
                ? "MP4 downloaded!"
                : "Downloaded as WebM (this browser can't record MP4).";

            resolve();

        };

        const totalMs = state.duration * 1000;

        let start = 0;

        function record(ts) {

            if (!start) start = ts;

            const t = ts - start;

            render(ctxMain, canvas.width, canvas.height, state, Math.min(t / totalMs, 1));

            statusMessage.textContent =
                "Recording video... " + Math.min(100, Math.round(t / totalMs * 100)) + "%";

            if (t < totalMs) {
                requestAnimationFrame(record);
            } else {
                recorder.stop();
            }

        }

        recorder.start();

        requestAnimationFrame(record);

    }));

}


// ===================================
// 14. EVENTS & SETUP
// ===================================

function readImage(file, done, errorMessage) {

    const img = new Image();

    img.onload = () => done(img);

    img.onerror = () => {
        statusMessage.textContent = errorMessage;
    };

    img.src = URL.createObjectURL(file);

}

logoInput.addEventListener("change", () => {

    const file = logoInput.files[0];

    if (!file) {
        logoImg = null;
        update();
        return;
    }

    readImage(file, img => {
        logoImg = img;
        update();
    }, "That file couldn't be read as an image.");

});

bgInput.addEventListener("change", () => {

    const file = bgInput.files[0];

    if (!file) {
        bgImg = null;
        update();
        return;
    }

    readImage(file, img => {
        bgImg = img;
        update();
    }, "That file couldn't be read as an image.");

});

bgSelect.addEventListener("change", () => {

    bgPhotoGroup.classList.toggle("hidden", bgSelect.value !== "photo");

    if (bgSelect.value === "photo" && !bgImg) {
        statusMessage.textContent = "Choose a background photo to use this style.";
    }

});

templateSelect.addEventListener("change", () => {

    if (!contentEdited) loadExample();

    update(true);

});

useExampleBtn.addEventListener("click", () => {

    loadExample();

    update(true);

});

Object.values(fields).forEach(input => {

    input.addEventListener("input", () => {

        contentEdited = true;

        update();

    });

});

[nameInput, primaryColor, accentColor, fontSelect, lookSelect,
 formatSelect, bgSelect, durationSelect, fadeCheck].forEach(control => {

    control.addEventListener("input", () => update());

    control.addEventListener("change", () => update());

});

// Color palette swatches
const swatchBox = $("swatches");

SWATCHES.forEach(s => {

    const btn = document.createElement("button");

    btn.type = "button";
    btn.className = "swatch";
    btn.title = s.name;
    btn.style.background =
        `linear-gradient(135deg, ${s.primary} 50%, ${s.accent} 50%)`;

    btn.addEventListener("click", () => {

        primaryColor.value = s.primary;

        accentColor.value = s.accent;

        update();

    });

    swatchBox.appendChild(btn);

});

// Format dropdown
Object.keys(FORMATS).forEach(id => {

    const option = document.createElement("option");

    option.value = id;
    option.textContent = FORMATS[id].label;

    formatSelect.appendChild(option);

});

playBtn.addEventListener("click", play);

pauseBtn.addEventListener("click", pause);

gifBtn.addEventListener("click", exportGIF);

mp4Btn.addEventListener("click", exportVideo);

pngBtn.addEventListener("click", exportPNG);

$("newProjectBtn").addEventListener("click", () => {

    templateSelect.value = "promo";

    loadExample();

    nameInput.value = "Sunrise Bakery";

    primaryColor.value = "#1e3a8a";

    accentColor.value = "#f59e0b";

    fontSelect.selectedIndex = 0;

    lookSelect.value = "bold";

    formatSelect.value = "li-post";

    bgSelect.value = "waves";

    bgPhotoGroup.classList.add("hidden");

    durationSelect.value = "5";

    fadeCheck.checked = true;

    logoInput.value = "";
    bgInput.value = "";

    logoImg = null;
    bgImg = null;

    update(true);

    play();

    statusMessage.textContent = "New project started.";

});

// Start
buildGallery();

loadExample();

nameInput.value = "Sunrise Bakery";

formatSelect.value = "li-post";

update(true);

drawThumbs();

play();