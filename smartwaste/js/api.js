const API = {
  async request(path, options = {}) {
    const token = Auth.getToken();
    const res = await fetch(path, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...options.headers,
      },
    });
    if (res.status === 401) {
      Auth.clear();
      window.location.href = Auth.loginPath(window.location.pathname);
      throw new Error('Session expired');
    }
    const data = await res.json().catch(() => ({}));
    if (res.status === 403) {
      throw new Error(data.error || 'You do not have permission for this action');
    }
    if (!res.ok) throw new Error(data.error || 'Request failed');
    return data;
  },

  dashboard() {
    return this.request('/api/dashboard');
  },
  bins() {
    return this.request('/api/bins');
  },
  collectBin(id) {
    return this.request(`/api/bins/${id}/collect`, { method: 'POST' });
  },
  alerts(unresolvedOnly = false) {
    return this.request(`/api/alerts${unresolvedOnly ? '?unresolved=1' : ''}`);
  },
  resolveAlert(id) {
    return this.request(`/api/alerts/${id}/resolve`, { method: 'PATCH' });
  },
  analytics() {
    return this.request('/api/analytics');
  },
  activity() {
    return this.request('/api/activity');
  },
  collections() {
    return this.request('/api/collections');
  },
  createBin(body) {
    return this.request('/api/bins', { method: 'POST', body: JSON.stringify(body) });
  },
  setCollectionStatus(binId, status) {
    return this.request(`/api/bins/${binId}/collection-status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
  },
  sensorConfig() {
    return this.request('/api/config/sensor');
  },
  sensorInsights() {
    return this.request('/api/sensors/insights');
  },
  listUsers() {
    return this.request('/api/users');
  },
  createUser(body) {
    return this.request('/api/users', { method: 'POST', body: JSON.stringify(body) });
  },
  updateUserRole(id, role) {
    return this.request(`/api/users/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ role }),
    });
  },
  deleteUser(id) {
    return this.request(`/api/users/${id}`, { method: 'DELETE' });
  },
};

window.API = API;
