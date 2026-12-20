/**
 * Themes module - maps mood levels to display colours
 * The data layer stores integer levels (1–5); only the UI knows about colours.
 */

export const LEVEL_TO_COLOR = {
    1: 'rgba(144, 238, 144, 0.9)',
    2: 'rgba(120, 220, 180, 0.75)',
    3: 'rgba(100, 200, 210, 0.6)',
    4: 'rgba(140, 180, 220, 0.45)',
    5: 'rgba(160, 180, 200, 0.3)'
};

export const MOOD_THEMES = {
    1: {
        label: { en: 'Fantastic', fr: 'Fantastique', pt: 'Fantástico', de: 'Fantastisch', sv: 'Fantastisk' },
        orb: 'radial-gradient(ellipse at 40% 35%, #d8fce8 0%, #90eebb 35%, #48c87a 70%, #30a860 100%)',
        bg: 'radial-gradient(ellipse at 50% 35%, #b8f0cc 0%, #72d4a0 45%, #48b882 100%)',
        glow: 'rgba(144, 238, 187, 0.6)',
        nav: 'linear-gradient(to bottom, rgba(80,170,120,0.92), rgba(40,130,90,0.97))',
        tint: 'rgba(100, 220, 140, 0.18)',
        particle: true,
        floatSpeed: '4s'
    },
    2: {
        label: { en: 'Fine', fr: 'Bien', pt: 'Bem', de: 'Gut', sv: 'Bra' },
        orb: 'radial-gradient(ellipse at 40% 35%, #d0f8ee 0%, #80ddc0 35%, #38c0a8 70%, #20a090 100%)',
        bg: 'radial-gradient(ellipse at 50% 35%, #a8eedd 0%, #5ecbb0 45%, #38b09a 100%)',
        glow: 'rgba(128, 221, 192, 0.55)',
        nav: 'linear-gradient(to bottom, rgba(60,155,135,0.92), rgba(25,115,100,0.97))',
        tint: 'rgba(80, 200, 185, 0.16)',
        particle: true,
        floatSpeed: '4.5s'
    },
    3: {
        label: { en: 'Okay', fr: 'Correct', pt: 'Ok', de: 'Okay', sv: 'Okej' },
        orb: 'radial-gradient(ellipse at 40% 35%, #d0f4fc 0%, #78d8f0 35%, #30c0e0 70%, #1898c0 100%)',
        bg: 'radial-gradient(ellipse at 50% 35%, #a0e0f0 0%, #58c8e0 45%, #30aed0 100%)',
        glow: 'rgba(112, 208, 232, 0.5)',
        nav: 'linear-gradient(to bottom, rgba(45,145,180,0.92), rgba(20,108,145,0.97))',
        tint: 'rgba(80, 195, 215, 0.14)',
        particle: false,
        floatSpeed: '5s'
    },
    4: {
        label: { en: 'Low', fr: 'Bas', pt: 'Baixo', de: 'Niedrig', sv: 'Lågt' },
        orb: 'radial-gradient(ellipse at 40% 35%, #d8e8fc 0%, #90b8e8 35%, #5080d0 70%, #3060b8 100%)',
        bg: 'radial-gradient(ellipse at 50% 35%, #b0c8f0 0%, #6898d8 45%, #4878c0 100%)',
        glow: 'rgba(136, 176, 224, 0.4)',
        nav: 'linear-gradient(to bottom, rgba(70,100,170,0.92), rgba(40,68,140,0.97))',
        tint: 'rgba(100, 140, 210, 0.14)',
        particle: false,
        floatSpeed: '5.5s'
    },
    5: {
        label: { en: 'Down', fr: 'Abattu', pt: 'Deprimido', de: 'Niedergeschlagen', sv: 'Nedstämd' },
        orb: 'radial-gradient(ellipse at 40% 35%, #e0e4f0 0%, #b0b8d0 35%, #7080b0 70%, #5060a0 100%)',
        bg: 'radial-gradient(ellipse at 50% 35%, #c0c8d8 0%, #8090b0 45%, #6070a0 100%)',
        glow: 'rgba(160, 168, 192, 0.3)',
        nav: 'linear-gradient(to bottom, rgba(90,100,140,0.92), rgba(60,68,110,0.97))',
        tint: 'rgba(130, 130, 190, 0.12)',
        particle: false,
        floatSpeed: '6s'
    }
};

/** Colour palettes the user can choose between in Settings */
export const PALETTES = ['soft', 'vivid', 'strawberry', 'bubblepop', 'sunset', 'ocean'];
export const DEFAULT_PALETTE = 'soft';

/**
 * Returns a known palette name, falling back to the default
 * @param {string} [palette]
 * @returns {string}
 */
export function normalizePalette(palette) {
    return PALETTES.includes(palette) ? palette : DEFAULT_PALETTE;
}

// Orb gradient in the same shape as MOOD_THEMES: highlight, light, main, dark
function orb(highlight, light, main, dark) {
    return `radial-gradient(ellipse at 40% 35%, ${highlight} 0%, ${light} 35%, ${main} 70%, ${dark} 100%)`;
}

// One level of a palette: orb stops plus the main colour as "r, g, b" for the
// glow, page tint and graph line. Lower moods glow and tint a little less,
// matching the soft palette.
const GLOW_ALPHA = { 1: 0.75, 2: 0.7, 3: 0.65, 4: 0.6, 5: 0.55 };
const TINT_ALPHA = { 1: 0.3, 2: 0.28, 3: 0.26, 4: 0.24, 5: 0.22 };

function level(stops, rgb) {
    return { stops, rgb };
}

