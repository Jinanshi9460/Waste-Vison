const AUTH_KEY = 'sw_token';
const USER_KEY = 'sw_user';

const Auth = {
  getToken() {
    return localStorage.getItem(AUTH_KEY);
  },

  getUser() {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? JSON.parse(raw) : null;
  },

  setSession(token, user) {
    localStorage.setItem(AUTH_KEY, token);
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  },

  clear() {
    localStorage.removeItem(AUTH_KEY);
    localStorage.removeItem(USER_KEY);
  },

  isLoggedIn() {
    return Boolean(this.getToken());
  },

  loginPath(redirect) {
    const base = '/login.html';
    if (!redirect) return base;
    return `${base}?redirect=${encodeURIComponent(redirect)}`;
  },

  afterLoginPath() {
    const params = new URLSearchParams(window.location.search);
    const redirect = params.get('redirect');
    if (redirect && redirect.startsWith('/') && !redirect.includes('login')) {
      return redirect;
    }
    return '/dashboard.html';
  },

  requireAuth() {
    if (!this.isLoggedIn()) {
      window.location.href = this.loginPath(window.location.pathname);
      return false;
    }
    return true;
  },

  async login(email, password) {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Login failed');
    this.setSession(data.token, data.user);
    return data;
  },

  async register(name, email, password) {
    const res = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, password }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Registration failed');
    this.setSession(data.token, data.user);
    return data;
  },

  logout() {
    this.clear();
    window.location.href = '/';
  },

  initials(name) {
    if (!name) return '?';
    return name
      .split(' ')
      .map((p) => p[0])
      .join('')
      .slice(0, 2)
      .toUpperCase();
  },
};

window.Auth = Auth;
