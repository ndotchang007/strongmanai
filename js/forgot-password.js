(function () {
  var form = document.getElementById('forgot-form');
  var emailEl = document.getElementById('forgot-email');
  var errorEl = document.getElementById('forgot-error');
  var successEl = document.getElementById('forgot-success');
  var submitBtn = document.getElementById('forgot-submit');
  var titleEl = document.getElementById('forgot-title');
  var descEl = document.getElementById('forgot-desc');

  function showError(msg) {
    if (errorEl) {
      errorEl.textContent = msg;
      errorEl.hidden = false;
    }
    if (successEl) successEl.hidden = true;
  }

  function hideError() {
    if (errorEl) {
      errorEl.textContent = '';
      errorEl.hidden = true;
    }
  }

  function showSuccess(msg) {
    hideError();
    if (successEl) {
      successEl.textContent = msg;
      successEl.hidden = false;
    }
    if (titleEl) titleEl.textContent = 'Check your inbox';
    if (descEl) {
      descEl.textContent =
        'If an account exists for that email, we sent a reset link. Open the latest message and tap the button inside.';
    }
    if (form) form.hidden = true;
  }

  if (!form) return;

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    hideError();

    var email = emailEl && emailEl.value ? emailEl.value.trim() : '';
    if (!email) {
      showError('Please enter your email.');
      return;
    }

    if (submitBtn) submitBtn.disabled = true;

    window
      .apiPost('/users/forgot-password', { email: email })
      .then(function (res) {
        return res.json().then(function (data) {
          if (res.ok) {
            showSuccess(data.message || 'If an account exists for that email, we sent a reset link.');
            return;
          }
          if (res.status === 503 && data.code === 'EMAIL_NOT_CONFIGURED') {
            showError(
              'Password reset email is not configured on the server yet. The API needs RESEND_API_KEY.'
            );
            return;
          }
          showError(data.error || 'Could not send reset email.');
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
