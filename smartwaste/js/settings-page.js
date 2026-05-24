const SETTINGS_SECTIONS = {
  account: {
    title: 'Account',
    desc: 'Your profile, session, and platform info.',
  },
  team: {
    title: 'Team',
    desc: 'Invite operators and viewers, manage roles.',
  },
  api: {
    title: 'Sensor API',
    desc: 'Connect ESP32 devices and monitor live readings.',
  },
};

function roleLabel(role) {
  return Permissions.roleLabel(role);
}

function renderInviteModal() {
  return `
    <dialog class="modal" id="inviteUserModal">
      <form id="inviteUserForm" class="modal-body">
        <header class="modal-head">
          <h2>Invite team member</h2>
          <button type="button" class="modal-close" id="closeInviteModal" aria-label="Close">&times;</button>
        </header>
        <p class="modal-hint">Self-registered users are always viewers. Operators can manage bins and collections.</p>
        <div class="field-row">
          <label class="field">
            <span>Full name</span>
            <input name="name" type="text" required placeholder="Jane Operator" />
          </label>
          <label class="field">
            <span>Email</span>
            <input name="email" type="email" required placeholder="jane@city.gov" />
          </label>
        </div>
        <div class="field-row">
          <label class="field">
            <span>Password</span>
            <input name="password" type="password" minlength="6" required placeholder="Min. 6 characters" />
          </label>
          <label class="field">
            <span>Role</span>
            <select name="role" required>
              <option value="viewer">Viewer — read-only</option>
              <option value="operator">Operator — manage bins &amp; collections</option>
            </select>
          </label>
        </div>
        <footer class="modal-foot">
          <button type="button" class="btn btn-secondary" id="cancelInviteModal">Cancel</button>
          <button type="submit" class="btn btn-primary">${icon('plus')} Add member</button>
        </footer>
      </form>
    </dialog>`;
}

function renderTeamPanel() {
  return `
    <article class="settings-panel settings-panel--stage settings-team" id="teamPanel">
      <header class="panel-head panel-head--actions">
        <div>
          <h3>Team access</h3>
          <p class="settings-lead settings-lead--tight">Operators manage the fleet; viewers monitor only.</p>
        </div>
        <button type="button" class="btn btn-primary btn-sm" id="openInviteModal">${icon('plus')} Invite</button>
      </header>
      <section class="team-list-wrap">
        <h4 class="team-list-title">All accounts</h4>
        <div id="teamList" class="team-list team-list--scroll">
          <p class="empty-state">Loading…</p>
        </div>
      </section>
    </article>
    ${renderInviteModal()}`;
}

function renderApiPanel() {
  return `
    <article class="settings-panel settings-panel--stage settings-api" id="sensorApiCard">
      <header class="panel-head">
        <h3>IoT sensor API</h3>
        <span class="panel-badge">Live ingress</span>
      </header>
      <nav class="settings-segments" role="tablist" aria-label="API sections">
        <button type="button" class="settings-segment active" data-api-seg="connect">Endpoint</button>
        <button type="button" class="settings-segment" data-api-seg="payload">Payload</button>
        <button type="button" class="settings-segment" data-api-seg="live">Live feed</button>
      </nav>
      <div class="settings-segment-panels">
        <section class="settings-segment-panel active" data-api-panel="connect">
          <div class="settings-api-terminal">
            <div class="settings-api-terminal-head">
              <span class="settings-api-dot"></span>
              <span class="settings-api-dot"></span>
              <span class="settings-api-dot"></span>
            </div>
            <div class="settings-api-terminal-body">
              <div class="api-endpoint-card">
                <div class="api-method">POST</div>
                <code class="api-url" id="sensorUrl">Loading endpoint…</code>
                <button type="button" class="btn btn-sm btn-ghost api-copy" data-copy-target="sensorUrl">Copy URL</button>
              </div>
              <div class="api-key-row">
                <code>X-Sensor-Key</code>
                <span class="api-key-value" id="sensorKey">—</span>
                <button type="button" class="btn btn-sm btn-secondary api-copy" data-copy-target="sensorKey">Copy key</button>
              </div>
            </div>
          </div>
          <ul class="api-notes api-notes--inline">
            <li>Register bins under <em>Bins → Add bin</em> before sending data.</li>
            <li>Set <code>SENSOR_API_KEY</code> in production.</li>
          </ul>
        </section>
        <section class="settings-segment-panel" data-api-panel="payload">
          <div class="api-example">
            <div class="api-example-head">
              <span>Request body (JSON)</span>
              <button type="button" class="btn btn-sm btn-ghost api-copy" data-copy-target="sensorBodyExample">Copy</button>
            </div>
            <pre class="code-block code-block--json" id="sensorBodyExample">{
  "binId": "B-01",
  "fillPercent": 72,
  "batteryPercent": 85,
  "wifiOnline": true,
  "rssi": -62
}</pre>
          </div>
          <ul class="api-notes">
            <li><strong>binId</strong> and <strong>fillPercent</strong> are required on every reading.</li>
            <li>Bins at ≥70% fill are auto-scheduled for collection.</li>
          </ul>
        </section>
        <section class="settings-segment-panel" data-api-panel="live">
          <section id="settingsSensorInsights"></section>
        </section>
      </div>
    </article>`;
}

