const PAGES = {
  dashboard: { title: 'Dashboard', subtitle: 'Overview' },
  bins: { title: 'Bins', subtitle: 'All sensors' },
  collections: { title: 'Collections', subtitle: 'Pickup status' },
  analytics: { title: 'Analytics', subtitle: 'Sensor insights' },
  map: { title: 'Map', subtitle: 'Geographic view' },
  alerts: { title: 'Alerts', subtitle: 'Active incidents' },
  settings: { title: 'Settings', subtitle: 'Account & API' },
};

let state = { page: 'dashboard', bins: [], kpis: null, map: null, ws: null };

function setKpis(kpis) {
  state.kpis = kpis;
  const els = {
    'kpi-bins': kpis.activeBins,
    'kpi-online': kpis.onlineBins,
    'kpi-need': kpis.needsCollection,
    'kpi-crit': kpis.critical,
    'kpi-eff': kpis.efficiency.toFixed(1) + '%',
    'kpi-avg': kpis.avgFill + '%',
  };
  Object.entries(els).forEach(([id, val]) => {
    const el = document.getElementById(id);
    if (el) el.textContent = val;
  });
}

function renderAlertsList(container, alerts, opts = {}) {
  if (!container) return;
  if (!alerts.length) {
    container.innerHTML = '<p class="empty-state">No active alerts.</p>';
    return;
  }
  const resolveBtn = opts.resolveBtn || false;
  container.innerHTML = alerts
    .map((a) => {
      const iconName =
        a.severity === 'critical'
          ? 'alertCircle'
          : a.severity === 'warning'
            ? 'alertTriangle'
            : 'info';
      const resolve =
        resolveBtn && !a.resolved
          ? `<button type="button" class="btn btn-sm btn-ghost resolve-alert" data-id="${a.id}">Resolve</button>`
          : '';
      return `<article class="alert-card ${a.severity}">
        <span class="alert-icon">${icon(iconName)}</span>
        <section class="alert-body">
          <p class="alert-msg">${escapeHtml(a.message)}</p>
          <p class="alert-time">${timeAgo(a.createdAt)}</p>
        </section>
        ${resolve}
      </article>`;
    })
    .join('');
}

function renderActivity(container, items) {
  if (!container) return;
  if (!items.length) {
    container.innerHTML = '<p class="empty-state">No recent activity.</p>';
    return;
  }
  container.innerHTML = items
    .map(
      (e) => `<article class="feed-item">
        <span class="feed-dot" style="background:${e.color}"></span>
        <section>
          <p class="feed-msg">${escapeHtml(e.message)}</p>
          <p class="feed-time">${timeAgo(e.createdAt)}</p>
        </section>
      </article>`
    )
    .join('');
}

