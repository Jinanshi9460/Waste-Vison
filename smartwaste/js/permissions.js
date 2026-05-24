const PERMS = {
  'bins.write': ['admin', 'operator'],
  'bins.collect': ['admin', 'operator'],
  'collections.manage': ['admin', 'operator'],
  'alerts.resolve': ['admin', 'operator'],
  'sensor.api': ['admin'],
  'users.manage': ['admin'],
};

const Permissions = {
  user() {
    return Auth.getUser();
  },

  role() {
    return this.user()?.role || 'viewer';
  },

  isAdmin() {
    return this.role() === 'admin';
  },

  isViewer() {
    return this.role() === 'viewer';
  },

  isOperator() {
    return this.role() === 'operator';
  },

  can(permission) {
    const allowed = PERMS[permission];
    return allowed ? allowed.includes(this.role()) : false;
  },

  roleLabel(role) {
    const r = role || this.role();
    if (r === 'admin') return 'Administrator';
    if (r === 'operator') return 'Operator';
    if (r === 'viewer') return 'Viewer';
    return r || 'User';
  },

  applyShell() {
    const user = this.user();
    if (!user) return;

    const badge = document.getElementById('userRoleBadge');
    if (badge) {
      badge.textContent = this.roleLabel();
      badge.className = `user-role-badge role-${user.role}`;
      badge.hidden = false;
    }

    const banner = document.getElementById('accessBanner');
    if (banner) {
      if (this.isViewer()) {
        banner.hidden = false;
        banner.textContent =
          'Viewer access — you can monitor dashboards and maps. Contact an administrator for operational permissions.';
      } else {
        banner.hidden = true;
      }
    }

    document.querySelectorAll('[data-require]').forEach((el) => {
      const perm = el.getAttribute('data-require');
      const allowed = this.can(perm);
      el.hidden = !allowed;
      el.disabled = !allowed;
      if (el.classList.contains('nav-item') && !allowed) {
        el.setAttribute('aria-hidden', 'true');
        el.style.display = 'none';
      }
    });
  },
};

window.Permissions = Permissions;
