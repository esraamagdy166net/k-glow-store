// Log In / Sign Up page: validation + messages
(function () {
  const loginForm = $('loginForm'), signupForm = $('signupForm');
  const navAccount = $('navAccount'), cta = $('authCta');

  if (window.AOS) AOS.init({ duration: 700, once: true });

  // Patterns
  const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  const NAME  = /^[\p{L}][\p{L}\s'.-]{1,49}$/u;
  const PHONE = /^(?:\+20|0020|0)?1[0125]\d{8}$/;

  // Rules: each returns an error text, or '' when the value is valid
  const emailRule = function (v) {
    if (v === '') return 'Email is required.';
    return EMAIL.test(v) ? '' : 'Email is not valid, e.g. you@example.com';
  };

  const rules = {
    loginEmail: emailRule,
    loginPass: function (v) { return v === '' ? 'Password is required.' : ''; },
    suName: function (v) {
      if (v === '') return 'Name is required.';
      if (v.length < 3) return 'Name is too short (at least 3 letters).';
      return NAME.test(v) ? '' : 'Name is not valid, use letters only.';
    },
    suEmail: emailRule,
    suPhone: function (v) {
      const n = v.replace(/[\s-]/g, '');
      if (n === '') return 'Phone number is required.';
      return PHONE.test(n) ? '' : 'Phone number is not valid, e.g. +20 100 000 0000';
    },
    suPass: function (v) {
      if (v === '') return 'Password is required.';
      if (v.length < 8) return 'Password is too short (at least 8 characters).';
      if (!/[a-z]/.test(v) || !/[A-Z]/.test(v)) return 'Password must include upper and lower case letters.';
      if (!/\d/.test(v)) return 'Password must include at least one number.';
      return '';
    },
    suPass2: function (v) {
      if (v === '') return 'Please confirm your password.';
      return v === $('suPass').value ? '' : 'Passwords do not match.';
    }
  };

  // Show / clear the error <div> under each label
  // The error <div> starts with class "invisible" (visibility: hidden, but
  // it still keeps its place in the layout). We just flip it to "visible"
  // when there is a message, and back to "invisible" when the field is fixed.
  function setErr(id, msg) {
    const input = $(id), out = document.querySelector('[data-err="' + id + '"]');
    if (out) {
      out.textContent = msg || '';
      if (msg) {
        out.classList.replace('invisible', 'visible');
      } else {
        out.classList.replace('visible', 'invisible');
      }
    }
    if (input) {
      input.classList.toggle('is-invalid', !!msg);
      if (input.type !== 'checkbox') input.classList.toggle('is-valid', !msg && input.value.trim() !== '');
    }
    return !msg;
  }
  function check(id) {
    const isPass = id === 'loginPass' || id === 'suPass' || id === 'suPass2';
    const v = $(id).value;
    return setErr(id, rules[id](isPass ? v : v.trim()));
  }
  function checkTerms() { return setErr('suTerms', $('suTerms').checked ? '' : 'You must accept the terms to continue.'); }
  function formMsg(id, msg) { const el = $(id); el.textContent = msg || ''; el.classList.toggle('d-none', !msg); }
  function busy(btn, on, label) { btn.disabled = on; btn.textContent = on ? 'Please wait...' : label; }
  function clearValid(form) {
    form.querySelectorAll('.is-valid, .is-invalid').forEach(function (i) { i.classList.remove('is-valid', 'is-invalid'); });
    form.querySelectorAll('.field-err').forEach(function (s) { s.textContent = ''; });
  }

  // Success message (animated with AOS)
  let msgTimer;
  function showSuccess(text) {
    const box = $('authMsg');
    $('authMsgText').textContent = text;
    clearTimeout(msgTimer);
    box.classList.remove('aos-animate');
    box.classList.remove('d-none');
    void box.offsetWidth;
    box.classList.add('aos-animate');
    if (window.AOS) AOS.refresh();
    msgTimer = setTimeout(function () { box.classList.add('d-none'); box.classList.remove('aos-animate'); }, 5000);
  }

  // Tabs: Log In / Sign Up
  function showTab(which) {
    document.querySelectorAll('.auth-tab').forEach(function (b) { b.classList.toggle('active', b.dataset.auth === which); });
    loginForm.hidden = which !== 'login';
    signupForm.hidden = which !== 'signup';
    const f = which === 'login' ? loginForm : signupForm;
    f.classList.remove('slide-in'); void f.offsetWidth; f.classList.add('slide-in');
  }
  document.querySelectorAll('[data-auth]').forEach(function (el) {
    el.addEventListener('click', function () { showTab(el.dataset.auth); });
  });

  // Show / hide password
  document.querySelectorAll('.pw-toggle').forEach(function (btn) {
    btn.addEventListener('click', function () {
      const input = $(btn.dataset.pw), show = input.type === 'password';
      input.type = show ? 'text' : 'password';
      btn.classList.toggle('on', show);
      btn.querySelector('i').className = show ? 'fa-solid fa-eye-slash' : 'fa-solid fa-eye';
      btn.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
    });
  });

  // Password strength bar
  function strength(v) {
    let n = 0;
    if (v.length >= 8) n++;
    if (/[a-z]/.test(v) && /[A-Z]/.test(v)) n++;
    if (/\d/.test(v)) n++;
    if (/[^A-Za-z0-9]/.test(v) || v.length >= 12) n++;
    return v ? Math.max(n, 1) : 0;
  }
  $('suPass').addEventListener('input', function () {
    const lvl = strength(this.value);
    $('pwStrength').dataset.level = lvl;
    $('pwStrengthText').textContent = ['', 'Weak', 'Fair', 'Good', 'Strong'][lvl];
  });

  // Live validation: on blur, then while typing
  Object.keys(rules).forEach(function (id) {
    const el = $(id);
    el.addEventListener('blur', function () { check(id); });
    el.addEventListener('input', function () {
      formMsg('loginFormErr', ''); formMsg('signupFormErr', '');
      if (el.classList.contains('is-invalid') || el.classList.contains('is-valid')) check(id);
      if (id === 'suPass' && $('suPass2').value !== '') check('suPass2');
    });
  });
  $('suTerms').addEventListener('change', checkTerms);

  // Logged-in / logged-out view
  function refreshUI() {
    const u = KGlowAuth.currentUser();
    navAccount.textContent = u ? 'Hi, ' + String(u.name).split(' ')[0] : 'Log In / Sign Up';
    if (cta) cta.hidden = !!u;
    $('authForms').hidden = !!u;
    $('authDone').hidden = !u;
    if (!u) return;
    $('authDoneTitle').textContent = 'Welcome, ' + String(u.name).split(' ')[0] + '!';
    $('authDoneText').textContent = 'You are logged in.';
    const rows = [['Name', u.name], ['Email', u.email]];
    if (u.phone) rows.push(['Phone', u.phone]);
    $('authInfo').innerHTML = rows.map(function (r) { return '<li><b>' + r[0] + '</b> ' + esc(r[1]) + '</li>'; }).join('');
  }

  // Errors that come back from auth.js (e.g. email already used, wrong password)
  function showFail(err, formErrId, fieldMap) {
    const target = err.field && fieldMap[err.field];
    if (target) setErr(target, err.message); else formMsg(formErrId, err.message);
  }

  // Submit: Log In
  loginForm.addEventListener('submit', async function (e) {
    e.preventDefault();
    formMsg('loginFormErr', '');
    const ok = [check('loginEmail'), check('loginPass')];
    if (ok.indexOf(false) > -1) { loginForm.querySelector('.is-invalid').focus(); return; }
    busy($('loginBtn'), true);
    try {
      await KGlowAuth.login({ email: $('loginEmail').value.trim(), password: $('loginPass').value, remember: $('loginRemember').checked });
      loginForm.reset(); clearValid(loginForm); refreshUI();
      showSuccess('Logged in successfully. Welcome back!');
    } catch (err) { showFail(err, 'loginFormErr', { email: 'loginEmail' }); }
    busy($('loginBtn'), false, 'Log In');
  });

  // Submit: Sign Up
  signupForm.addEventListener('submit', async function (e) {
    e.preventDefault();
    formMsg('signupFormErr', '');
    const ok = [check('suName'), check('suEmail'), check('suPhone'), check('suPass'), check('suPass2'), checkTerms()];
    if (ok.indexOf(false) > -1) { signupForm.querySelector('.is-invalid').focus(); return; }
    busy($('signupBtn'), true);
    try {
      await KGlowAuth.register({ name: $('suName').value.trim(), email: $('suEmail').value.trim(), phone: $('suPhone').value.trim(), password: $('suPass').value });
      signupForm.reset(); clearValid(signupForm);
      $('pwStrength').dataset.level = 0; $('pwStrengthText').textContent = '';
      refreshUI();
      showSuccess('Account created successfully. Welcome to K-GLOW!');
    } catch (err) { showFail(err, 'signupFormErr', { email: 'suEmail', phone: 'suPhone', name: 'suName' }); }
    busy($('signupBtn'), false, 'Create Account');
  });

  // Forgot password / Log out
  $('forgotBtn').addEventListener('click', function () {
    const email = $('loginEmail').value.trim();
    if (!EMAIL.test(email)) { setErr('loginEmail', 'Enter your email first, then click "Forgot password?".'); $('loginEmail').focus(); return; }
    toast('If an account exists for ' + email + ', a reset link will be sent.');
  });

  $('logoutBtn').addEventListener('click', async function () {
    await KGlowAuth.logout();
    refreshUI(); showTab('login'); toast('Logged out');
  });

  if (location.hash === '#signup') showTab('signup');
  refreshUI();
})();