function renderProfilePanel(user) {
  const initials = Auth.initials(user?.name || '?');
  return `
    <div class="settings-account-grid">
      <article class="settings-panel settings-panel--profile settings-profile">
        <header class="panel-head"><h3>Your profile</h3></header>
        <div class="profile-block-v2 profile-block-v2--compact">
          <span class="profile-avatar-lg">${escapeHtml(initials)}</span>
          <p class="profile-name">${escapeHtml(user?.name || '—')}</p>
          <p class="profile-email">${escapeHtml(user?.email || '—')}</p>
          <span class="role-badge role-badge--${escapeHtml(user?.role || 'viewer')}">${escapeHtml(roleLabel(user?.role))}</span>
        </div>
        <footer class="profile-foot">
          <button type="button" class="btn btn-danger btn-block" id="logoutBtn">
            ${icon('logout')} Sign out
          </button>
        </footer>
      </article>
      <article class="settings-panel settings-panel--wide settings-system">
        <header class="panel-head"><h3>Platform</h3></header>
        <ul class="system-list-v2">
          <li class="system-chip">
            <span class="system-label">Data mode</span>
            <span class="system-value">Sensor-driven</span>
          </li>
          <li class="system-chip">
            <span class="system-label">Version</span>
            <span class="system-value">WasteVision v2</span>
          </li>
          <li class="system-chip">
            <span class="system-label">Session</span>
            <span class="system-value text-success">Active</span>
          </li>
        </ul>
        <p class="settings-lead settings-lead--tight">
          Production: set <code>JWT_SECRET</code> and <code>SENSOR_API_KEY</code> in your environment.
        </p>
      </article>
    </div>`;
}

