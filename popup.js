/**
 * MiAura - Main Entry Point
 * A daily mood tracking Chrome extension with Frutiger Aero aesthetic
 */

import { migrateIfNeeded, loadData, saveData, setSetting, saveMoodForDate, setTestStreak, clearTestStreak, markReviewed } from './js/storage.js';
import { clearBadge } from './js/badge.js';
import { getMoodTheme, normalizePalette } from './js/themes.js';
import { getTodayDateString } from './js/dateUtils.js';
import {
    initLanguageCache,
    setCurrentLanguage,
    getCachedLanguage,
    t
} from './js/localization.js';
import { resetViewYear, setMinViewYear, setViewYear, setViewMonth } from './js/state.js';
import { loadYearGrid } from './js/gridRenderer.js';
import { setupAllEventListeners, setupMoodSelection, showPage, syncNavButtonStates } from './js/eventHandlers.js';
import { initNavigation } from './js/navigation.js';
import { maybeShowReviewPrompt, STORE_URL } from './js/reviewPrompt.js';
import { maybeShowWelcomeBanner } from './js/welcomeBanner.js';

/** Currently selected mood level (null if none) */
let selectedLevel = null;

/** Active colour palette (one of PALETTES in themes.js) */
let palette = normalizePalette();

/**
 * Applies a mood theme to the page, hero orb, glow, and nav bar
 * @param {number} level - Mood level 1-5
 * @param {boolean} isHover - If true, skip particles
 */
function applyMoodTheme(level, isHover = false) {
    const theme = getMoodTheme(level, palette);
    const heroOrb = document.getElementById('heroOrb');
    const heroGlow = document.getElementById('heroGlow');
    const colorLabel = document.getElementById('colorLabel');
    const particles = document.getElementById('particles');
    const tint = document.getElementById('moodTint');

    // Tint overlay
    tint.style.background = `radial-gradient(ellipse at 50% 45%, ${theme.tint} 0%, transparent 70%)`;
    tint.style.opacity = '1';

    // Hero orb
    heroOrb.style.background = theme.orb;
    heroOrb.style.boxShadow = `0 10px 32px ${theme.glow}, 0 0 60px ${theme.glow}`;
    heroOrb.style.animationDuration = theme.floatSpeed;

    // Glow
    heroGlow.style.background = theme.glow;

    // Selector orb active state
    document.querySelectorAll('.mood-orb').forEach(o => {
        const orbLevel = parseInt(o.dataset.level);
        o.classList.toggle('active', orbLevel === level);
        // Pressed reflects the saved mood, not a hover/focus preview
        o.setAttribute('aria-pressed', String(orbLevel === selectedLevel));
    });

    // Label
    const lang = getCachedLanguage();
    colorLabel.textContent = theme.label[lang] || theme.label.en;
    colorLabel.classList.add('visible');

    // Particles
    particles.innerHTML = '';
    if (theme.particle && !isHover) {
        for (let i = 0; i < 4; i++) {
            const p = document.createElement('div');
            p.className = 'particle';
            p.style.width = `${Math.random() * 4 + 2}px`;
            p.style.height = p.style.width;
            p.style.left = `${Math.random() * 80 + 10}%`;
            p.style.animationDuration = `${Math.random() * 3 + 3}s`;
            p.style.animationDelay = `${Math.random() * 3}s`;
            particles.appendChild(p);
        }
    }
}

/**
 * Marks the matching buttons of a toggle group as active, for both the
 * styling and assistive technology
 * @param {string} selector - Buttons in the group
 * @param {Function} isActive - Called with each button, returns boolean
 */
function setPressed(selector, isActive) {
    document.querySelectorAll(selector).forEach(btn => {
        const on = isActive(btn);
        btn.classList.toggle('active', on);
        btn.setAttribute('aria-pressed', String(on));
    });
}

/** Accessible names for icon-only and single-letter controls: element id -> translation key */
const ARIA_LABEL_KEYS = {
    navToday: 'today',
    navCalendar: 'calendar',
    navSettings: 'settings',
    prevYear: 'previous',
    nextYear: 'next',
    viewWeek: 'week',
    viewMonth: 'month',
    viewYear: 'yearTitle'
};

/**
 * Updates all UI text to the current language
 */
