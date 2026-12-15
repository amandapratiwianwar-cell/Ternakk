/* ============================================================
   TERNAK PINTAR — auth.js
   Demo authentication layer (NOT production-secure).
   Uses localStorage for credential checking.
   ============================================================ */

const Auth = (function () {
  const DEMO_USER = {
    email: 'peternak@ternakpintar.id',
    password: 'ternakpintar123',
    name: 'Pak Darto',
    farmName: 'Peternakan Maju Bersama',
    role: 'Pemilik Peternakan'
  };

  function getSession() {
    return Storage.read(Storage.KEYS.auth);
  }

  function getUser() {
    return Storage.read(Storage.KEYS.user);
  }

  function isLoggedIn() {
    const s = getSession();
    return !!(s && s.userId && s.expiresAt && new Date(s.expiresAt) > new Date());
  }

  function login(email, password) {
    const cleanEmail = (email || '').trim().toLowerCase();
    const cleanPass = password || '';

    if (!cleanEmail || !cleanPass) {
      return { ok: false, error: 'Email dan kata sandi wajib diisi.' };
    }

    const emailOk = cleanEmail === DEMO_USER.email.toLowerCase();
    const nameOk = cleanEmail === DEMO_USER.name.toLowerCase();
    const passOk = cleanPass === DEMO_USER.password;

    if ((emailOk || nameOk) && passOk) {
      const expires = new Date();
      expires.setDate(expires.getDate() + 7);
      Storage.write(Storage.KEYS.auth, { userId: 'demo-user', expiresAt: expires.toISOString() });
      Storage.write(Storage.KEYS.user, {
        name: DEMO_USER.name,
        email: DEMO_USER.email,
        farmName: DEMO_USER.farmName,
        role: DEMO_USER.role
      });
      return { ok: true, user: { name: DEMO_USER.name } };
    }

    return { ok: false, error: 'Email atau kata sandi tidak sesuai. Periksa kembali kredensial demo.' };
  }

  function logout() {
    Storage.remove(Storage.KEYS.auth);
    Storage.remove(Storage.KEYS.user);
  }

  function requireAuth() {
    if (!isLoggedIn()) {
      const here = window.location.pathname.split('/').pop() || 'index.html';
      window.location.href = 'login.html?redirect=' + encodeURIComponent(here);
      return false;
    }
    return true;
  }

  return {
    DEMO_USER,
    isLoggedIn,
    login,
    logout,
    getUser,
    requireAuth
  };
})();