function getPageHtml(page) {
  if (page === 'dashboard') {
    return `
      <header class="page-intro">
        <p class="page-intro-eyebrow">Operations overview</p>
        <p class="page-intro-desc">Live KPIs and sensor-driven monitoring across your waste network.</p>
      </header>
      <section class="kpi-grid">
        <article class="kpi-card kpi-card--blue">
          <span class="kpi-icon" aria-hidden="true">${icon('bins')}</span>
          <p class="kpi-label">Active bins</p>
          <p class="kpi-value" id="kpi-bins">—</p>
          <p class="kpi-sub">Registered in network</p>
        </article>
        <article class="kpi-card kpi-card--green">
          <span class="kpi-icon" aria-hidden="true">${icon('collections')}</span>
          <p class="kpi-label">Collection efficiency</p>
          <p class="kpi-value text-success" id="kpi-eff">—</p>
          <p class="kpi-sub">Based on live fill levels</p>
        </article>
        <article class="kpi-card kpi-card--amber">
          <span class="kpi-icon" aria-hidden="true">${icon('truck')}</span>
          <p class="kpi-label">Needs collection</p>
          <p class="kpi-value text-warning" id="kpi-need">—</p>
          <p class="kpi-sub">Fill at 70% or above</p>
        </article>
        <article class="kpi-card kpi-card--red">
          <span class="kpi-icon" aria-hidden="true">${icon('alertCircle')}</span>
          <p class="kpi-label">Critical</p>
          <p class="kpi-value text-danger" id="kpi-crit">—</p>
          <p class="kpi-sub">Fill at 90% or above</p>
        </article>
      </section>
      <section>
        <header class="section-header"><h2 class="section-title">Bin monitoring</h2><span class="section-badge" id="binCountBadge">Live</span></header>
        <section class="bin-grid" id="binGrid"></section>
      </section>
      <section class="two-col">
        <article class="chart-card"><h3 class="chart-title">Fill level trend (7 days)</h3><section class="chart-wrap-md"><canvas id="lineChart"></canvas></section></article>
        <article class="chart-card"><h3 class="chart-title">Waste type distribution</h3><section class="donut-wrap"><canvas id="donutChart" width="110" height="110"></canvas><section class="donut-legend" id="donutLegend"></section></section></article>
      </section>
      <section class="two-col">
        <article class="chart-card"><h3 class="chart-title">Daily collections</h3><section class="chart-wrap-sm"><canvas id="barChart"></canvas></section></article>
        <article class="chart-card"><h3 class="chart-title">Active alerts</h3><section class="alerts-list" id="dashboardAlerts"></section></article>
      </section>
      <article class="chart-card"><h3 class="chart-title">Recent activity</h3><section id="activityFeed"></section></article>
      <section id="dashboardSensorInsights"></section>`;
  }
  if (page === 'bins') {
    return `<section class="bins-page">
      <header class="page-intro page-intro--compact">
        <p class="page-intro-eyebrow">Fleet management</p>
        <p class="page-intro-desc">Register bins and monitor live sensor telemetry per device.</p>
      </header>
      <header class="section-header">
        <h2 class="section-title">All bins</h2>
        <div class="section-actions">
          <span class="section-badge" id="binsTotalBadge">—</span>
          <button type="button" class="btn btn-primary" id="openAddBin" data-require="bins.write">${icon('plus')} Add bin</button>
        </div>
      </header>
      <section class="bin-grid bin-grid-wide" id="binsPageGrid"></section>
      ${renderAddBinModal('')}</section>`;
  }
  if (page === 'collections') {
    return `<section class="collections-page" id="collectionsRoot"></section>`;
  }
  if (page === 'analytics') {
    return `<section class="analytics-page" id="analyticsRoot"></section>`;
  }
  if (page === 'map') {
    return `<section class="map-page">
      <header class="page-intro page-intro--compact">
        <p class="page-intro-eyebrow">Geographic view</p>
        <p class="page-intro-desc">Bins color-coded by fill status. Click a marker for details.</p>
      </header>
      <header class="section-header">
        <h2 class="section-title">Bin locations</h2>
        <span class="section-badge" id="mapBinCount">—</span>
      </header>
      <section class="map-wrap">
        <section id="mapContainer" class="map-container"></section>
        <aside class="map-legend" aria-label="Map legend">
          <span class="legend-item"><i class="legend-dot normal"></i> Normal</span>
          <span class="legend-item"><i class="legend-dot warning"></i> Warning</span>
          <span class="legend-item"><i class="legend-dot critical"></i> Critical</span>
        </aside>
      </section>
    </section>`;
  }
  if (page === 'alerts') {
    return `<section class="alerts-page-wrap">
      <header class="page-intro">
        <p class="page-intro-eyebrow">Incident center</p>
        <p class="page-intro-desc">Active alerts from sensor thresholds and fleet events.</p>
      </header>
      <section class="alerts-list alerts-page" id="alertsPageList"></section>
    </section>`;
  }
  if (page === 'settings') {
    return renderSettingsPage(Auth.getUser());
  }
  return '';
}

