/*
 * Theme-token derivation for the fixed-dark Raiden skin.
 * Adapted from SolvasHQ/dsh-theme 1.5.0 (MIT), Copyright (c) 2026 SolvasHQ.
 */
    function hexToRgb(hex) {
      const raw = String(hex).replace('#', '');
      const full = raw.length === 3 ? raw.split('').map((c) => c + c).join('') : raw;
      return {
        r: parseInt(full.slice(0, 2), 16),
        g: parseInt(full.slice(2, 4), 16),
        b: parseInt(full.slice(4, 6), 16),
      };
    }

    function rgbToHex(rgb) {
      return '#' + [rgb.r, rgb.g, rgb.b]
        .map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0'))
        .join('');
    }

    /** Mix `ratio` of `b` into `a` (0 keeps a, 1 returns b). */
    function mix(a, b, ratio) {
      const left = hexToRgb(a);
      const right = hexToRgb(b);
      return rgbToHex({
        r: left.r + (right.r - left.r) * ratio,
        g: left.g + (right.g - left.g) * ratio,
        b: left.b + (right.b - left.b) * ratio,
      });
    }

    function withAlpha(color, alpha) {
      const value = Math.max(0, Math.min(255, Math.round(alpha * 255)));
      return color + value.toString(16).padStart(2, '0');
    }

    function luminance(color) {
      const rgb = hexToRgb(color);
      const channel = (v) => {
        const c = v / 255;
        return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
      };
      return 0.2126 * channel(rgb.r) + 0.7152 * channel(rgb.g) + 0.0722 * channel(rgb.b);
    }

    function contrast(a, b) {
      const left = luminance(a);
      const right = luminance(b);
      const high = Math.max(left, right);
      const low = Math.min(left, right);
      return (high + 0.05) / (low + 0.05);
    }

    /** Contrast-safe label for a filled accent surface. */
    function onColor(accent) {
      return contrast(accent, '#ffffff') >= contrast(accent, '#111111') ? '#ffffff' : '#111111';
    }

    function isHexColor(value) {
      return typeof value === 'string' && /^#[0-9a-fA-F]{6}$/.test(value);
    }

    /** Push a color toward black or white until it clears the contrast target (best effort). */
    function ensureContrast(color, background, target) {
      const ink = luminance(background) > 0.42 ? '#08080a' : '#f8f6f2';
      let value = color;
      for (let step = 0; step < 16 && contrast(value, background) < target; step += 1) {
        value = mix(value, ink, 0.14);
      }
      return value;
    }

    /**
     * The 14 anchors for one DIY mode. `extra` may pin any of layer / overlay /
     * sidebar / label / border; everything unpinned derives from the background
     * and text so a background change keeps the mode coherent.
     */
    function deriveAnchors(background, accent, bold, extras) {
      const extra = extras || {};
      const light = luminance(background) > 0.42;
      const ink = light ? mix(background, '#0B0B0C', 0.9) : mix(background, '#F7F5F1', 0.9);
      const label = extra.label || ensureContrast(ink, background, 12);
      const label2 = extra.label2 ? ensureContrast(extra.label2, background, 4.5) : ensureContrast(mix(label, background, 0.42), background, 4.5);
      const brand = ensureContrast(accent, background, 3);
      const border2 = extra.border || (bold ? label : mix(background, label, 0.24));
      const border1 = extra.border1
        || (extra.border
          ? mix(background, border2, bold ? 0.8 : 0.5)
          : bold
            ? mix(background, label, 0.55)
            : mix(background, label, 0.13));
      const layer1 = extra.layer || (light ? mix(background, '#FFFFFF', 0.6) : mix(background, label, 0.07));
      const layer2 = extra.layer2 || (light ? mix(layer1, label, 0.05) : mix(layer1, label, 0.06));
      const overlay = extra.overlay || (light ? mix(layer1, '#FFFFFF', 0.5) : mix(layer1, label, 0.08));
      const sidebar = extra.sidebar || (light ? mix(background, label, 0.025) : mix(background, '#000000', 0.3));
      const error = ensureContrast(extra.error || (light ? '#C0362C' : '#E5675C'), background, 4.4);
      const success = ensureContrast(extra.success || (light ? '#2E7D4F' : '#5DB583'), background, 4.4);
      const warn = ensureContrast(extra.warn || (light ? '#966300' : '#D9A441'), background, 4.4);
      return {
        bgBase: background,
        bgLayer1: layer1,
        bgLayer2: layer2,
        bgOverlay: overlay,
        borderL1: border1,
        borderL2: border2,
        brandPrimary: brand,
        labelPrimary: label,
        labelSecondary: label2,
        stateError: error,
        stateIdle: extra.idle ? ensureContrast(extra.idle, background, 1.8) : mix(label, background, light ? 0.52 : 0.45),
        stateSuccess: success,
        stateWarn: warn,
        sidebarFill: sidebar,
      };
    }

    let customPaletteCache = { input: null, output: null };

    function customPalette(custom) {
      if (customPaletteCache.input === custom) return customPaletteCache.output;
      const shared = {
        error: custom.error,
        success: custom.success,
        warn: custom.warn,
      };
      const mode = (key) => Object.assign({}, shared, custom[key], {
        error: custom[key].error || custom.error,
        success: custom[key].success || custom.success,
        warn: custom[key].warn || custom.warn,
      });
      const palette = {
        id: 'custom',
        light: deriveAnchors(custom.light.bg, custom.light.accent, custom.bold, mode('light')),
        dark: deriveAnchors(custom.dark.bg, custom.dark.accent, custom.bold, mode('dark')),
      };
      customPaletteCache = { input: custom, output: palette };
      return palette;
    }

    function paletteFor(pref) {
      if (pref.palette === 'custom') return customPalette(pref.custom);
      for (const palette of PALETTES) if (palette.id === pref.palette) return palette;
      return null;
    }

    function buildTokens(palette) {
      const perMode = {};
      for (const mode of ['light', 'dark']) {
        const tokens = {};
        const p = palette[mode];
        const isLight = mode === 'light';
        const bg = p.bgBase;
        const l1 = p.bgLayer1;
        const l2 = p.bgLayer2;
        const overlay = p.bgOverlay;
        const sidebar = p.sidebarFill;
        const label = p.labelPrimary;
        const label2 = p.labelSecondary;
        const brand = p.brandPrimary;
        const brandText = onColor(brand);
        const error = p.stateError;
        const success = p.stateSuccess;
        const warn = p.stateWarn;
        const idle = p.stateIdle;
        const border1 = p.borderL1;
        const border2 = p.borderL2;
        const border3 = mix(border2, label2, 0.45);
        const border4 = mix(border2, label2, 0.75);
        const layer3 = mix(l2, label, isLight ? 0.06 : 0.08);
        const codeBg = isLight ? mix(l1, label, 0.04) : mix(bg, label, 0.06);
        const label3 = mix(label2, bg, 0.3);
        const labelDim = mix(label, bg, 0.86);
        const hoverSolid = isLight ? l2 : layer3;
        const bubble = isLight ? mix(l1, brand, 0.08) : l2;
        const bubbleHi = isLight ? mix(bubble, brand, 0.16) : layer3;
        const menuFill = 'color-mix(in srgb, ' + overlay + ' 94%, transparent)';
        const brandHover = mix(brand, brandText, 0.18);
        const toastBg = isLight ? mix(label, l1, 0.22) : layer3;
        const toastLabel = isLight ? '#ffffff' : label;
        const secondaryOn = (color) => mix(color, label, 0.18);

        tokens['--dsw-alias-bg-base'] = bg;
        tokens['--dsw-alias-bg-layer-1'] = l1;
        tokens['--dsw-alias-bg-layer-2'] = l2;
        tokens['--dsw-alias-bg-layer-3'] = layer3;
        tokens['--dsw-alias-bg-overlay'] = overlay;
        tokens['--dsw-alias-bg-document-preview'] = l2;
        tokens['--dsw-alias-bg-module-platform'] = l2;
        tokens['--dsw-alias-bg-multi-select'] = layer3;
        tokens['--dsw-alias-bg-skeleton'] = withAlpha(label, 0.08);
        tokens['--dsw-alias-bg-document-selection'] = 'color-mix(in srgb, ' + brand + ' 28%, transparent)';
        tokens['--dsw-specific-bubble'] = bubble;
        tokens['--dsw-specific-bubble-highlight'] = bubbleHi;
        tokens['--dsw-specific-input-major'] = isLight ? l1 : l2;
        tokens['--dsw-specific-selector'] = layer3;
        tokens['--dsw-specific-tip'] = l2;
        tokens['--dsw-specific-menu'] = menuFill;
        tokens['--dsw-specific-sidebar-fill'] = sidebar;
        tokens['--dsw-specific-sidebar-nav-item-hover'] = mix(sidebar, label, isLight ? 0.05 : 0.08);
        tokens['--dsw-specific-sidebar-nav-item-active'] = mix(sidebar, brand, isLight ? 0.1 : 0.16);
        tokens['--dsw-specific-sidebar-nav-item-active-accent'] = mix(sidebar, brand, isLight ? 0.16 : 0.28);
        tokens['--dsw-alias-menu-group-header-fill'] = menuFill;
        tokens['--dsw-alias-menu-icon'] = label2;
        tokens['--dsw-alias-border-l1'] = border1;
        tokens['--dsw-alias-border-l2'] = border2;
        tokens['--dsw-alias-border-l3'] = border3;
        tokens['--dsw-alias-border-l4'] = border4;
        tokens['--dsw-alias-border-l2-darkmode-thin'] = border1;
        tokens['--dsw-alias-label-primary'] = label;
        tokens['--dsw-alias-label-primary-bluish'] = label;
        tokens['--dsw-alias-label-primary-dimmed'] = mix(label, bg, 0.06);
        tokens['--dsw-alias-label-secondary'] = label2;
        tokens['--dsw-alias-label-tertiary'] = label3;
        tokens['--dsw-alias-label-caption'] = label3;
        tokens['--dsw-alias-label-dimmed'] = labelDim;
        tokens['--dsw-alias-label-document-preview'] = label2;
        tokens['--dsw-alias-label-primary-foreground'] = brandText;
        tokens['--dsw-alias-label-primary-inverted'] = brandText;
        tokens['--dsw-alias-link'] = brand;
        tokens['--dsw-alias-brand-primary'] = brand;
        tokens['--dsw-alias-brand-primary-invert'] = brand;
        tokens['--dsw-alias-brand-text'] = brandText;
        tokens['--dsw-alias-state-business-primary'] = brand;
        tokens['--dsw-alias-state-business-tertiary'] = mix(bg, brand, 0.12);
        tokens['--dsw-alias-interactive-bg-hover'] = withAlpha(label, 0.06);
        tokens['--dsw-alias-interactive-bg-active'] = withAlpha(label, 0.1);
        tokens['--dsw-alias-interactive-bg-hover-accent'] = withAlpha(label, 0.14);
        tokens['--dsw-alias-interactive-bg-hover-solid'] = hoverSolid;
        tokens['--dsw-alias-interactive-bg-hover-danger'] = 'color-mix(in srgb, ' + error + ' 10%, transparent)';
        tokens['--dsw-alias-button-primary-hover'] = brandHover;
        tokens['--dsw-alias-button-primary-dimmed'] = layer3;
        tokens['--dsw-alias-button-contrast-fill'] = isLight ? label2 : label;
        tokens['--dsw-alias-button-elevated-fill'] = l1;
        tokens['--dsw-alias-button-floating-fill'] = l1;
        tokens['--dsw-alias-button-floating-hover'] = l2;
        tokens['--dsw-alias-button-ghost-active-fill'] = l2;
        tokens['--dsw-alias-button-ghost-active-hover'] = layer3;
        tokens['--dsw-alias-button-ghost-active-border'] = label3;
        tokens['--dsw-alias-button-info-fill'] = brand;
        tokens['--dsw-alias-button-info-hover'] = brandHover;
        tokens['--dsw-alias-state-error-primary'] = error;
        tokens['--dsw-alias-state-error-secondary'] = secondaryOn(error);
        tokens['--dsw-alias-state-success-primary'] = success;
        tokens['--dsw-alias-state-success-secondary'] = secondaryOn(success);
        tokens['--dsw-alias-state-success-tertiary'] = mix(bg, success, 0.12);
        tokens['--dsw-alias-state-warn-primary'] = warn;
        tokens['--dsw-alias-state-warn-secondary'] = secondaryOn(warn);
        tokens['--dsw-alias-state-warn-tertiary'] = mix(bg, warn, 0.12);
        tokens['--dsw-alias-state-warn-label'] = mix(warn, label, 0.1);
        tokens['--dsw-alias-state-idle-primary'] = idle;
        tokens['--dsw-alias-markdown-code-block'] = codeBg;
        tokens['--dsw-alias-markdown-code-block-banner'] = isLight ? l2 : layer3;
        tokens['--dsw-alias-markdown-code-segment-selected'] = layer3;
        tokens['--dsw-alias-markdown-code-segment-unselected'] = codeBg;
        tokens['--dsw-alias-markdown-inline-code'] = codeBg;
        tokens['--dsw-alias-markdown-placeholder'] = l2;
        tokens['--dsw-alias-markdown-tag'] = l2;
        tokens['--dsw-alias-markdown-citation'] = l2;
        tokens['--dsw-alias-code-diff-added'] = 'color-mix(in srgb, ' + success + ' 14%, transparent)';
        tokens['--dsw-alias-code-diff-deleted'] = 'color-mix(in srgb, ' + error + ' 14%, transparent)';
        tokens['--dsw-alias-file-diff-added-bg'] = mix(bg, success, 0.14);
        tokens['--dsw-alias-file-diff-added-gutter'] = mix(bg, success, 0.08);
        tokens['--dsw-alias-file-diff-added-marker'] = success;
        tokens['--dsw-alias-file-diff-deleted-bg'] = mix(bg, error, 0.14);
        tokens['--dsw-alias-file-diff-deleted-gutter'] = mix(bg, error, 0.08);
        tokens['--dsw-alias-file-diff-deleted-marker'] = error;
        tokens['--dsw-alias-scrollbar-bg-l1'] = withAlpha(label, 0.16);
        tokens['--dsw-alias-scrollbar-bg-l2'] = withAlpha(label, 0.22);
        tokens['--dsw-alias-scrollbar-hover-l1'] = withAlpha(label, 0.26);
        tokens['--dsw-alias-scrollbar-hover-l2'] = withAlpha(label, 0.34);
        tokens['--dsw-alias-switch-thumb'] = isLight ? '#ffffff' : mix(l1, label, 0.25);
        tokens['--dsw-alias-toast-bg'] = toastBg;
        tokens['--dsw-alias-toast-label'] = toastLabel;
        tokens['--dsw-alias-tooltip-bg'] = toastBg;
        tokens['--dsw-alias-onboarding-accent'] = brand;
        tokens['--dsw-alias-onboarding-secondary-fill'] = l1;
        tokens['--dsw-alias-onboarding-card-fill'] = 'color-mix(in srgb, ' + l1 + ' 82%, transparent)';
        tokens['--dsw-alias-onboarding-checkbox-border'] = withAlpha(label, 0.2);

        perMode[mode] = tokens;
      }
      const merged = {};
      for (const name of Object.keys(perMode.light)) {
        merged[name] = { light: perMode.light[name], dark: perMode.dark[name] };
      }
      return merged;
    }

    /* ------------------------------------------------------------------ */
    /* Fixed-dark Raiden anchors                                           */
    /* ------------------------------------------------------------------ */

    const RAIDEN_DARK_ANCHORS = Object.freeze({
      bgBase: '#0B0717',
      bgLayer1: '#151026',
      bgLayer2: '#1E1633',
      bgOverlay: '#261A3E',
      borderL1: '#312249',
      borderL2: '#4D3970',
      brandPrimary: '#B69CFF',
      labelPrimary: '#F4EEFF',
      labelSecondary: '#C1B3DA',
      stateError: '#FF8097',
      stateIdle: '#9585AF',
      stateSuccess: '#79DDB3',
      stateWarn: '#EAC77D',
      sidebarFill: '#0A0616',
    });

    /**
     * One dark palette is used for both native schemes, so the skin stays dark
     * even when DSH itself follows a light OS or profile preference.
     */
    function raidenTokenLayer() {
      const both = (value) => ({ light: value, dark: value });
      const tokens = buildTokens({
        id: 'raiden-fixed-dark',
        light: RAIDEN_DARK_ANCHORS,
        dark: RAIDEN_DARK_ANCHORS,
      });
      // buildTokens intentionally derives some mixes with different weights in
      // its light and dark passes. A fixed-dark skin must not: copy the dark
      // result into BOTH slots so even a light native preference gets this UI.
      for (const name of Object.keys(tokens)) {
        tokens[name] = both(tokens[name].dark);
      }
      tokens['--dsw-alias-bg-base'] = both('#0B0717');
      tokens['--dsw-alias-border-l3'] = both('rgba(234, 199, 125, 0.38)');
      tokens['--dsw-alias-border-l4'] = both('rgba(234, 199, 125, 0.56)');
      tokens['--dsw-menu-surface-fill'] = both('rgba(35, 22, 56, 0.92)');
      tokens['--dsw-alias-card-fill'] = both('#171026');
      tokens['--dsw-alias-card-fill-hover'] = both('#211737');
      tokens['--dsw-alias-card-tile-fill'] = both('rgba(182, 156, 255, 0.08)');
      // Our accent and status fills are light violet / pink / mint, so text and
      // icons painted on those fills need dark ink rather than stock white.
      tokens['--dsw-alias-label-on-color'] = both('#1A102B');
      return tokens;
    }
