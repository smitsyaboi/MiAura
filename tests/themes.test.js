import { describe, it, expect } from 'vitest';
import { MOOD_THEMES, PALETTES, getGraphStyle, getMoodTheme, getWaveColors, normalizePalette } from '../js/themes.js';
import { translations } from '../js/localization.js';

describe('themes', () => {
    it('falls back to the soft palette for missing or unknown names', () => {
        expect(normalizePalette()).toBe('soft');
        expect(normalizePalette('neon')).toBe('soft');
        expect(normalizePalette('vivid')).toBe('vivid');
    });

    it('returns the original themes for the soft palette', () => {
        for (let level = 1; level <= 5; level++) {
            expect(getMoodTheme(level, 'soft')).toBe(MOOD_THEMES[level]);
            expect(getMoodTheme(level)).toBe(MOOD_THEMES[level]);
        }
    });

    it('changes only colours in the other palettes', () => {
        PALETTES.filter(p => p !== 'soft').forEach(palette => {
            for (let level = 1; level <= 5; level++) {
                const soft = getMoodTheme(level, 'soft');
                const themed = getMoodTheme(level, palette);
                expect(themed.orb).toMatch(/^radial-gradient\(/);
                expect(themed.orb).not.toBe(soft.orb);
                expect(themed.glow).toMatch(/^rgba\(/);
                expect(themed.tint).toMatch(/^rgba\(/);
                expect(themed.label).toEqual(soft.label);
                expect(themed.floatSpeed).toBe(soft.floatSpeed);
            }
        });
    });

    it('gives every palette five distinct graph colours', () => {
        PALETTES.forEach(palette => {
            expect(new Set(Object.values(getWaveColors(palette))).size).toBe(5);
        });
    });

    it('falls back to level 3 for an unknown level', () => {
        expect(getMoodTheme(9, 'soft')).toBe(MOOD_THEMES[3]);
        expect(getMoodTheme(undefined, 'vivid').label).toEqual(MOOD_THEMES[3].label);
    });

    it('has a wave colour for every level in every palette', () => {
        PALETTES.forEach(palette => {
            const colors = getWaveColors(palette);
            for (let level = 1; level <= 5; level++) {
                expect(colors[level]).toMatch(/^rgb/);
            }
        });
        expect(getWaveColors('nope')).toBe(getWaveColors('soft'));
    });

    it('derives orb stops from a main colour for the newer palettes', () => {
        const theme = getMoodTheme(1, 'strawberry');
        expect(theme.orb).toContain('#F8408E 70%');
        expect(theme.orb).toMatch(/#[0-9a-f]{6} 0%, #[0-9a-f]{6} 35%/);
        expect(theme.glow).toBe('rgba(248, 64, 142, 0.75)');
    });

    it('gives every palette a full graph style', () => {
        PALETTES.forEach(palette => {
            const style = getGraphStyle(palette);
            expect(style.fillRgb).toMatch(/^\d+, \d+, \d+$/);
            for (let level = 1; level <= 5; level++) {
                expect(style.line[level]).toMatch(/^rgb/);
                expect(style.dotStroke[level]).toMatch(/^#[0-9a-f]{6}$/);
            }
        });
    });

    it('has a translated name for every palette in every language', () => {
        PALETTES.forEach(palette => {
            const key = `palette${palette.charAt(0).toUpperCase()}${palette.slice(1)}`;
            Object.keys(translations).forEach(lang => {
                expect(translations[lang][key], `${lang}.${key}`).toBeTruthy();
            });
        });
    });
});