function navigate(page) {
  if (!PAGES[page]) return;
  state.page = page;
  document.querySelectorAll('.nav-item').forEach((n) => {
    n.classList.toggle('active', n.dataset.page === page);
  });
  const meta = PAGES[page];
  document.getElementById('pageTitle').textContent = meta.title;
  document.getElementById('pageSubtitle').textContent = meta.subtitle;
  const content = document.getElementById('content');
  content.classList.toggle('content--settings', page === 'settings');
  content.innerHTML = getPageHtml(page);
  UI.pageEnter(content);
  refreshIcons?.();
  Permissions.applyShell();
  loadPageData(page);

  // Refresh animations after page load
  setTimeout(() => {
    if (typeof Animations !== 'undefined') {
      Animations.refresh();
    }
  }, 100);
}

async function loadPageData(page) {
  try {
    if (page === 'dashboard') {
      const data = await API.dashboard();
      state.bins = data.bins;
      setKpis(data.kpis);
      renderBinGrid(document.getElementById('binGrid'), data.bins);
      const badge = document.getElementById('binCountBadge');
      if (badge) badge.textContent = `Live · ${data.bins.length} of ${data.kpis.activeBins}`;
      renderAlertsList(document.getElementById('dashboardAlerts'), data.alerts, {
        resolveBtn: Permissions.can('alerts.resolve'),
      });
      renderActivity(document.getElementById('activityFeed'), data.activity);
      ChartManager.initLineChart('lineChart', data.fillTrend);
      ChartManager.initDonutChart('donutChart', data.wasteTypes, 'donutLegend');
      ChartManager.initBarChart('barChart', data.dailyCollections);
      const sensorEl = document.getElementById('dashboardSensorInsights');
      if (sensorEl) {
        sensorEl.innerHTML = renderSensorInsightsSection(
          data.sensorStats,
          data.sensorFleet,
          data.recentReadings,
          { compact: true }
        );
      }
    } else if (page === 'bins') {
      const data = await API.bins();
      state.bins = data.bins;
      const badge = document.getElementById('binsTotalBadge');
      if (badge) badge.textContent = `${data.bins.length} bins`;
      const idInput = document.querySelector('#addBinForm input[name="id"]');
      if (idInput) idInput.placeholder = data.nextId || 'B-01';
      renderBinGrid(document.getElementById('binsPageGrid'), data.bins, {
        showCollect: Permissions.can('bins.collect'),
      });
      bindAddBinModal(() => loadPageData('bins'));
    } else if (page === 'collections') {
      const data = await loadCollectionsPage();
      const root = document.getElementById('collectionsRoot');
      if (root) {
        root.innerHTML = renderCollectionsPage(data, {
          readOnly: !Permissions.can('collections.manage'),
        });
      }
    } else if (page === 'analytics') {
      const data = await API.analytics();
      const root = document.getElementById('analyticsRoot');
      if (root) root.innerHTML = renderAnalyticsPage(data);
      setKpis(data.kpis);
      ChartManager.initLineChart('analyticsLine', data.fillTrend);
      ChartManager.initHourlyChart('analyticsHourly', data.hourlyActivity);
      ChartManager.initDonutChart('analyticsDonut', data.wasteTypes, 'analyticsDonutLegend');
      ChartManager.initBarChart('analyticsBar', data.dailyCollections);
    } else if (page === 'map') {
      const data = await API.bins();
      state.bins = data.bins;
      initMap(data.bins);
    } else if (page === 'alerts') {
      const data = await API.alerts(true);
      renderAlertsList(document.getElementById('alertsPageList'), data.alerts, {
        resolveBtn: Permissions.can('alerts.resolve'),
      });
    } else if (page === 'settings') {
      bindSettingsPage();
    }
  } catch (err) {
    console.error(err);
  }
}

