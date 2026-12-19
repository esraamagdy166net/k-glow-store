const KGlowAuth = (function () {
  const config = { API_URL: '' };
  const USERS_KEY = 'kglow_users';
  const SESSION_KEY = 'kglow_session';

  function fail(message, field) { const e = new Error(message); e.field = field || ''; return e; }
  function read(store, key, fallback) { try { const v = store.getItem(key); return v ? JSON.parse(v) : fallback; } catch (e) { return fallback; } }
  function write(store, key, value) { try { store.setItem(key, JSON.stringify(value)); } catch (e) { throw fail('Your browser blocked saving data. Please allow site storage and try again.'); } }
  function hex(bytes) { return Array.from(bytes).map(function (b) { return b.toString(16).padStart(2, '0'); }).join(''); }
  function randomHex(n) { const a = new Uint8Array(n); (window.crypto || {}).getRandomValues ? crypto.getRandomValues(a) : a.forEach(function (_, i) { a[i] = Math.floor(Math.random() * 256); }); return hex(a); }
  function publicUser(u) { return { id: u.id, name: u.name, email: u.email, phone: u.phone || '' }; }
  const pause = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };

  async function hashPassword(password, salt) {
    if (window.crypto && crypto.subtle) {
      const enc = new TextEncoder();
      const key = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
      const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: enc.encode(salt), iterations: 120000, hash: 'SHA-256' }, key, 256);
      return hex(new Uint8Array(bits));
    }
    let h = 5381; const s = salt + ':' + password;
    for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0;
    return 'weak-' + h.toString(16);
  }

  function saveSession(user, token, remember) {
    const data = { token: token, user: user, remember: !!remember, at: Date.now() };
    localStorage.removeItem(SESSION_KEY); sessionStorage.removeItem(SESSION_KEY);
    write(remember ? localStorage : sessionStorage, SESSION_KEY, data);
  }
  function getSession() { return read(localStorage, SESSION_KEY, null) || read(sessionStorage, SESSION_KEY, null); }
  function clearSession() { localStorage.removeItem(SESSION_KEY); sessionStorage.removeItem(SESSION_KEY); }

  async function post(path, body, token) {
    let res;
    try {
      res = await fetch(config.API_URL.replace(/\/$/, '') + path, {
        method: 'POST',
        headers: Object.assign({ 'Content-Type': 'application/json' }, token ? { Authorization: 'Bearer ' + token } : {}),
        body: JSON.stringify(body || {})
      });
    } catch (e) { throw fail('Could not reach the server. Please check your connection and try again.'); }
    let data = {}; try { data = await res.json(); } catch (e) {}
    if (!res.ok) throw fail(data.message || 'Something went wrong. Please try again.', data.field);
    return data;
  }

  async function register(input) {
    const name = String(input.name || '').trim();
    const email = String(input.email || '').trim().toLowerCase();
    const phone = String(input.phone || '').trim();

    if (config.API_URL) {
      const data = await post('/auth/register', { name: name, email: email, phone: phone, password: input.password });
      saveSession(data.user, data.token, true);
      return data.user;
    }

    await pause(450);
    const users = read(localStorage, USERS_KEY, []);
    if (users.some(function (u) { return u.email === email; })) throw fail('An account with this email already exists. Try logging in.', 'email');
    const salt = randomHex(16);
    const user = { id: 'u_' + randomHex(6), name: name, email: email, phone: phone, salt: salt, hash: await hashPassword(input.password, salt), createdAt: new Date().toISOString() };
    users.push(user);
    write(localStorage, USERS_KEY, users);
    saveSession(publicUser(user), randomHex(24), true);
    return publicUser(user);
  }

  async function login(input) {
    const email = String(input.email || '').trim().toLowerCase();

    if (config.API_URL) {
      const data = await post('/auth/login', { email: email, password: input.password });
      saveSession(data.user, data.token, input.remember);
      return data.user;
    }

    await pause(450);
    const user = read(localStorage, USERS_KEY, []).find(function (u) { return u.email === email; });
    const ok = user && (await hashPassword(input.password, user.salt)) === user.hash;
    if (!ok) throw fail('Incorrect email or password.');
    saveSession(publicUser(user), randomHex(24), input.remember);
    return publicUser(user);
  }

  async function logout() {
    const s = getSession();
    clearSession();
    if (config.API_URL && s && s.token) { try { await post('/auth/logout', {}, s.token); } catch (e) {} }
  }

  function currentUser() {
    const s = getSession();
    if (!s || !s.user) return null;
    if (!config.API_URL) {
      const u = read(localStorage, USERS_KEY, []).find(function (x) { return x.id === s.user.id; });
      if (!u) { clearSession(); return null; }
      return publicUser(u);
    }
    return s.user;
  }

  return { config: config, register: register, login: login, logout: logout, currentUser: currentUser };
})();
