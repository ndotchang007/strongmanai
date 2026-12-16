(function () {
  var COLLAPSE_AT = 2;
  var EXPAND_AT = 1;
  var LARGE_FADE_MS = 75;
  var LOCK_MS = LARGE_FADE_MS + 55;
  var raf = 0;
  var bound = false;
  var collapsed = false;
  var lockUntil = 0;
  var lastScrollY = 0;

  function pageUsesMainWrapScroll() {
    return (
      document.body.getAttribute('data-current-page') === 'home' &&
      !document.body.classList.contains('dash-today-more-open')
    );
  }

  function scrollRoot() {
    if (pageUsesMainWrapScroll()) {
      return document.querySelector('body[data-current-page="home"] .main-wrap');
    }
    return window;
  }

  function readScrollTop() {
    var root = scrollRoot();
    if (root && root !== window) return root.scrollTop || 0;
    return window.scrollY || document.documentElement.scrollTop || 0;
  }

  function titleEl(chrome) {
    return chrome.querySelector('[data-app-page-title]');
  }

  var PROFILE_SVG =
    '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<circle cx="12" cy="8.75" r="3.35"/>' +
    '<path d="M5.25 19.75c0-3.45 3.05-5.75 6.75-5.75s6.75 2.3 6.75 5.75"/>' +
    '</svg>';

  function ensureProfileButton(chrome) {
    var tools = chrome.querySelector(':scope > .app-page-title-chrome__tools');
    if (!tools) {
      var row = chrome.querySelector('.app-page-title-chrome__row');
      tools = row && row.querySelector('.app-page-title-chrome__tools');
    }
    if (!tools) {
      tools = document.createElement('div');
      tools.className = 'app-page-title-chrome__tools';
    }
    if (tools.parentElement !== chrome) {
      chrome.appendChild(tools);
    }
    if (tools.querySelector('.app-page-title-chrome__profile')) return;
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'app-page-title-chrome__profile';
    btn.disabled = true;
    btn.setAttribute('aria-label', 'Profile');
    btn.setAttribute('aria-disabled', 'true');
    btn.setAttribute('tabindex', '-1');
    btn.title = 'Profile (coming soon)';
    btn.innerHTML = PROFILE_SVG;
    tools.appendChild(btn);
  }

  function largeTitle(chrome) {
    return chrome.querySelector('.app-page-title-chrome__title-large, [data-app-page-title]');
  }

  function smallTitle(chrome) {
    return chrome.querySelector('.app-page-title-chrome__title-small');
  }

  function ensureDualHeaders(chrome) {
    var stack = chrome.querySelector('.app-page-title-chrome__titles');
    if (!stack) {
      var legacy = chrome.querySelector('.app-page-title-chrome__title-stack');
      if (legacy) {
        legacy.classList.add('app-page-title-chrome__titles');
        stack = legacy;
      }
    }

    if (stack && smallTitle(chrome)) {
      var lg0 = largeTitle(chrome);
      if (lg0) {
        lg0.classList.add('app-page-title-chrome__title-large');
        lg0.classList.remove('app-page-title-chrome__title--expanded');
      }
      return;
    }

    var primary = titleEl(chrome);
    if (!primary) return;

    if (!stack) {
      stack = document.createElement('div');
      stack.className = 'app-page-title-chrome__titles';
      var parent = primary.parentNode;
      parent.insertBefore(stack, primary);
      stack.appendChild(primary);
    }

    primary.classList.add('app-page-title-chrome__title-large');
    primary.classList.remove('app-page-title-chrome__title--expanded');
    primary.setAttribute('aria-hidden', 'false');

    var oldCompact = stack.querySelector('.app-page-title-chrome__title--compact, .app-page-title-chrome__title-small');
    if (oldCompact && oldCompact.tagName === 'P') {
      var repl = document.createElement('h1');
      repl.className = 'app-page-title-chrome__title-small';
      repl.textContent = oldCompact.textContent;
      repl.setAttribute('aria-hidden', 'true');
      oldCompact.replaceWith(repl);
      return;
    }

    if (!smallTitle(chrome)) {
      var small = document.createElement('h1');
      small.className = 'app-page-title-chrome__title-small';
      small.setAttribute('aria-hidden', 'true');
      small.textContent = primary.textContent || '';
      stack.appendChild(small);
    }
  }

  function syncTitleText(chrome, text) {
    if (!text) return;
    var expanded = largeTitle(chrome);
    var compact = smallTitle(chrome);
    if (expanded) expanded.textContent = text;
    if (compact) compact.textContent = text;
  }

  function syncTitleA11y(chrome) {
    var expanded = largeTitle(chrome);
    var compact = smallTitle(chrome);
    var compactLive = chrome.classList.contains('is-bar-compact');
    if (expanded) expanded.setAttribute('aria-hidden', compactLive ? 'true' : 'false');
    if (compact) compact.setAttribute('aria-hidden', compactLive ? 'false' : 'true');
  }

  function applyBarCompact(chrome, compact) {
    chrome.classList.toggle('is-bar-compact', compact);
    document.body.classList.toggle('app-title-chrome-collapsed', compact);
  }

  function setChromeState(chrome, nextCollapsed) {
    if (collapsed === nextCollapsed) return;
    if (Date.now() < lockUntil) return;
    collapsed = nextCollapsed;
    lockUntil = Date.now() + LOCK_MS;

    if (collapsed) {
      chrome.classList.remove('is-expanded');
      chrome.classList.add('is-collapsed');
      syncTitleA11y(chrome);
      window.setTimeout(function () {
        if (!collapsed) return;
        applyBarCompact(chrome, true);
        syncTitleA11y(chrome);
      }, LARGE_FADE_MS);
      return;
    }

    applyBarCompact(chrome, false);
    chrome.classList.remove('is-collapsed');
    chrome.classList.add('is-expanded');
    syncTitleA11y(chrome);
  }

  function syncFromScroll() {
    if (Date.now() < lockUntil) return;
    var chrome = document.querySelector('[data-app-page-title-chrome]');
    if (!chrome) return;
    var y = Math.max(0, readScrollTop());
    var scrollingUp = y < lastScrollY - 0.5;
    lastScrollY = y;

    if (!collapsed && y > COLLAPSE_AT) {
      setChromeState(chrome, true);
      return;
    }
    if (collapsed && y <= EXPAND_AT && (y < 1 || scrollingUp)) {
      setChromeState(chrome, false);
    }
  }

  function tick() {
    raf = 0;
    syncFromScroll();
  }

  function onScroll() {
    if (raf) return;
    raf = window.requestAnimationFrame(tick);
  }

  function bind() {
    var chrome = document.querySelector('[data-app-page-title-chrome]');
    if (!chrome) return;

    ensureDualHeaders(chrome);
    ensureProfileButton(chrome);
    syncTitleText(chrome, titleEl(chrome) && titleEl(chrome).textContent);

    if (bound) {
      syncFromScroll();
      return;
    }
    bound = true;
    collapsed = chrome.classList.contains('is-collapsed');
    lastScrollY = readScrollTop();
    if (!chrome.classList.contains('is-collapsed') && !chrome.classList.contains('is-expanded')) {
      chrome.classList.add('is-expanded');
    }
    collapsed = chrome.classList.contains('is-collapsed');
    applyBarCompact(chrome, chrome.classList.contains('is-bar-compact'));
    syncTitleA11y(chrome);

    var root = scrollRoot();
    if (root && root !== window) {
      root.addEventListener('scroll', onScroll, { passive: true });
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });

    syncFromScroll();
    if (readScrollTop() > COLLAPSE_AT) {
      var c = document.querySelector('[data-app-page-title-chrome]');
      if (c) {
        collapsed = true;
        applyBarCompact(c, true);
        c.classList.remove('is-expanded');
        c.classList.add('is-collapsed');
        syncTitleA11y(c);
      }
    }
  }

  function init() {
    if (!document.body.hasAttribute('data-current-page')) return;
    bind();
  }

  window.PageTitleChrome = {
    init: init,
    refresh: function () {
      var chrome = document.querySelector('[data-app-page-title-chrome]');
      if (chrome) {
        ensureDualHeaders(chrome);
        ensureProfileButton(chrome);
        syncTitleText(chrome, titleEl(chrome) && titleEl(chrome).textContent);
      }
      if (Date.now() >= lockUntil) syncFromScroll();
    },
    setTitle: function (text) {
      var chrome = document.querySelector('[data-app-page-title-chrome]');
      if (!chrome) return;
      ensureDualHeaders(chrome);
      syncTitleText(chrome, text);
    }
  };
})();