async function updateLanguage(data) {
    const lang = data ? data.settings.language : (await loadData()).settings.language;

    document.documentElement.lang = lang;

    // Update main UI text
    document.getElementById('mainTitle').textContent = t('title', lang);

    // Names for controls that have no visible text
    for (const [id, key] of Object.entries(ARIA_LABEL_KEYS)) {
        document.getElementById(id)?.setAttribute('aria-label', t(key, lang));
    }
    document.querySelectorAll('.mood-orb').forEach(orb => {
        const label = getMoodTheme(parseInt(orb.dataset.level), palette).label;
        orb.setAttribute('aria-label', label[lang] || label.en);
    });

    // Update settings page text
    document.getElementById('settingsTitle').textContent = t('settings', lang);
    document.getElementById('languageLabel').textContent = t('language', lang);
    document.getElementById('counterModeLabel').textContent = t('counter', lang);
    document.getElementById('streakTitle').textContent = t('streak', lang);
    document.getElementById('totalTitle').textContent = t('total', lang);
    document.getElementById('colorThemeLabel').textContent = t('colors', lang);
    document.querySelectorAll('#paletteSelect option').forEach(option => {
        const name = option.value;
        option.textContent = t(`palette${name.charAt(0).toUpperCase()}${name.slice(1)}`, lang);
    });
    document.getElementById('testModeLabel').textContent = t('testMode', lang);
    document.getElementById('lovingAppLabel').textContent = t('lovingApp', lang);
    document.getElementById('settingsReviewLink').textContent = t('leaveReview', lang);
    const badge = document.getElementById('foundingBadge');
    if (badge && badge.textContent) badge.textContent = t('foundingMember', lang);

    // Update language select value
    document.getElementById('languageSelect').value = lang;

    // Update counter mode button active states
    const counterMode = data ? data.settings.counterMode : (await loadData()).settings.counterMode;
    setPressed('[data-mode]', b => b.dataset.mode === counterMode);

    // Update the mood label (the default level 3 label shows when nothing is selected)
    const theme = getMoodTheme(selectedLevel || 3, palette);
    if (theme) {
        document.getElementById('colorLabel').textContent = theme.label[lang] || theme.label.en;
    }

    // Reload year grid to update tooltips if on calendar page
    const page1 = document.getElementById('page1');
    if (!page1.classList.contains('active')) {
        await loadYearGrid(data);
    }
}

/**
 * Sets up language selection dropdown on settings page
 */
function setupLanguageSelect() {
    const select = document.getElementById('languageSelect');
    select.addEventListener('change', async () => {
        await setCurrentLanguage(select.value);
        await updateLanguage();
    });
}

/**
 * Sets up counter mode selection buttons on settings page
 */
function setupCounterModeButtons() {
    document.querySelectorAll('[data-mode]').forEach(btn => {
        btn.addEventListener('click', async () => {
            const mode = btn.dataset.mode;
            await setSetting('counterMode', mode);
            setPressed('[data-mode]', b => b.dataset.mode === mode);
            await loadYearGrid();
        });
    });
}

/**
 * Applies a colour palette to the page chrome, selector orbs and hero orb
 * @param {string} name - one of PALETTES
 */
function applyPalette(name) {
    palette = normalizePalette(name);
    document.body.dataset.palette = palette;
    document.querySelectorAll('.mood-orb').forEach(orb => {
        orb.style.background = getMoodTheme(parseInt(orb.dataset.level), palette).orb;
    });
    document.getElementById('paletteSelect').value = palette;
    applyMoodTheme(selectedLevel || 3, !selectedLevel);
}

/**
 * Sets up the colour palette dropdown on settings page
 */
function setupPaletteSelect() {
    const select = document.getElementById('paletteSelect');
    select.addEventListener('change', async () => {
        try {
            await setSetting('colorTheme', select.value);
        } catch (err) {
            // Keep the dropdown in step with what is actually applied
            select.value = palette;
            throw err;
        }
        applyPalette(select.value);
        await loadYearGrid();
    });
}

/**
 * Sets up calendar view toggle buttons
 */
async function setupViewToggle() {
    document.querySelectorAll('[data-view]').forEach(btn => {
        btn.addEventListener('click', async () => {
            const view = btn.dataset.view;
            await setSetting('calendarView', view);
            setPressed('[data-view]', b => b.dataset.view === view);
            await loadYearGrid();
            syncNavButtonStates(view);
        });
    });

    const data = await loadData();
    const currentView = data.settings.calendarView;
    setPressed('[data-view]', b => b.dataset.view === currentView);
}

/**
 * Sets up test mode controls on settings page
 */
