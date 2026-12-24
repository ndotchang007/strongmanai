(function () {
  var form = document.getElementById('reset-form');
  var passwordEl = document.getElementById('reset-password');
  var confirmEl = document.getElementById('reset-confirm');
  var errorEl = document.getElementById('reset-error');
  var submitBtn = document.getElementById('reset-submit');
  var titleEl = document.getElementById('reset-title');
  var descEl = document.getElementById('reset-desc');
  var actionLink = document.getElementById('reset-action-link');
  var redirectNote = document.getElementById('reset-redirect-note');
  var cardEl = document.getElementById('reset-card');

  var REDIRECT_SECONDS = 5;

  function readToken() {
    try {
      return new URLSearchParams(window.location.search).get('token') || '';
    } catch (e) {
      return '';
    }
  }

  function showError(msg) {
    if (errorEl) {
      errorEl.textContent = msg;
      errorEl.hidden = false;
    }
  }

  function hideError() {
    if (errorEl) {
      errorEl.textContent = '';
      errorEl.hidden = true;
    }
  }

  function setTitle(text) {
    if (titleEl) titleEl.textContent = text;
    document.title = text + ' – Strongman AI';
  }

  function startRedirectCountdown() {
    if (!redirectNote || !actionLink) return;
    redirectNote.hidden = false;
    var remaining = REDIRECT_SECONDS;
    function tick() {
      redirectNote.textContent = 'Redirecting to sign in in ' + remaining + 's…';
      if (remaining <= 0) {
        window.location.href = '/login';
        return;
      }
      remaining -= 1;
      window.setTimeout(tick, 1000);
    }
    tick();
  }

  function showInvalidState(expired) {
    if (cardEl) cardEl.setAttribute('data-state', 'error');
    setTitle(expired ? 'Link expired' : 'Invalid link');
    if (descEl) {
      descEl.textContent = expired
        ? 'This reset link has expired. Request a new one.'
        : 'This reset link is invalid or has already been used.';
    }
    if (form) form.hidden = true;
    if (actionLink) {
      actionLink.textContent = 'Request a new link';
      actionLink.href = '/forgot-password';
      actionLink.classList.remove('login-btn--secondary');
    }
  }

  var token = readToken();
  if (!token) {
    showInvalidState(false);
    return;
  }

  if (!form) return;

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    hideError();

    var password = passwordEl ? passwordEl.value : '';
    var confirm = confirmEl ? confirmEl.value : '';

    if (!password || !confirm) {
      showError('Please enter and confirm your new password.');
      return;
    }
    if (password !== confirm) {
      showError('Passwords do not match.');
      return;
    }

    if (submitBtn) submitBtn.disabled = true;

    window
      .apiPost('/users/reset-password', { token: token, password: password })
      .then(function (res) {
        return res.json().then(function (data) {
          if (res.ok) {
            if (cardEl) cardEl.setAttribute('data-state', 'success');
            setTitle('Password updated');
            if (descEl) {
              descEl.textContent = 'You can sign in with your new password.';
            }
            form.hidden = true;
            if (actionLink) {
              actionLink.textContent = 'Sign in now';
              actionLink.href = '/login';
              actionLink.classList.remove('login-btn--secondary');
            }
            startRedirectCountdown();
            return;
          }
          if (data.code === 'TOKEN_EXPIRED') {
            showInvalidState(true);
            return;
          }
          if (data.code === 'TOKEN_INVALID') {
            showInvalidState(false);
            return;
          }
          showError(data.error || 'Could not update password.');
        });
      })
      .catch(function () {
        showError('Network error. Is the backend running?');
      })
      .finally(function () {
        if (submitBtn) submitBtn.disabled = false;
      });
  });
})();