function renderSettingsPage(user) {
  const isAdmin = Permissions.isAdmin();
  const isViewer = Permissions.isViewer();
  const canSensorApi = Permissions.can('sensor.api');

  const tabs = [
    { id: 'account', label: 'Account', icon: 'user', show: true },
    { id: 'team', label: 'Team', icon: 'users', show: isAdmin },
    { id: 'api', label: 'Sensor API', icon: 'wifi', show: canSensorApi },
  ].filter((t) => t.show);

  const railItems = tabs
    .map(
      (t, i) =>
        `<button type="button" class="settings-rail-item${i === 0 ? ' active' : ''}" role="tab" aria-selected="${i === 0}" data-tab="${t.id}">
          <span class="settings-rail-icon" data-icon="${t.icon}"></span>
          <span class="settings-rail-label">${escapeHtml(t.label)}</span>
        </button>`
    )
    .join('');

  const viewerBanner = isViewer
    ? `<p class="settings-viewer-banner">Viewer access — read-only monitoring. Contact an admin for operator access.</p>`
    : '';

  const accountPanel = `
    <div class="settings-tab-panel active" data-panel="account" role="tabpanel">
      ${renderProfilePanel(user)}
      ${isViewer ? `<article class="settings-viewer-notice settings-viewer-notice--inline"><p>Cannot add bins, change collections, or use the sensor API.</p></article>` : ''}
    </div>`;

  const teamPanel = isAdmin
    ? `<div class="settings-tab-panel" data-panel="team" role="tabpanel">${renderTeamPanel()}</div>`
    : '';

  const apiPanel = canSensorApi
    ? `<div class="settings-tab-panel" data-panel="api" role="tabpanel">${renderApiPanel()}</div>`
    : '';

  const firstTab = tabs[0];
  const firstMeta = SETTINGS_SECTIONS[firstTab.id];

  return `
    <section class="settings-page">
      <div class="settings-shell">
        <aside class="settings-rail" role="tablist" aria-label="Settings sections">
          <div class="settings-rail-head">
            <h2>Settings</h2>
            <span class="settings-rail-role">${escapeHtml(roleLabel(user?.role))}</span>
          </div>
          <nav class="settings-rail-nav">${railItems}</nav>
        </aside>
        <div class="settings-stage">
          <header class="settings-stage-head">
            <div>
              <h3 id="settingsStageTitle">${escapeHtml(firstMeta.title)}</h3>
              <p id="settingsStageDesc">${escapeHtml(firstMeta.desc)}</p>
            </div>
            ${viewerBanner}
          </header>
          <div class="settings-stage-body">
            ${accountPanel}
            ${teamPanel}
            ${apiPanel}
          </div>
        </div>
      </div>
    </section>`;
}

function renderTeamList(users, currentUserId) {
  if (!users.length) {
    return '<p class="empty-state">No users yet.</p>';
  }
  return users
    .map((u) => {
      const isSelf = u.id === currentUserId;
      const roleSelect =
        isSelf && u.role === 'admin'
          ? `<span class="role-badge role-badge--admin">${roleLabel('admin')}</span>`
          : `<select class="team-role-select" data-user-id="${u.id}" ${isSelf ? 'disabled' : ''}>
              <option value="viewer" ${u.role === 'viewer' ? 'selected' : ''}>Viewer</option>
              <option value="operator" ${u.role === 'operator' ? 'selected' : ''}>Operator</option>
              <option value="admin" ${u.role === 'admin' ? 'selected' : ''}>Admin</option>
            </select>`;
      const deleteBtn = isSelf
        ? ''
        : `<button type="button" class="btn btn-sm btn-ghost team-delete" data-user-id="${u.id}">Remove</button>`;
      return `
        <article class="team-row">
          <div class="team-row-main">
            <strong>${escapeHtml(u.name)}</strong>
            <span class="team-email">${escapeHtml(u.email)}</span>
          </div>
          <div class="team-row-actions">${roleSelect}${deleteBtn}</div>
        </article>`;
    })
    .join('');
}

function updateSettingsStageMeta(tabId) {
  const meta = SETTINGS_SECTIONS[tabId];
  if (!meta) return;
  const title = document.getElementById('settingsStageTitle');
  const desc = document.getElementById('settingsStageDesc');
  if (title) title.textContent = meta.title;
  if (desc) desc.textContent = meta.desc;
}

function bindSettingsRail() {
  const items = document.querySelectorAll('.settings-rail-item');
  const panels = document.querySelectorAll('.settings-tab-panel');
  items.forEach((item) => {
    item.addEventListener('click', () => {
      const id = item.dataset.tab;
      items.forEach((el) => {
        const active = el === item;
        el.classList.toggle('active', active);
        el.setAttribute('aria-selected', active ? 'true' : 'false');
      });
      panels.forEach((p) => p.classList.toggle('active', p.dataset.panel === id));
      updateSettingsStageMeta(id);
    });
  });
}

