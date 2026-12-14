/**
 * ==========================================================
 * CINECLOUD - AUTHENTICATION MODULE (public/js/auth.js)
 * JWT expiry validation, session isolation & Header UI
 * ==========================================================
 */

const Auth = (() => {
  let currentUser = null;
  let listenersBound = false;

  function decodeBase64Url(str) {
    const normalized = String(str || '').replace(/-/g, '+').replace(/_/g, '/');
    const padLen = (4 - (normalized.length % 4)) % 4;
    const padded = normalized + '='.repeat(padLen);
    if (typeof atob === 'function') {
      const bin = atob(padded);
      if (typeof TextDecoder !== 'undefined') {
        const bytes = Uint8Array.from(bin, c => c.charCodeAt(0));
        return new TextDecoder().decode(bytes);
      }
      return bin;
    }
    if (typeof Buffer !== 'undefined') {
      return Buffer.from(padded, 'base64').toString('utf8');
    }
    return '';
  }

  function parseJwtPayload(token) {
    if (typeof token !== 'string') return null;
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    try {
      const json = decodeBase64Url(parts[1]);
      return JSON.parse(json);
    } catch (e) {
      return null;
    }
  }

  function isTokenExpired(token) {
    if (!token || typeof token !== 'string') return false;
    if (token.startsWith('mock_jwt_')) return false;
    const payload = parseJwtPayload(token);
    if (!payload || typeof payload.exp !== 'number') return false;
    return Date.now() >= payload.exp * 1000;
  }

  function getI18n() {
    if (typeof I18n !== 'undefined') return I18n;
    if (typeof window !== 'undefined' && window.I18n) return window.I18n;
    return null;
  }

  function getApi() {
    if (typeof API !== 'undefined') return API;
    if (typeof window !== 'undefined' && window.API) return window.API;
    if (typeof global !== 'undefined' && global.API) return global.API;
    return null;
  }

  function init() {
    currentUser = null;
    if (typeof localStorage !== 'undefined') {
      const token = localStorage.getItem('auth_token');
      const userStr = localStorage.getItem('auth_user');
      if (token && isTokenExpired(token)) {
        localStorage.removeItem('auth_token');
        localStorage.removeItem('auth_user');
      } else if (token && userStr) {
        try {
          currentUser = JSON.parse(userStr);
        } catch (e) {
          currentUser = null;
          localStorage.removeItem('auth_user');
        }
      }
    }
    updateUI();

    if (typeof window !== 'undefined' && window.addEventListener && !listenersBound) {
      listenersBound = true;
      window.addEventListener('auth:expired', () => {
        currentUser = null;
        updateUI();
        const i18n = getI18n();
        const msg = i18n ? i18n.t('toast_session_expired') : 'Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại';
        if (window.App && window.App.showToast) {
          window.App.showToast(msg, 'info');
        }
      });
      window.addEventListener('auth:cleared', () => {
        currentUser = null;
        updateUI();
      });
      window.addEventListener('lang:changed', () => {
        updateUI();
      });
    }
  }

  function getUser() {
    return currentUser;
  }

  function isLoggedIn() {
    return Boolean(currentUser);
  }

  function isSimulatedSession() {
    if (typeof localStorage === 'undefined') return false;
    const token = localStorage.getItem('auth_token') || '';
    return token.startsWith('mock_jwt_');
  }

  function updateUI() {
    if (typeof document === 'undefined') return;

    const authButtons = document.getElementById('authButtons');
    const userProfileBadge = document.getElementById('userProfileBadge');
    const userNameEl = document.getElementById('userName');
    const userAvatarEl = document.getElementById('userAvatar');
    const userRoleEl = document.getElementById('userRole');
    const i18n = getI18n();

    if (currentUser) {
      if (authButtons) authButtons.style.display = 'none';
      if (userProfileBadge) userProfileBadge.style.display = 'flex';
      if (userNameEl) userNameEl.textContent = currentUser.full_name || currentUser.email;
      if (userAvatarEl) {
        const initial = (currentUser.full_name || currentUser.email || 'U').charAt(0).toUpperCase();
        userAvatarEl.textContent = initial;
      }
      if (userRoleEl) {
        const isAdmin = currentUser.role === 'admin';
        userRoleEl.textContent = i18n
          ? i18n.t(isAdmin ? 'role_admin' : 'role_member')
          : (isAdmin ? 'Quản trị' : 'Thành viên');
      }
    } else {
      if (authButtons) authButtons.style.display = 'flex';
      if (userProfileBadge) userProfileBadge.style.display = 'none';
    }
  }

  async function login(email, password) {
    const api = getApi();
    if (!api) throw new Error('Dịch vụ API chưa sẵn sàng');
    const res = await api.login({ email, password });
    if (res && res.token) {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem('auth_token', res.token);
        localStorage.setItem('auth_user', JSON.stringify(res.user));
      }
      currentUser = res.user;
      updateUI();
      return res;
    }
    throw new Error('Đăng nhập không thành công, không nhận được token');
  }

  async function register(email, password, full_name) {
    const api = getApi();
    if (!api) throw new Error('Dịch vụ API chưa sẵn sàng');
    const res = await api.register({ email, password, full_name });
    if (res && res.token) {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem('auth_token', res.token);
        localStorage.setItem('auth_user', JSON.stringify(res.user));
      }
      currentUser = res.user;
      updateUI();
      return res;
    }
    throw new Error('Đăng ký không thành công, không nhận được token');
  }

  function logout() {
    if (typeof localStorage !== 'undefined') {
      const token = localStorage.getItem('auth_token') || '';
      const api = getApi();
      const wasDemo = token.startsWith('mock_jwt_') || (api && api.isDemoMode && api.isDemoMode());
      localStorage.removeItem('auth_token');
      localStorage.removeItem('auth_user');
      if (wasDemo) {
        localStorage.removeItem('demo_bookings');
      }
    }
    currentUser = null;
    updateUI();
  }

  return {
    init,
    parseJwtPayload,
    isTokenExpired,
    isSimulatedSession,
    getUser,
    isLoggedIn,
    login,
    register,
    logout,
    updateUI
  };
})();

if (typeof window !== 'undefined') {
  window.Auth = Auth;
}
if (typeof module !== 'undefined' && module.exports) {
  module.exports = Auth;
}