function initMap(bins) {
  const el = document.getElementById('mapContainer');
  if (!el) return;
  const count = document.getElementById('mapBinCount');
  if (count) count.textContent = `${bins.length} bins`;
  if (state.map) {
    state.map.remove();
    state.map = null;
  }
  const center = bins.length ? [bins[0].lat, bins[0].lng] : [28.6139, 77.209];
  state.map = L.map(el).setView(center, 13);
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '&copy; OpenStreetMap contributors',
  }).addTo(state.map);
  bins.forEach((b) => {
    const color =
      b.status === 'critical' ? '#ef4444' : b.status === 'warning' ? '#f59e0b' : '#10b981';
    L.circleMarker([b.lat, b.lng], {
      radius: 8,
      fillColor: color,
      color: '#fff',
      weight: 2,
      fillOpacity: 0.9,
    })
      .addTo(state.map)
      .bindPopup(
        `<strong>${escapeHtml(b.id)}</strong><br>${escapeHtml(b.location)}<br>${b.fill}% full`
      );
  });
  setTimeout(() => state.map?.invalidateSize(), 150);
}

function connectWebSocket() {
  const token = Auth.getToken();
  const proto = location.protocol === 'https:' ? 'wss' : 'ws';
  state.ws = new WebSocket(`${proto}://${location.host}/ws?token=${token}`);
  state.ws.onmessage = (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.kpis) setKpis(msg.kpis);
    if (msg.type === 'bin_update' && msg.bin) {
      const idx = state.bins.findIndex((b) => b.id === msg.bin.id);
      if (idx >= 0) state.bins[idx] = msg.bin;
      updateBinCard(msg.bin);
      if (document.getElementById('sensorLiveFeed')) {
        API.sensorInsights().then(refreshSensorInsightsUI).catch(() => {});
      }
    }
    if (msg.type === 'refresh') loadPageData(state.page);
  };
  state.ws.onclose = () => setTimeout(connectWebSocket, 3000);
}

function updateClock() {
  const el = document.getElementById('clock');
  if (el) el.textContent = new Date().toLocaleTimeString('en-GB');
}

function bindUI() {
  document.querySelectorAll('.nav-item').forEach((item) => {
    item.addEventListener('click', () => navigate(item.dataset.page));
  });
  document.getElementById('toggleSidebar')?.addEventListener('click', () => {
    document.getElementById('sidebar').classList.toggle('expanded');
  });
  document.getElementById('userMenuBtn')?.addEventListener('click', () => navigate('settings'));
  document.getElementById('content').addEventListener('click', async (e) => {
    const collect = e.target.closest('[data-collect]');
    if (collect) {
      await API.collectBin(collect.dataset.collect);
      UI.toast('Bin marked as collected', 'success');
      loadPageData(state.page);
    }
    const resolve = e.target.closest('.resolve-alert');
    if (resolve) {
      await API.resolveAlert(resolve.dataset.id);
      UI.toast('Alert resolved', 'success');
      loadPageData('alerts');
    }
    const statusBtn = e.target.closest('[data-status][data-bin]');
    if (statusBtn) {
      await API.setCollectionStatus(statusBtn.dataset.bin, statusBtn.dataset.status);
      UI.toast('Collection status updated', 'success');
      loadPageData(state.page);
    }
  });
  const user = Auth.getUser();
  if (user) {
    const nameEl = document.getElementById('userName');
    const avatarEl = document.getElementById('userAvatar');
    if (nameEl) nameEl.textContent = user.name;
    if (avatarEl) avatarEl.textContent = Auth.initials(user.name);
  }
}

document.addEventListener('DOMContentLoaded', () => {
  if (!Auth.requireAuth()) return;
  initShellIcons();
  bindUI();
  Permissions.applyShell();
  UI.initMobileNav();
  setInterval(updateClock, 1000);
  updateClock();
  connectWebSocket();
  const welcome = sessionStorage.getItem('sw_welcome');
  if (welcome) {
    sessionStorage.removeItem('sw_welcome');
    UI.toast(welcome, 'info');
  }
  navigate('dashboard');
  requestAnimationFrame(() => UI.hideAppLoader());
});
