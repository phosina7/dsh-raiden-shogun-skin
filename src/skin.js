    const React = require('react');
    const h = React.createElement;

    const SOURCE = 'dsh-raiden-shogun-skin';
    const OWNER = 'raiden-shogun-skin';
    const BODY_ATTR = 'data-dsh-raiden-shogun';
    const ASSET_ROOT = '/skin-assets/raiden-shogun';
    const ART = Object.freeze({
      background: ASSET_ROOT + '/raiden-bg.jpg',
      full: ASSET_ROOT + '/raiden-full.png',
      chibi: ASSET_ROOT + '/raiden-chibi.webp',
      electro: ASSET_ROOT + '/raiden-electro.webp',
      favicon: ASSET_ROOT + '/favicon.png',
    });
    const CSS = __RAIDEN_SKIN_CSS__;

    /**
     * Official single-occupant slot component. It replaces the stock brand
     * glyph in the sidebar and the blank-session headline, while keeping the
     * surrounding native controls and text intact.
     */
    function ElectroMark(props) {
      const requested = Number(props.size);
      const size = Number.isFinite(requested) ? Math.max(16, Math.min(96, requested)) : 24;
      return h('img', {
        src: ART.electro,
        alt: '',
        width: size,
        height: size,
        draggable: false,
        decoding: 'async',
        'aria-hidden': 'true',
        className: 'rsh-electro-mark',
        'data-rsh-mark': size > 28 ? 'hero' : 'sidebar',
        style: { width: size + 'px', height: size + 'px' },
      });
    }

    function installSkin() {
      const body = document.body;
      const previousBody = body.getAttribute(BODY_ATTR);

      const style = document.createElement('style');
      style.setAttribute('data-rsh-skin-style', '');
      style.textContent = CSS;

      const stage = document.createElement('div');
      stage.setAttribute('data-rsh-stage', '');
      stage.setAttribute('data-rsh-owner', OWNER);
      stage.setAttribute('aria-hidden', 'true');

      const background = document.createElement('img');
      background.setAttribute('data-rsh-art', 'bg');
      background.src = ART.background;
      background.alt = '';
      background.draggable = false;
      background.decoding = 'async';

      const full = document.createElement('img');
      full.setAttribute('data-rsh-art', 'full');
      full.src = ART.full;
      full.alt = '';
      full.draggable = false;
      full.decoding = 'async';

      stage.append(background, full);

      const chibi = document.createElement('img');
      chibi.setAttribute('data-rsh-chibi', '');
      chibi.setAttribute('data-rsh-owner', OWNER);
      chibi.setAttribute('aria-hidden', 'true');
      chibi.src = ART.chibi;
      chibi.alt = '';
      chibi.draggable = false;
      chibi.decoding = 'async';

      const originalIcon = document.querySelector("link[rel~='icon']");
      let previousIcon = null;
      let createdIcon = null;
      if (originalIcon !== null) {
        previousIcon = {
          href: originalIcon.getAttribute('href'),
          type: originalIcon.getAttribute('type'),
        };
        originalIcon.setAttribute('href', ART.favicon);
        originalIcon.setAttribute('type', 'image/png');
      } else {
        createdIcon = document.createElement('link');
        createdIcon.setAttribute('rel', 'icon');
        createdIcon.setAttribute('type', 'image/png');
        createdIcon.setAttribute('href', ART.favicon);
        document.head.append(createdIcon);
      }

      body.setAttribute(BODY_ATTR, '');
      // DSH gates several base tokens (menu surface, card fill, syntax colors,
      // icon ink, etc.) on this attribute rather than on the active token list.
      // Project dark while this one-scheme skin is active, independent of the
      // native light/dark preference.
      if (!body.hasAttribute('data-ds-dark-theme')) body.setAttribute('data-ds-dark-theme', '');
      document.head.append(style);

      let frame = 0;
      let disposed = false;

      const sync = () => {
        frame = 0;
        if (disposed) return;

        const center = document.querySelector("[class*='centerCol']");
        if (center !== null) {
          if (stage.parentElement !== center) center.prepend(stage);
        } else if (stage.isConnected) {
          stage.remove();
        }

        let phase = '';
        if (center !== null) {
          const phaseRoot = center.querySelector("[class*='root'][data-phase]")
            || center.querySelector('[data-phase]');
          if (phaseRoot !== null) phase = phaseRoot.getAttribute('data-phase') || '';
        }
        if (phase === 'hero' || phase === 'active' || phase === 'settling') {
          if (body.getAttribute('data-rsh-phase') !== phase) body.setAttribute('data-rsh-phase', phase);
        } else if (body.hasAttribute('data-rsh-phase')) {
          body.removeAttribute('data-rsh-phase');
        }

        if (!body.hasAttribute('data-ds-dark-theme')) body.setAttribute('data-ds-dark-theme', '');

        const sidebar = document.querySelector("[class*='sidebarCol']");
        let sidebarRoot = null;
        if (sidebar !== null) {
          const anchor = sidebar.querySelector("[data-slot='sidebar']");
          if (anchor !== null) {
            sidebarRoot = anchor.querySelector(":scope > [class*='root']");
          }
          if (sidebarRoot === null) {
            sidebarRoot = sidebar.querySelector(":scope > [class*='root']");
          }
        }
        if (sidebarRoot !== null) {
          if (chibi.parentElement !== sidebarRoot) sidebarRoot.append(chibi);
        } else if (chibi.isConnected) {
          chibi.remove();
        }
      };

      const schedule = () => {
        if (frame === 0 && !disposed) frame = requestAnimationFrame(sync);
      };

      const observer = new MutationObserver(schedule);
      observer.observe(body, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ['data-phase', 'data-ds-dark-theme'],
      });
      sync();

      return () => {
        disposed = true;
        if (frame !== 0) cancelAnimationFrame(frame);
        observer.disconnect();
        stage.remove();
        chibi.remove();
        style.remove();
        body.removeAttribute('data-rsh-phase');
        // If the resolved native preference is dark, leave the host's dark
        // attribute in place. Otherwise remove the one this effect projected;
        // the ThemePresenter owns the attribute again from here.
        if (document.documentElement.style.colorScheme !== 'dark') {
          body.removeAttribute('data-ds-dark-theme');
        }
        if (previousBody === null) body.removeAttribute(BODY_ATTR);
        else body.setAttribute(BODY_ATTR, previousBody);

        if (createdIcon !== null) {
          createdIcon.remove();
        } else if (originalIcon !== null && originalIcon.getAttribute('href') === ART.favicon) {
          if (previousIcon.href === null) originalIcon.removeAttribute('href');
          else originalIcon.setAttribute('href', previousIcon.href);
          if (previousIcon.type === null) originalIcon.removeAttribute('type');
          else originalIcon.setAttribute('type', previousIcon.type);
        }
      };
    }

    function apply(ctx) {
      // Fixed dark: the same Raiden palette is installed for both native schemes.
      ctx.effect(
        () => ctx.theme.overrideTokens(SOURCE, raidenTokenLayer()),
        'raiden-shogun: fixed-dark palette',
      );
      ctx.effect(installSkin, 'raiden-shogun: artwork and chrome');

      ctx.slots.inject('sidebar.brand.mark', () =>
        ctx.slots.register({ name: 'sidebar.brand.mark', priority: -100 }, ElectroMark),
      );
      ctx.slots.inject('conversation.hero.brand.mark', () =>
        ctx.slots.register({ name: 'conversation.hero.brand.mark', priority: -100 }, ElectroMark),
      );
    }

    return { inject: ['theme', 'slots'], apply };