function setupTestControls() {
    const setBtn = document.getElementById('setTestStreak');
    const clearBtn = document.getElementById('clearTestStreak');
    const input = document.getElementById('testStreakInput');
    const settingsTitle = document.getElementById('settingsTitle');
    const testSection = document.querySelector('.test-section');

    let tapCount = 0;
    let tapTimer = null;
    const page3 = document.getElementById('page3');

    if (settingsTitle && testSection) {
        settingsTitle.addEventListener('click', () => {
            tapCount++;
            clearTimeout(tapTimer);

            if (tapCount >= 5) {
                testSection.classList.toggle('visible');
                if (page3) {
                    page3.classList.toggle('scrollable', testSection.classList.contains('visible'));
                }
                tapCount = 0;
            } else {
                tapTimer = setTimeout(() => {
                    tapCount = 0;
                }, 1000);
            }
        });
    }

    if (setBtn) {
        setBtn.addEventListener('click', async () => {
            const days = parseInt(input.value, 10);
            if (days > 0 && days <= 365) {
                await setTestStreak(days);
                await loadYearGrid();
            }
        });
    }

    if (clearBtn) {
        clearBtn.addEventListener('click', async () => {
            await clearTestStreak();
            await loadYearGrid();
        });
    }

    const resetBannerBtn = document.getElementById('resetWelcomeBanner');
    if (resetBannerBtn) {
        resetBannerBtn.addEventListener('click', async () => {
            const data = await loadData();
            if (!data.meta) data.meta = {};
            data.meta.seenV11Banner = false;
            data.meta.isFoundingMember = false;
            await saveData(data);
            await maybeShowWelcomeBanner();
        });
    }
}

/**
 * Initializes the application
 */
async function init() {
    await migrateIfNeeded();
    const data = await loadData();

    document.addEventListener('miaura:yearMonthClick', async ({ detail: { year, month } }) => {
        setViewYear(year);
        setViewMonth(month);
        await setSetting('calendarView', 'month');
        setPressed('[data-view]', b => b.dataset.view === 'month');
        await loadYearGrid();
        syncNavButtonStates('month');
    });

    // Seed the language cache so sync helpers work immediately
    initLanguageCache(data.settings.language);

    resetViewYear();

    // Compute the earliest year in data to bound the calendar navigator
    const moodDates = Object.keys(data.moods);
    if (moodDates.length > 0) {
        const earliestYear = Math.min(...moodDates.map(d => parseInt(d.slice(0, 4))));
        setMinViewYear(earliestYear);
    }

    // Check if today is already logged
    const today = getTodayDateString();
    const todayMood = data.moods[today];
    if (todayMood) selectedLevel = todayMood.level;

    // Colours the selector orbs and the hero orb for the saved palette
    applyPalette(data.settings.colorTheme);

    await updateLanguage(data);
    setupAllEventListeners();

    // Set up mood selection with hover and select callbacks
    setupMoodSelection(
        // onMoodHover
        (level) => {
            if (level) {
                applyMoodTheme(level, true);
            } else {
                // Restore selected or default
                applyMoodTheme(selectedLevel || 3, !selectedLevel);
            }
        },
        // onMoodSelect
        async (level) => {
            selectedLevel = level;
            applyMoodTheme(level);

            // Save mood
            const today = getTodayDateString();
            await saveMoodForDate(today, level);
            await clearBadge();

            // Navigate to calendar after short delay, then maybe ask for a review
            setTimeout(async () => {
                showPage('page2');
                await maybeShowReviewPrompt();
            }, 400);
        }
    );

    setupLanguageSelect();
    setupCounterModeButtons();
    setupPaletteSelect();
    await setupViewToggle();
    setupTestControls();
    setupSettingsReviewLink();
    await loadYearGrid(data);
    syncNavButtonStates(data.settings.calendarView);
    initNavigation();
    await updateFoundingBadge();
    await maybeShowWelcomeBanner();
}

/**
 * Sets up the "Leave a review" link in the Settings page
 */
function setupSettingsReviewLink() {
    const link = document.getElementById('settingsReviewLink');
    if (link) {
        link.href = STORE_URL;
        // Save before opening the tab: the new tab closes the popup, which
        // would abandon an in-flight save
        link.addEventListener('click', async (e) => {
            e.preventDefault();
            try {
                await markReviewed();
            } finally {
                // Still open the store if the save failed
                window.open(STORE_URL, '_blank');
            }
        });
    }
}

/**
 * Shows or hides the Founding Member badge based on stored meta
 */
async function updateFoundingBadge() {
    const data = await loadData();
    if (data.meta?.isFoundingMember) {
        const lang = getCachedLanguage();
        const badge = document.getElementById('foundingBadge');
        const row = document.getElementById('foundingBadgeRow');
        if (badge) badge.textContent = t('foundingMember', lang);
        if (row) row.style.display = 'flex';
    }
}

// Start the application when DOM is ready
document.addEventListener('DOMContentLoaded', init);