function rgbToHsl(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const l = (max + min) / 2;
    if (max === min) return [0, 0, l];
    const d = max - min;
    const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    let h;
    if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    return [h / 6, s, l];
}

function hslToHex(h, s, l) {
    const channel = n => {
        const k = (n + h * 12) % 12;
        const a = s * Math.min(l, 1 - l);
        const v = l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1));
        return Math.round(v * 255).toString(16).padStart(2, '0');
    };
    return `#${channel(0)}${channel(8)}${channel(4)}`;
}

// Builds a level from its main colour alone. The highlight and light orb
// stops are lightened in HSL so they keep their saturation (mixing toward
// white in RGB makes the orbs look chalky). Every palette is built this way
// so the gloss matches.
function fromMain(hex) {
    const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
    const [h, s, l] = rgbToHsl(r, g, b);
    const lighter = amount => hslToHex(h, s, l + (1 - l) * amount);
    // Scaling the channels darkens without the saturation jump that lowering
    // HSL lightness gives pale colours (a pale lilac would get a neon rim)
    const darker = '#' + [r, g, b].map(c => Math.round(c * 0.8).toString(16).padStart(2, '0')).join('');
    return level([lighter(0.85), lighter(0.45), hex, darker], `${r}, ${g}, ${b}`);
}

/**
 * Alternative palettes, as the main colour of each level (1 = best mood,
 * 5 = lowest). Only colours differ from MOOD_THEMES; labels and motion are
 * shared. Each ramp gets darker toward the lowest mood and was checked so
 * that every pair of levels stays distinguishable under simulated
 * deuteranopia, protanopia and tritanopia (CIEDE2000 > 10).
 */
function ramp(...mains) {
    const levels = {};
    mains.forEach((hex, i) => { levels[i + 1] = fromMain(hex); });
    return levels;
}

const PALETTE_LEVELS = {
    // Brighter take on the default: lime, aqua, azure, indigo, violet
    vivid: ramp('#A6EE3A', '#12D6B0', '#1AA6F7', '#5566F2', '#6E2CC0'),
    // Strawberry Milk: hot pink, soft pink, milky lilac, lavender, indigo
    strawberry: ramp('#F8408E', '#FF98BA', '#E8C8F6', '#B08CEE', '#6866CE'),
    // Bubble Pop: a distinct hue per mood (lemon, mint, sky, violet, raspberry)
    bubblepop: ramp('#FFD84D', '#4FE0A0', '#2E9BF0', '#7A52E0', '#B5174F'),
    // Sunset: gold, orange, red, magenta, deep dusk
    sunset: ramp('#FFDA3E', '#FF8418', '#E8443E', '#C24A9E', '#3A2C88'),
    // Ocean: mint foam, lagoon, azure, cobalt, deep water
    ocean: ramp('#A4F5A0', '#2FD6D6', '#2E9FEA', '#3A66D0', '#333C8C')
};

/**
 * Gets the theme for a mood level in the given palette
 * @param {number} level - Mood level 1-5 (falls back to 3)
 * @param {string} [palette] - one of PALETTES
 * @returns {Object}
 */
export function getMoodTheme(level, palette) {
    const key = MOOD_THEMES[level] ? level : 3;
    const levels = PALETTE_LEVELS[normalizePalette(palette)];
    if (!levels) return MOOD_THEMES[key];
    const { stops, rgb } = levels[key];
    return {
        ...MOOD_THEMES[key],
        orb: orb(...stops),
        glow: `rgba(${rgb}, ${GLOW_ALPHA[key]})`,
        tint: `rgba(${rgb}, ${TINT_ALPHA[key]})`
    };
}

/** Wave-graph line and dot colours for the soft palette, keyed by mood level */
const SOFT_WAVE_COLORS = {
    1: 'rgba(100, 225, 140, 0.95)',
    2: 'rgba(80, 205, 185, 0.92)',
    3: 'rgba(80, 195, 215, 0.90)',
    4: 'rgba(120, 165, 215, 0.88)',
    5: 'rgba(150, 155, 210, 0.85)'
};

/**
 * Gets the wave-graph colours for a palette
 * @param {string} [palette] - one of PALETTES
 * @returns {Object} - level -> CSS colour
 */
export function getWaveColors(palette) {
    const levels = PALETTE_LEVELS[normalizePalette(palette)];
    if (!levels) return SOFT_WAVE_COLORS;
    const colors = {};
    for (const key of Object.keys(levels)) {
        colors[key] = `rgb(${levels[key].rgb})`;
    }
    return colors;
}

// Darker shade of each soft level (the orb's outer stop), used to outline dots
const SOFT_DOT_STROKES = { 1: '#30a860', 2: '#20a090', 3: '#1898c0', 4: '#3060b8', 5: '#5060a0' };

/**
 * Everything the wave graph needs for a palette: line/dot colours, a darker
 * outline per level so dots stay visible on the pale card, and the colour of
 * the area wash under the line.
 * @param {string} [palette] - one of PALETTES
 * @returns {{line: Object, dotStroke: Object, fillRgb: string}}
 */
export function getGraphStyle(palette) {
    const levels = PALETTE_LEVELS[normalizePalette(palette)];
    if (!levels) {
        return { line: SOFT_WAVE_COLORS, dotStroke: SOFT_DOT_STROKES, fillRgb: '80, 210, 150' };
    }
    const dotStroke = {};
    for (const key of Object.keys(levels)) {
        dotStroke[key] = levels[key].stops[3];
    }
    return { line: getWaveColors(palette), dotStroke, fillRgb: levels[1].rgb };
}
