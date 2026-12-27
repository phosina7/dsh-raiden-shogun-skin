/**
 * Exercises the generated Client module against a small in-memory DOM:
 * token override, official slot registrations, stage/chibi insertion, phase
 * tracking, navigation cleanup, and effect disposal.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const source = fs.readFileSync(path.join(root, 'client.js'), 'utf8');

class Element {
  constructor(tag, doc) {
    this.tagName = tag.toUpperCase();
    this.ownerDocument = doc;
    this.attrs = new Map();
    this.children = [];
    this.parentNode = null;
    this.textContent = '';
    this.style = {};
  }

  setAttribute(name, value) {
    this.attrs.set(name, String(value));
    if (name === 'src') this.src = String(value);
    if (name === 'href') this.href = String(value);
  }

  getAttribute(name) {
    return this.attrs.has(name) ? this.attrs.get(name) : null;
  }

  removeAttribute(name) {
    this.attrs.delete(name);
  }

  hasAttribute(name) {
    return this.attrs.has(name);
  }

  append(...nodes) {
    for (const node of nodes) {
      if (node.parentNode !== null) node.remove();
      node.parentNode = this;
      this.children.push(node);
    }
  }

  prepend(...nodes) {
    for (let index = nodes.length - 1; index >= 0; index -= 1) {
      const node = nodes[index];
      if (node.parentNode !== null) node.remove();
      node.parentNode = this;
      this.children.unshift(node);
    }
  }

  remove() {
    if (this.parentNode === null) return;
    const index = this.parentNode.children.indexOf(this);
    if (index >= 0) this.parentNode.children.splice(index, 1);
    this.parentNode = null;
  }

  get parentElement() {
    return this.parentNode;
  }

  get isConnected() {
    let node = this;
    while (node.parentNode !== null) node = node.parentNode;
    return node === this.ownerDocument.html;
  }

  get className() {
    return this.getAttribute('class') || '';
  }

  querySelector(selector) {
    const doc = this.ownerDocument;
    if (selector === ":scope > div") {
      return this.children.find((child) => child.tagName === 'DIV') || null;
    }
    if (this === doc.center && selector === "[class*='root'][data-phase]") {
      return this.children.find((child) => child.className.includes('root') && child.hasAttribute('data-phase')) || null;
    }
    if (this === doc.center && selector === '[data-phase]') {
      return this.querySelector("[class*='root'][data-phase]")
        || this.children.find((child) => child.hasAttribute('data-phase'))
        || null;
    }
    if (this === doc.sidebar && selector === "[data-slot='sidebar']") {
      return doc.sidebarAnchor.parentNode === doc.sidebar ? doc.sidebarAnchor : null;
    }
    if (selector === ":scope > [class*='root']") {
      return this.children.find((child) => child.className.includes('root')) || null;
    }
    throw new Error(`Unexpected Element.querySelector(${selector})`);
  }
}

class FakeDocument {
  constructor() {
    this.html = new Element('html', this);
    this.documentElement = this.html;
    this.head = new Element('head', this);
    this.body = new Element('body', this);
    this.html.append(this.head, this.body);
    this.html.style.colorScheme = 'light';

    this.icon = new Element('link', this);
    this.icon.setAttribute('rel', 'icon');
    this.icon.setAttribute('type', 'image/svg+xml');
    this.icon.setAttribute('href', 'data:image/svg+xml,stock');
    this.head.append(this.icon);

    this.phase = new Element('div', this);
    this.phase.setAttribute('class', 'ConversationRoot_root_abc');
    this.phase.setAttribute('data-phase', 'hero');
    this.center = new Element('div', this);
    this.center.setAttribute('class', 'AppFrame_centerCol_abc');
    this.center.append(this.phase);
    this.sidebarRoot = new Element('div', this);
    this.sidebarRoot.setAttribute('class', 'SidebarRoot_root_abc');
    this.sidebarAnchor = new Element('div', this);
    this.sidebarAnchor.setAttribute('data-slot', 'sidebar');
    this.sidebarAnchor.setAttribute('style', 'display: contents');
    this.sidebar = new Element('div', this);
    this.sidebar.setAttribute('class', 'AppFrame_sidebarCol_abc');
    this.sidebarAnchor.append(this.sidebarRoot);
    this.sidebar.append(this.sidebarAnchor);
    this.body.append(this.center, this.sidebar);
  }

  createElement(tag) {
    return new Element(tag, this);
  }

  querySelector(selector) {
    if (selector === "link[rel~='icon']") return this.icon;
    if (selector === "[class*='centerCol']") return this.center.parentNode === this.body ? this.center : null;
    if (selector === "[class*='sidebarCol']") return this.sidebar.parentNode === this.body ? this.sidebar : null;
    throw new Error(`Unexpected Document.querySelector(${selector})`);
  }
}

const document = new FakeDocument();
const observers = [];
const animationFrames = new Map();
let nextFrame = 1;

class FakeMutationObserver {
  constructor(callback) {
    this.callback = callback;
    this.active = false;
    observers.push(this);
  }

  observe() {
    this.active = true;
  }

  disconnect() {
    this.active = false;
  }
}

const flushFrames = () => {
  const entries = [...animationFrames.entries()];
  animationFrames.clear();
  for (const [, callback] of entries) callback(0);
};

let definition = null;
const sandbox = {
  window: {
    __ModuleLoader__: {
      load(value) {
        definition = value;
      },
    },
  },
  document,
  MutationObserver: FakeMutationObserver,
  requestAnimationFrame(callback) {
    const id = nextFrame;
    nextFrame += 1;
    animationFrames.set(id, callback);
    return id;
  },
  cancelAnimationFrame(id) {
    animationFrames.delete(id);
  },
  console,
};
vm.createContext(sandbox);
vm.runInContext(source, sandbox, { filename: 'client.js' });
assert.ok(definition !== null, 'module loader invoked');
assert.equal(definition.id, 'dsh-raiden-shogun-skin');

const react = {
  createElement(type, props, ...children) {
    return { type, props: props || {}, children };
  },
};
const plugin = definition.factory((name) => {
  assert.equal(name, 'react');
  return react;
});
assert.deepEqual([...plugin.inject], ['theme', 'slots']);

let tokenCall = null;
let tokenDisposed = false;
const effects = [];
const registrations = [];
let ctx;
ctx = {
  theme: {
    overrideTokens(sourceName, tokens) {
      tokenCall = { sourceName, tokens };
      return () => {
        tokenDisposed = true;
      };
    },
  },
  effect(callback, label) {
    const disposer = callback();
    effects.push({ label, disposer });
    return disposer;
  },
  slots: {
    inject(name, setup) {
      const disposer = setup();
      return disposer || (() => {});
    },
    register(options, component) {
      registrations.push({ options, component });
      return () => {};
    },
  },
};

plugin.apply(ctx);

assert.equal(tokenCall.sourceName, 'dsh-raiden-shogun-skin');
for (const [name, value] of Object.entries(tokenCall.tokens)) {
  assert.equal(value.light, value.dark, `${name} identical in both modes`);
}
assert.equal(tokenCall.tokens['--dsw-alias-bg-base'].dark, '#0B0717');

assert.deepEqual(registrations.map((entry) => entry.options.name), [
  'sidebar.brand.mark',
  'conversation.hero.brand.mark',
]);
for (const entry of registrations) {
  assert.equal(entry.options.priority, -100);
  const mark = entry.component({ size: 34 });
  assert.equal(mark.type, 'img');
  assert.equal(mark.props.src, '/skin-assets/raiden-shogun/raiden-electro.webp');
  assert.equal(mark.props.style.width, '34px');
  assert.equal(mark.props.alt, '');
}

assert.ok(document.body.hasAttribute('data-dsh-raiden-shogun'));
assert.ok(document.body.hasAttribute('data-ds-dark-theme'));
assert.equal(document.body.getAttribute('data-rsh-phase'), 'hero');
assert.equal(document.head.children.filter((child) => child.tagName === 'STYLE').length, 1);
assert.equal(document.icon.getAttribute('href'), '/skin-assets/raiden-shogun/favicon.png');
assert.equal(document.icon.getAttribute('type'), 'image/png');

const stage = document.center.children[0];
assert.ok(stage.hasAttribute('data-rsh-stage'));
assert.equal(stage.parentElement, document.center);
assert.deepEqual(stage.children.map((child) => [child.tagName, child.getAttribute('data-rsh-art'), child.src]), [
  ['IMG', 'bg', '/skin-assets/raiden-shogun/raiden-bg.jpg'],
  ['IMG', 'full', '/skin-assets/raiden-shogun/raiden-full.png'],
]);
const chibi = document.sidebarRoot.children.at(-1);
assert.ok(chibi.hasAttribute('data-rsh-chibi'));
assert.equal(chibi.src, '/skin-assets/raiden-shogun/raiden-chibi.webp');
assert.equal(chibi.parentElement, document.sidebarRoot);
assert.equal(document.sidebarAnchor.children.includes(chibi), false);
assert.equal(observers.length, 1);
assert.equal(observers[0].active, true);

// Phase changes are projected for CSS and the stage follows a remounted column.
document.phase.setAttribute('data-phase', 'active');
observers[0].callback();
flushFrames();
assert.equal(document.body.getAttribute('data-rsh-phase'), 'active');

// If the native presenter removes the dark attribute, the fixed-dark skin restores it.
document.body.removeAttribute('data-ds-dark-theme');
observers[0].callback();
flushFrames();
assert.ok(document.body.hasAttribute('data-ds-dark-theme'));

document.center.remove();
document.phase.setAttribute('data-phase', 'other');
observers[0].callback();
flushFrames();
assert.equal(stage.isConnected, false);
assert.equal(document.body.hasAttribute('data-rsh-phase'), false);

document.body.append(document.center);
observers[0].callback();
flushFrames();
assert.equal(document.center.children[0], stage);
assert.equal(stage.isConnected, true);

// Every effect disposes cleanly and restores the stock DOM state.
for (const effect of effects.reverse()) effect.disposer();
assert.equal(tokenDisposed, true);
assert.equal(document.body.hasAttribute('data-dsh-raiden-shogun'), false);
assert.equal(document.body.hasAttribute('data-rsh-phase'), false);
assert.equal(document.body.hasAttribute('data-ds-dark-theme'), false);
assert.equal(document.head.children.some((child) => child.hasAttribute('data-rsh-skin-style')), false);
assert.equal(stage.isConnected, false);
assert.equal(chibi.isConnected, false);
assert.equal(observers[0].active, false);
assert.equal(document.icon.getAttribute('href'), 'data:image/svg+xml,stock');
assert.equal(document.icon.getAttribute('type'), 'image/svg+xml');

console.log('PASS runtime apply, slots, stage/chibi insertion, phase sync, and cleanup');
