'use strict';

/**
 * Injected into every page opened by the publisher agent.
 * Replaces the native cursor with a larger glowing "AI assistant" pointer that
 * follows the mouse and shows a "AI助手操作中" badge underneath.
 * Exposes window.__gsAiCursor.setActive(bool) so the agent can pause it
 * (for example while the human is scanning the login QR code).
 */
const AI_CURSOR_INIT_SCRIPT = `(() => {
  if (window.__gsAiCursor && window.__gsAiCursor.ready) return;

  const STYLE = [
    ':host{all:initial;position:fixed;left:0;top:0;width:0;height:0;z-index:2147483646;pointer-events:none;}',
    '.gs-root{position:fixed;left:0;top:0;width:0;height:0;z-index:2147483646;pointer-events:none;opacity:0;transition:opacity .18s ease, transform .16s cubic-bezier(.22,.8,.26,1);will-change:transform,opacity;}',
    '.gs-root.gs-on{opacity:1;}',
    '.gs-halo{position:absolute;left:-30px;top:-30px;width:64px;height:64px;border-radius:999px;background:radial-gradient(circle,rgba(255,214,120,.62) 0%,rgba(255,176,80,.32) 42%,rgba(255,176,80,0) 72%);animation:gs-pulse 1.8s ease-in-out infinite;}',
    '.gs-arrow{position:absolute;left:-2px;top:-2px;width:40px;height:40px;filter:drop-shadow(0 0 4px rgba(255,232,170,.95)) drop-shadow(0 0 12px rgba(255,170,60,.75));transition:transform .12s ease;transform-origin:6px 4px;}',
    '.gs-root.gs-down .gs-arrow{transform:scale(.84);}',
    '.gs-label{position:absolute;left:24px;top:34px;display:flex;align-items:center;gap:6px;padding:5px 10px;border-radius:999px;background:rgba(34,23,18,.92);color:#fff7e6;font:600 12px/1.2 -apple-system,BlinkMacSystemFont,"PingFang SC","Microsoft YaHei",sans-serif;letter-spacing:.02em;white-space:nowrap;border:1px solid rgba(242,201,107,.65);box-shadow:0 6px 18px rgba(0,0,0,.35),0 0 16px rgba(255,190,90,.5);}',
    '.gs-dot{width:6px;height:6px;border-radius:999px;background:#ffd166;box-shadow:0 0 8px #ffc24a;animation:gs-blink 1.1s ease-in-out infinite;}',
    '@keyframes gs-pulse{0%,100%{transform:scale(.86);opacity:.8;}50%{transform:scale(1.14);opacity:1;}}',
    '@keyframes gs-blink{0%,100%{opacity:1;}50%{opacity:.35;}}'
  ].join('');

  const CURSOR_CLASS = 'gs-ai-cursor-on';
  let host = null;
  let root = null;
  let active = true;
  let mounted = false;
  let moved = false;
  let x = -200;
  let y = -200;

  const applyNativeCursor = () => {
    if (!document.documentElement) return;
    document.documentElement.classList.toggle(CURSOR_CLASS, active);
  };

  const render = () => {
    if (!root) return;
    root.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0)';
  };

  const mount = () => {
    if (mounted || !document.body || !document.documentElement) return;
    mounted = true;

    const nativeStyle = document.createElement('style');
    nativeStyle.id = 'gs-ai-cursor-native-style';
    nativeStyle.textContent =
      'html.' + CURSOR_CLASS + ',html.' + CURSOR_CLASS + ' *{cursor:none !important;}';
    (document.head || document.documentElement).appendChild(nativeStyle);

    host = document.createElement('div');
    host.id = 'gs-ai-cursor-host';
    const shadow = host.attachShadow({ mode: 'open' });
    shadow.innerHTML =
      '<style>' + STYLE + '</style>' +
      '<div class="gs-root">' +
        '<div class="gs-halo"></div>' +
        '<svg class="gs-arrow" viewBox="0 0 28 28" width="40" height="40" aria-hidden="true">' +
          '<defs><linearGradient id="gs-grad" x1="0" y1="0" x2="1" y2="1">' +
            '<stop offset="0" stop-color="#fff9ea"/><stop offset=".55" stop-color="#f3ca6d"/><stop offset="1" stop-color="#b5651d"/>' +
          '</linearGradient></defs>' +
          '<path d="M4.2 2.4 L4.2 22.6 L9.6 17.5 L13.2 25.4 L16.7 23.8 L13.1 16 L20.6 16 Z" fill="url(#gs-grad)" stroke="#2b1a12" stroke-width="1.5" stroke-linejoin="round"/>' +
        '</svg>' +
        '<div class="gs-label"><span class="gs-dot"></span>AI助手操作中</div>' +
      '</div>';
    root = shadow.querySelector('.gs-root');
    document.documentElement.appendChild(host);
    applyNativeCursor();
    render();
    if (active && moved) root.classList.add('gs-on');
  };

  window.addEventListener('mousemove', (event) => {
    x = event.clientX;
    y = event.clientY;
    moved = true;
    mount();
    if (!root) return;
    if (active) root.classList.add('gs-on');
    render();
  }, { capture: true, passive: true });

  window.addEventListener('mousedown', () => {
    if (root) root.classList.add('gs-down');
  }, true);

  window.addEventListener('mouseup', () => {
    if (!root) return;
    setTimeout(() => { if (root) root.classList.remove('gs-down'); }, 120);
  }, true);

  window.__gsAiCursor = {
    ready: true,
    setActive(flag) {
      active = !!flag;
      mount();
      applyNativeCursor();
      if (!root) return;
      if (active) {
        if (moved) root.classList.add('gs-on');
      } else {
        root.classList.remove('gs-on');
      }
    },
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mount, { once: true });
  } else {
    mount();
  }
})();`;

module.exports = { AI_CURSOR_INIT_SCRIPT };
