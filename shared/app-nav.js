(function () {
  var NAV_ITEMS = [
    { page: 'home', href: '/home', label: 'Home', icon: 'home' },
    { page: 'log', href: '/log', label: 'Log', icon: 'log' },
    { page: 'stats', href: '/stats', label: 'Stats', icon: 'stats' },
    { page: 'you', href: '/you', label: 'You', icon: 'profile' }
  ];

  var NAV_STROKE = '1.75';
  var BOTTOM_NAV_STROKE = '2.5';

  var ICON_PATHS = {
    home: {
      outline:
        '<path d="M4.75 10.5 12 4.25 19.25 10.5V19a1.75 1.75 0 0 1-1.75 1.75H15v-6.75H9V20.75H6.5A1.75 1.75 0 0 1 4.75 19V10.5z" fill="none" stroke="currentColor" stroke-width="' +
        NAV_STROKE +
        '" stroke-linejoin="round" stroke-linecap="round"/>',
      filled:
        '<path d="M12 4.5 4.5 10.75V19a2 2 0 0 0 2 2H9v-7h6v7h2.5a2 2 0 0 0 2-2v-8.25L12 4.5z" fill="currentColor" stroke="currentColor" stroke-width="0" stroke-linejoin="round"/>'
    },
    log: {
      outline:
        '<rect x="5.25" y="5.25" width="13.5" height="13.5" rx="4" fill="none" stroke="currentColor" stroke-width="' +
        NAV_STROKE +
        '" stroke-linejoin="round"/>' +
        '<path d="M8.25 9.25h7.5M8.25 12h7.5M8.25 14.75h5.75" fill="none" stroke="currentColor" stroke-width="' +
        NAV_STROKE +
        '" stroke-linecap="round"/>',
      filled:
        '<rect x="5" y="5" width="14" height="14" rx="4.25" fill="currentColor"/>' +
        '<path d="M8.25 9.25h7.5M8.25 12h7.5M8.25 14.75h5.75" fill="none" stroke="var(--bg-page, #141414)" stroke-width="' +
        NAV_STROKE +
        '" stroke-linecap="round"/>'
    },
    stats: {
      outline:
        '<path d="M5.5 18V10.25M10.5 18V6.25M15.5 18v-5.25M20.5 18V8.25" fill="none" stroke="currentColor" stroke-width="' +
        NAV_STROKE +
        '" stroke-linecap="round" stroke-linejoin="round"/>',
      filled:
        '<path d="M4.75 18.75h2V9.75h-2zm5 0h2V5.75h-2zm5 0h2V8.25h-2zm5 0h2V7.25h-2z" fill="currentColor" stroke="currentColor" stroke-width="0" stroke-linejoin="round"/>'
    },
    profile: {
      outline:
        '<circle cx="12" cy="8.75" r="3.35" fill="none" stroke="currentColor" stroke-width="' +
        NAV_STROKE +
        '"/>' +
        '<path d="M5.25 19.75c0-3.45 3.05-5.75 6.75-5.75s6.75 2.3 6.75 5.75" fill="none" stroke="currentColor" stroke-width="' +
        NAV_STROKE +
        '" stroke-linecap="round" stroke-linejoin="round"/>',
      filled:
        '<circle cx="12" cy="8.75" r="3.35" fill="currentColor"/>' +
        '<path d="M5.25 19.75c0-3.45 3.05-5.75 6.75-5.75s6.75 2.3 6.75 5.75" fill="currentColor"/>'
    },
    start: {
      outline:
        '<rect x="5.25" y="5.25" width="13.5" height="13.5" rx="4" fill="none" stroke="currentColor" stroke-width="' +
        NAV_STROKE +
        '" stroke-linejoin="round"/>' +
        '<path d="M12 8.5v7M8.5 12h7" fill="none" stroke="currentColor" stroke-width="' +
        NAV_STROKE +
        '" stroke-linecap="round"/>',
      filled:
        '<rect x="5" y="5" width="14" height="14" rx="4.25" fill="currentColor"/>' +
        '<path d="M12 8.5v7M8.5 12h7" fill="none" stroke="var(--bg-page, #141414)" stroke-width="' +
        NAV_STROKE +
        '" stroke-linecap="round"/>'
    }
  };

  function iconSvg(name, variant, opts) {
    opts = opts || {};
    var paths = ICON_PATHS[name];
    if (!paths) return '';
    var inner = variant === 'filled' ? paths.filled : paths.outline;
    if (opts.bottomNav) {
      inner = inner.replace(
        new RegExp('stroke-width="' + NAV_STROKE + '"', 'g'),
        'stroke-width="' + BOTTOM_NAV_STROKE + '"'
      );
    }
    return (
      '<svg class="app-nav-icon app-nav-icon--' +
      variant +
      '" width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">' +
      inner +
      '</svg>'
    );
  }

  function navLinkHtml(item, isBottom) {
    var cls = 'app-nav-link';
    if (isBottom) cls += ' app-bottom-nav-link';
    else cls += ' sidebar-link';
    return (
      '<a href="' +
      item.href +
      '" class="' +
      cls +
      '" data-page="' +
      item.page +
      '" aria-label="' +
      item.label +
      '">' +
      iconSvg(item.icon, 'outline', { bottomNav: isBottom }) +
      iconSvg(item.icon, 'filled', { bottomNav: isBottom }) +
      (isBottom
        ? ''
        : '<span class="app-nav-label">' + item.label + '</span>') +
      '</a>'
    );
  }

  function setActiveNav(currentPage) {
      var map = {
      create: 'log',
      log: 'log',
      generate: 'stats',
      coach: 'stats',
      tracking: 'log',
      stats: 'stats',
      explore: 'home',
      init: 'you',
      customize: 'you',
      profile: 'you',
      info: 'home',
      learn: 'home',
      timeline: 'home'
    };
    var active = map[currentPage] || currentPage || '';
    document.querySelectorAll('[data-page]').forEach(function (el) {
      var page = el.getAttribute('data-page');
      var isActive = page === active;
      el.classList.toggle('app-nav-link-active', isActive);
      el.classList.toggle('sidebar-link-active', isActive && el.classList.contains('sidebar-link'));
    });
  }

  function buildSidebarNav() {
    var sidebar = document.getElementById('site-sidebar');
    if (!sidebar) return;
    var nav = sidebar.querySelector('.sidebar-nav');
    if (!nav) return;
    nav.innerHTML = NAV_ITEMS.map(function (item) {
      return navLinkHtml(item, false);
    }).join('');

    var settingsBtn = sidebar.querySelector('.sidebar-settings-trigger');
    if (settingsBtn) {
      var menuIcon =
        '<svg class="app-nav-icon app-nav-icon--outline sidebar-menu-icon" width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">' +
        '<path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" stroke-width="1.75" stroke-linecap="round"/>' +
        '</svg>';
      var imgs = settingsBtn.querySelectorAll('img');
      imgs.forEach(function (img) {
        img.remove();
      });
      if (!settingsBtn.querySelector('.sidebar-menu-icon')) {
        settingsBtn.insertAdjacentHTML('afterbegin', menuIcon);
      }
    }
  }

  function navStartWorkoutHtml() {
    return (
      '<button type="button" class="app-nav-link app-bottom-nav-link app-bottom-nav-start-workout" id="app-nav-start-workout" aria-label="Start workout">' +
      iconSvg('start', 'outline', { bottomNav: true }) +
      iconSvg('start', 'filled', { bottomNav: true }) +
      '</button>'
    );
  }

  function buildBottomNav() {
    if (document.getElementById('app-bottom-nav')) return;
    var nav = document.createElement('nav');
    nav.id = 'app-bottom-nav';
    nav.className = 'app-bottom-nav';
    nav.setAttribute('aria-label', 'Main navigation');
    var html = '';
    NAV_ITEMS.forEach(function (item) {
      html += navLinkHtml(item, true);
      if (item.page === 'log') {
        html += navStartWorkoutHtml();
      }
    });
    nav.innerHTML = html;
    document.body.appendChild(nav);
  }

  function ensurePageTitleChrome() {
    if (!document.querySelector('[data-app-page-title-chrome]')) return;
    if (window.PageTitleChrome) {
      window.PageTitleChrome.init();
      return;
    }
    var s = document.createElement('script');
    s.src = '/shared/page-title-chrome.js?v=16';
    s.async = true;
    s.onload = function () {
      if (window.PageTitleChrome) window.PageTitleChrome.init();
    };
    document.head.appendChild(s);
  }

  function init() {
    buildSidebarNav();
    buildBottomNav();
    var currentPage = document.body.getAttribute('data-current-page') || '';
    setActiveNav(currentPage);
    ensurePageTitleChrome();
    if (window.NotificationBell && typeof window.NotificationBell.init === 'function') {
      var page = document.body.getAttribute('data-current-page') || '';
      if (page !== 'log') {
        window.NotificationBell.init();
      }
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  window.AppNav = { setActiveNav: setActiveNav, NAV_ITEMS: NAV_ITEMS };
})();
