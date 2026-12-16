/**
 * Fixed app appearance: Signal (black, orange, white).
 * document.documentElement[data-theme] is always "signal".
 */
(function () {
  var STORAGE_KEY = "strongman-home-theme";
  var FIXED_THEME = "signal";

  function applyDocumentTheme() {
    document.documentElement.setAttribute("data-theme", FIXED_THEME);
    document.documentElement.style.colorScheme = "dark";
    try {
      var stored = localStorage.getItem(STORAGE_KEY);
      if (stored && stored !== FIXED_THEME) {
        localStorage.removeItem(STORAGE_KEY);
      }
    } catch (e) {}
  }

  function getStoredTheme() {
    return FIXED_THEME;
  }

  function getEffectiveTheme() {
    return FIXED_THEME;
  }

  function setThemePreference() {
    applyDocumentTheme();
  }

  applyDocumentTheme();

  window.StrongmanTheme = {
    STORAGE_KEY: STORAGE_KEY,
    getStoredTheme: getStoredTheme,
    getEffectiveTheme: getEffectiveTheme,
    applyDocumentTheme: applyDocumentTheme,
    setThemePreference: setThemePreference,
  };

  window.getStoredTheme = getStoredTheme;
  window.getEffectiveTheme = getEffectiveTheme;
  window.applyDocumentTheme = applyDocumentTheme;

  (function maintenanceGate() {
    try {
      if (window.location.protocol === 'file:') return;
      var path = (window.location.pathname || '/').replace(/\/+$/, '') || '/';
      if (path === '/maintenance' || path === '/maintenance.html') return;
    } catch (e) {
      return;
    }
    var host = '';
    try {
      host = (window.location.hostname || '').toLowerCase();
    } catch (e) {}
    var base =
      host === 'localhost' || host === '127.0.0.1'
        ? 'http://127.0.0.1:8080/api/v1'
        : 'https://strongmanai-api.onrender.com/api/v1';
    fetch(base + '/status', { credentials: 'omit' })
      .then(function (r) {
        return r.json();
      })
      .then(function (data) {
        if (data && data.maintenance) {
          window.location.replace('/maintenance');
        }
      })
      .catch(function () {});
  })();
})();