function bindApiSegments() {
  const segments = document.querySelectorAll('.settings-segment');
  const segPanels = document.querySelectorAll('.settings-segment-panel');
  segments.forEach((seg) => {
    seg.addEventListener('click', () => {
      const id = seg.dataset.apiSeg;
      segments.forEach((s) => s.classList.toggle('active', s === seg));
      segPanels.forEach((p) => p.classList.toggle('active', p.dataset.apiPanel === id));
    });
  });
}

function bindInviteModal() {
  const modal = document.getElementById('inviteUserModal');
  if (!modal) return;
  const open = () => modal.showModal();
  const close = () => modal.close();
  document.getElementById('openInviteModal')?.addEventListener('click', open);
  document.getElementById('closeInviteModal')?.addEventListener('click', close);
  document.getElementById('cancelInviteModal')?.addEventListener('click', close);
  modal.addEventListener('cancel', (e) => {
    e.preventDefault();
    close();
  });
}

async function loadTeamList() {
  const el = document.getElementById('teamList');
  if (!el || !Permissions.isAdmin()) return;
  try {
    const data = await API.listUsers();
    const me = Auth.getUser();
    el.innerHTML = renderTeamList(data.users, me?.id);
    el.querySelectorAll('.team-role-select').forEach((sel) => {
      sel.addEventListener('change', async () => {
        const id = Number(sel.dataset.userId);
        try {
          await API.updateUserRole(id, sel.value);
          UI.toast('Role updated', 'success');
          loadTeamList();
        } catch (err) {
          UI.toast(err.message, 'error');
          loadTeamList();
        }
      });
    });
    el.querySelectorAll('.team-delete').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (!confirm('Remove this user? They will lose access immediately.')) return;
        try {
          await API.deleteUser(Number(btn.dataset.userId));
          UI.toast('User removed', 'success');
          loadTeamList();
        } catch (err) {
          UI.toast(err.message, 'error');
        }
      });
    });
  } catch (err) {
    el.innerHTML = `<p class="empty-state">${escapeHtml(err.message)}</p>`;
  }
}

function bindSettingsPage() {
  bindSettingsRail();
  bindApiSegments();
  bindInviteModal();
  document.getElementById('logoutBtn')?.addEventListener('click', () => Auth.logout());

  document.querySelectorAll('.api-copy').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-copy-target');
      const el = document.getElementById(id);
      if (!el) return;
      navigator.clipboard.writeText(el.textContent.trim()).then(() => {
        const prev = btn.textContent;
        btn.textContent = 'Copied';
        UI.toast('Copied to clipboard', 'success');
        setTimeout(() => {
          btn.textContent = prev;
        }, 1500);
      });
    });
  });

  if (Permissions.can('sensor.api')) {
    API.sensorConfig()
      .then((cfg) => {
        const urlEl = document.getElementById('sensorUrl');
        const keyEl = document.getElementById('sensorKey');
        if (urlEl) urlEl.textContent = `${location.origin}${cfg.endpoint}`;
        if (keyEl) keyEl.textContent = cfg.sampleKey || '—';
      })
      .catch(() => {});

    API.sensorInsights()
      .then((data) => {
        const el = document.getElementById('settingsSensorInsights');
        if (el) {
          el.innerHTML = renderSensorInsightsSection(data.stats, data.fleet, data.recentReadings, {
            compact: true,
          });
        }
      })
      .catch(() => {});
  }

  if (Permissions.isAdmin()) {
    loadTeamList();
    document.getElementById('inviteUserForm')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const btn = e.target.querySelector('button[type="submit"]');
      UI.setLoading(btn, true);
      try {
        await API.createUser({
          name: fd.get('name'),
          email: fd.get('email'),
          password: fd.get('password'),
          role: fd.get('role'),
        });
        e.target.reset();
        document.getElementById('inviteUserModal')?.close();
        UI.toast('Team member added', 'success');
        loadTeamList();
      } catch (err) {
        UI.toast(err.message, 'error');
      } finally {
        UI.setLoading(btn, false);
      }
    });
  }
}

window.renderSettingsPage = renderSettingsPage;
window.bindSettingsPage = bindSettingsPage;
