(function () {
  var loginPanel = document.getElementById('auth-panel-login');
  var signupPanel = document.getElementById('auth-panel-signup');
  var authStage = document.querySelector('.auth-stage');
  var switchLoginBtn = document.getElementById('auth-switch-login');
  var switchSignupBtn = document.getElementById('auth-switch-signup');

  var loginForm = document.getElementById('login-form');
  var signupForm = document.getElementById('signup-form');
  var loginErrorEl = document.getElementById('login-error');
  var signupErrorEl = document.getElementById('signup-error');
  var loginSubmit = document.getElementById('login-submit');
  var signupSubmit = document.getElementById('signup-submit');

  var credentialInput = document.getElementById('credential');
  var loginPassword = document.getElementById('login-password');

  var signupUsername = document.getElementById('signup-username');
  var signupEmail = document.getElementById('signup-email');
  var signupPassword = document.getElementById('signup-password');
  var signupConfirm = document.getElementById('signup-confirm');
  var signupLabels = {
    username: document.getElementById('signup-username-label'),
    email: document.getElementById('signup-email-label'),
    password: document.getElementById('signup-password-label'),
    confirm: document.getElementById('signup-confirm-label')
  };

  var PENDING_VERIFY_KEY = 'strongmanai_pending_verify_email';
  var activePanel = 'login';
  var panelTransitionMs = 360;
  var REQ_STAR_HTML = ' <span class="auth-req" aria-hidden="true">*</span>';

  function getInitialPanel() {
    var path = window.location.pathname.replace(/\/$/, '') || '/';
    if (path.endsWith('/signup')) return 'signup';
    var q = new URLSearchParams(window.location.search);
    if (q.get('signup') === '1' || q.get('mode') === 'signup') return 'signup';
    return 'login';
  }

  function syncUrlForPanel(panel) {
    try {
      var u = new URL(window.location.href);
      u.pathname = panel === 'signup' ? '/signup' : '/login';
      u.search = '';
      window.history.replaceState({}, '', u.pathname + u.search);
    } catch (e) {}
  }

  function updateTitle(panel) {
    document.title =
      panel === 'signup' ? 'Create account – Strongman AI' : 'Sign in – Strongman AI';
  }

  function syncLoginSubmitEnabled() {
    if (!loginSubmit || !credentialInput || !loginPassword) return;
    var loginReady =
      credentialInput.value.trim().length > 0 && loginPassword.value.length > 0;
    loginSubmit.disabled = !loginReady;
  }

  function stripReqStars(label) {
    if (!label) return;
    var stars = label.querySelectorAll('.auth-req');
    for (var i = 0; i < stars.length; i++) stars[i].remove();
  }

  function ensureReqStar(label) {
    if (!label) return;
    if (!label.querySelector('.auth-req')) {
      label.insertAdjacentHTML('beforeend', REQ_STAR_HTML);
    }
  }

  function clearSignupRequiredStars() {
    Object.keys(signupLabels).forEach(function (key) {
      stripReqStars(signupLabels[key]);
    });
  }

  function starAllSignupFields() {
    Object.keys(signupLabels).forEach(function (key) {
      ensureReqStar(signupLabels[key]);
    });
  }

  function setPanel(panel, opts) {
    opts = opts || {};
    var next = panel === 'signup' ? 'signup' : 'login';
    var prev = activePanel;
    var instant = opts.instant === true || prev === next;

    updateTitle(next);
    document.body.setAttribute('data-auth-panel', next);
    if (!opts.skipUrl) syncUrlForPanel(next);

    function activate() {
      activePanel = next;
      if (loginPanel) {
        loginPanel.classList.toggle('is-active', next === 'login');
        loginPanel.setAttribute('aria-hidden', next === 'login' ? 'false' : 'true');
      }
      if (signupPanel) {
        signupPanel.classList.toggle('is-active', next === 'signup');
        signupPanel.setAttribute('aria-hidden', next === 'signup' ? 'false' : 'true');
      }
      if (authStage) authStage.classList.remove('is-switching');
      if (next === 'signup') {
        clearSignupRequiredStars();
        hideSignupError();
      }
      if (opts.focus === true) {
        window.requestAnimationFrame(function () {
          var id = next === 'signup' ? 'signup-username' : 'credential';
          var el = document.getElementById(id);
          if (el && typeof el.focus === 'function') {
            try {
              el.focus({ preventScroll: true });
            } catch (e) {
              el.focus();
            }
          }
        });
      }
    }

    if (instant) {
      activate();
      return;
    }

    if (authStage) {
      var current = prev === 'signup' ? signupPanel : loginPanel;
      if (current) {
        authStage.style.minHeight = current.offsetHeight + 'px';
      }
      authStage.classList.add('is-switching');
    }

    if (loginPanel) {
      loginPanel.classList.remove('is-active');
      loginPanel.setAttribute('aria-hidden', 'true');
    }
    if (signupPanel) {
      signupPanel.classList.remove('is-active');
      signupPanel.setAttribute('aria-hidden', 'true');
    }

    window.setTimeout(function () {
      activate();
      window.requestAnimationFrame(function () {
        if (!authStage) return;
        var shown = next === 'signup' ? signupPanel : loginPanel;
        if (shown) authStage.style.minHeight = shown.offsetHeight + 'px';
        window.setTimeout(function () {
          if (authStage) authStage.style.minHeight = '';
        }, panelTransitionMs);
      });
    }, panelTransitionMs * 0.55);
  }

  function showLoginError(msg) {
    if (loginErrorEl) {
      loginErrorEl.textContent = msg;
      loginErrorEl.hidden = false;
    }
  }

  function hideLoginError() {
    if (loginErrorEl) {
      loginErrorEl.textContent = '';
      loginErrorEl.hidden = true;
    }
  }

  function showSignupError(msg) {
    if (signupErrorEl) {
      signupErrorEl.textContent = msg;
      signupErrorEl.hidden = false;
    }
  }

  function hideSignupError() {
    if (signupErrorEl) {
      signupErrorEl.textContent = '';
      signupErrorEl.hidden = true;
    }
  }

  /** Internal path only — avoids open redirects. */
  function readSafeNextPath() {
    try {
      var q = new URLSearchParams(window.location.search);
      var n = q.get('next');
      if (n && n.charAt(0) === '/' && n.indexOf('//') !== 0) {
        return n;
      }
    } catch (e) {}
    return null;
  }

  function goLogin() {
    hideLoginError();
    hideSignupError();
    clearSignupRequiredStars();
    setPanel('login', { focus: true });
  }

  function goSignup() {
    hideLoginError();
    hideSignupError();
    clearSignupRequiredStars();
    setPanel('signup', { focus: true });
  }

  if (switchLoginBtn) switchLoginBtn.addEventListener('click', goLogin);
  if (switchSignupBtn) switchSignupBtn.addEventListener('click', goSignup);

  if (credentialInput) {
    credentialInput.addEventListener('input', syncLoginSubmitEnabled);
    credentialInput.addEventListener('change', syncLoginSubmitEnabled);
  }
  if (loginPassword) {
    loginPassword.addEventListener('input', syncLoginSubmitEnabled);
    loginPassword.addEventListener('change', syncLoginSubmitEnabled);
  }

  [signupUsername, signupEmail, signupPassword, signupConfirm].forEach(function (el) {
    if (!el) return;
    el.addEventListener('input', function () {
      if (signupErrorEl && !signupErrorEl.hidden) {
        clearSignupRequiredStars();
        hideSignupError();
      }
    });
  });

  setPanel(getInitialPanel(), { skipUrl: true, instant: true });
  syncLoginSubmitEnabled();

  if (typeof window.isLoggedIn === 'function' && window.isLoggedIn()) {
    var u = typeof window.getCurrentUser === 'function' ? window.getCurrentUser() : null;
    window.location.href =
      typeof window.resolvePostAuthPath === 'function'
        ? window.resolvePostAuthPath(u, readSafeNextPath())
        : readSafeNextPath() || '/home';
  }

  if (loginForm) {
    loginForm.addEventListener('submit', function (e) {
      e.preventDefault();
      hideLoginError();

      var credential = credentialInput ? credentialInput.value.trim() : '';
      var password = loginPassword ? loginPassword.value : '';

      if (!credential || !password) {
        showLoginError('Please enter email and password.');
        syncLoginSubmitEnabled();
        return;
      }

      var body = { email: credential, password: password };

      if (loginSubmit) loginSubmit.disabled = true;

      window
        .apiPost('/users/login', body)
        .then(function (res) {
          return res.json().then(function (data) {
            if (res.ok) {
              window.setCurrentUser(data);
              window.location.href =
                typeof window.resolvePostAuthPath === 'function'
                  ? window.resolvePostAuthPath(data, readSafeNextPath())
                  : readSafeNextPath() || '/home';
            } else {
              if (data.code === 'EMAIL_NOT_VERIFIED' && data.email) {
                showLoginError(data.error || 'Please verify your email before signing in.');
                var wrap = document.getElementById('login-resend-wrap');
                if (!wrap && loginForm) {
                  wrap = document.createElement('p');
                  wrap.id = 'login-resend-wrap';
                  wrap.className = 'auth-panel-desc';
                  var btn = document.createElement('button');
                  btn.type = 'button';
                  btn.className = 'login-toggle-btn';
                  btn.textContent = 'Resend confirmation email';
                  btn.addEventListener('click', function () {
                    btn.disabled = true;
                    window
                      .apiPost('/users/resend-verification', { email: data.email })
                      .then(function (r) {
                        return r.json().then(function (payload) {
                          showLoginError(
                            r.ok
                              ? payload.message || 'Confirmation email sent.'
                              : payload.error || 'Could not resend email.'
                          );
                        });
                      })
                      .catch(function () {
                        showLoginError('Network error. Is the backend running?');
                      })
                      .finally(function () {
                        btn.disabled = false;
                      });
                  });
                  wrap.appendChild(btn);
                  loginForm.appendChild(wrap);
                }
                syncLoginSubmitEnabled();
                return;
              }
              showLoginError(data.error || 'Invalid email or password.');
              syncLoginSubmitEnabled();
            }
          });
        })
        .catch(function () {
          showLoginError('Network error. Is the backend running?');
          syncLoginSubmitEnabled();
        });
    });
  }

  if (signupForm) {
    signupForm.addEventListener('submit', function (e) {
      e.preventDefault();
      hideSignupError();
      clearSignupRequiredStars();

      var email = signupEmail && signupEmail.value ? signupEmail.value.trim() : '';
      var username = signupUsername && signupUsername.value ? signupUsername.value.trim() : '';
      var password = signupPassword ? signupPassword.value : '';
      var confirmPassword = signupConfirm ? signupConfirm.value : '';

      if (!username || !email || !password || !confirmPassword) {
        starAllSignupFields();
        showSignupError('Please fill out all the fields.');
        return;
      }

      if (!/^[A-Za-z0-9_]{2,32}$/.test(username)) {
        showSignupError('Username must be 2–32 characters: letters, numbers, and underscores only.');
        return;
      }

      if (password !== confirmPassword) {
        showSignupError('Passwords do not match.');
        return;
      }

      if (window.NamePolicy) {
        var signupPolicy = window.NamePolicy.checkAccountNameFields({ username: username });
        if (signupPolicy) {
          showSignupError(window.NamePolicy.formatNamePolicyErrorPlain(signupPolicy.reason));
          return;
        }
      }

      if (signupSubmit) signupSubmit.disabled = true;

      window
        .apiPost('/users', {
          username: username,
          email: email,
          password: password
        })
        .then(function (res) {
          return res.json().then(function (data) {
            if (res.ok) {
              try {
                sessionStorage.setItem(PENDING_VERIFY_KEY, email);
              } catch (err) {}
              window.location.href = '/verify-email';
            } else {
              var policyHit =
                window.NamePolicy && window.NamePolicy.responseToViolation(data);
              var msg = policyHit
                ? window.NamePolicy.formatNamePolicyErrorPlain(policyHit.reason)
                : data.error || 'Sign up failed.';
              if (res.status === 503 && data.code === 'EMAIL_NOT_CONFIGURED') {
                msg =
                  'Sign-up email is not configured on the server yet. If you are on strongmanai.com, the API needs RESEND_API_KEY on Render.';
              }
              showSignupError(msg);
              if (signupSubmit) signupSubmit.disabled = false;
            }
          });
        })
        .catch(function () {
          showSignupError('Network error. Is the backend running?');
          if (signupSubmit) signupSubmit.disabled = false;
        });
    });
  }
})();
