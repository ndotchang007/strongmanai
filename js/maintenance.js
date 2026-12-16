(function () {
  var form = document.getElementById('waitlist-form');
  var emailEl = document.getElementById('waitlist-email');
  var submit = document.getElementById('waitlist-submit');
  var errorEl = document.getElementById('waitlist-error');
  var okEl = document.getElementById('waitlist-ok');

  function showError(msg) {
    if (!errorEl) return;
    errorEl.textContent = msg || '';
    errorEl.hidden = !msg;
    if (okEl) okEl.hidden = true;
  }

  function showOk() {
    if (errorEl) {
      errorEl.textContent = '';
      errorEl.hidden = true;
    }
    if (okEl) okEl.hidden = false;
    if (submit) submit.hidden = true;
    if (emailEl) emailEl.disabled = true;
  }

  if (!form) return;

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var email = emailEl && emailEl.value ? emailEl.value.trim() : '';
    if (!email) {
      showError('Enter a valid email address.');
      return;
    }
    showError('');
    if (submit) submit.disabled = true;

    var post =
      typeof window.apiPost === 'function'
        ? window.apiPost('/waitlist', { email: email })
        : fetch((window.API_BASE || '') + '/waitlist', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email: email }),
          });

    post
      .then(function (res) {
        return res.json().then(function (data) {
          return { res: res, data: data };
        });
      })
      .then(function (result) {
        if (result.res.ok) {
          showOk();
          return;
        }
        showError(
          (result.data && result.data.error) ||
            'Could not join the list. Please try again.'
        );
        if (submit) submit.disabled = false;
      })
      .catch(function () {
        showError('Network error. Please try again in a moment.');
        if (submit) submit.disabled = false;
      });
  });
})();
