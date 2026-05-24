const SENSOR_STATE = {
  connected: { label: 'Connected', class: 'connected', desc: 'Reporting live' },
  stale: { label: 'Offline', class: 'stale', desc: 'No recent data' },
  awaiting: { label: 'Awaiting', class: 'awaiting', desc: 'Not connected yet' },
};

function renderSensorStatusPills(stats) {
  const connected = stats?.onlineSensors ?? 0;
  const total = stats?.totalBins ?? 0;
  const awaiting = stats?.awaiting ?? 0;
  const stale = stats?.stale ?? 0;
  return `
    <div class="sensor-pills">
      <span class="sensor-pill-stat connected"><span class="dot"></span>${connected} connected</span>
      <span class="sensor-pill-stat stale"><span class="dot"></span>${stale} offline</span>
      <span class="sensor-pill-stat awaiting"><span class="dot"></span>${awaiting} awaiting</span>
      <span class="sensor-pill-stat muted">${total} bins total</span>
    </div>`;
}

function renderSensorFleetTable(fleet) {
  if (!fleet?.length) {
    return '<p class="empty-state">No bins registered. Add a bin, then connect your sensor.</p>';
  }
  const rows = fleet
    .map((s) => {
      const st = SENSOR_STATE[s.connectionState] || SENSOR_STATE.awaiting;
      const lastAt = s.lastReadingAt
        ? timeAgo(s.lastReadingAt)
        : s.connectionState === 'awaiting'
          ? '—'
          : 'Never';
      const rssi = s.lastRssi != null ? `${s.lastRssi} dBm` : '—';
      return `<tr class="fleet-row fleet-${st.class}">
        <td>
          <strong>${escapeHtml(s.binId)}</strong>
          <span class="fleet-loc">${escapeHtml(s.location)}</span>
        </td>
        <td><span class="fleet-status ${st.class}"><span class="dot"></span>${st.label}</span></td>
        <td>${lastAt}</td>
        <td><span class="fill-cell fill-${s.status}">${s.fill}%</span></td>
        <td>${s.battery}%</td>
        <td>${rssi}</td>
        <td>${s.readings24h}</td>
        <td>${s.totalReadings}</td>
      </tr>`;
    })
    .join('');

  return `
    <div class="fleet-table-wrap">
      <table class="fleet-table">
        <thead>
          <tr>
            <th>Bin</th>
            <th>Sensor</th>
            <th>Last signal</th>
            <th>Fill</th>
            <th>Battery</th>
            <th>Signal</th>
            <th>24h reads</th>
            <th>Total</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
    </div>`;
}

function renderSensorLiveFeed(readings) {
  if (!readings?.length) {
    return '<p class="feed-empty">No sensor readings yet. Connect a device and POST to the sensor API.</p>';
  }
  return readings
    .map(
      (r) => `
    <article class="sensor-feed-item">
      <span class="feed-pulse" aria-hidden="true"></span>
      <section>
        <p class="feed-main"><strong>${escapeHtml(r.binId)}</strong> · ${escapeHtml(r.location)}</p>
        <p class="feed-data">Fill ${r.fill}% · Battery ${r.battery ?? '—'}%${r.rssi != null ? ` · ${r.rssi} dBm` : ''}</p>
      </section>
      <time class="feed-ts">${timeAgo(r.recordedAt)}</time>
    </article>`
    )
    .join('');
}

function renderSensorInsightsSection(stats, fleet, readings, opts = {}) {
  const compact = opts.compact || false;
  const pills = renderSensorStatusPills(stats);

  if (compact) {
    return `
      <article class="panel sensor-panel sensor-panel--compact" id="sensorInsightsCompact">
        <header class="panel-head">
          <h3>Sensor connectivity</h3>
          <span class="panel-badge" id="sensorLiveBadge">${stats?.onlineSensors ?? 0} live</span>
        </header>
        ${pills}
        <div class="sensor-feed-list sensor-feed-list--compact" id="sensorLiveFeed">${renderSensorLiveFeed(readings)}</div>
      </article>`;
  }

  return `
    <section class="sensor-insights-section" id="sensorInsightsSection">
      <header class="section-header">
        <h2 class="section-title">Sensor fleet status</h2>
        <span class="section-badge">Updates when sensors connect</span>
      </header>
      ${pills}
      <div class="sensor-insights-grid">
        <article class="panel sensor-panel">
          <header class="panel-head">
            <h3>All sensors</h3>
            <span class="panel-hint">Connection state per bin</span>
          </header>
          <div id="sensorFleetTable">${renderSensorFleetTable(fleet)}</div>
        </article>
        <article class="panel sensor-panel">
          <header class="panel-head">
            <h3>Live reading feed</h3>
            <span class="panel-hint">Latest sensor payloads</span>
          </header>
          <div class="sensor-feed-list" id="sensorLiveFeed">${renderSensorLiveFeed(readings)}</div>
        </article>
      </div>
    </section>`;
}

function refreshSensorInsightsUI(data) {
  const stats = data.sensorStats || data.stats;
  const fleet = data.sensorFleet || data.fleet;
  const readings = data.recentReadings || [];

  const pills = document.querySelector('.sensor-pills');
  if (pills && stats) {
    const tmp = document.createElement('div');
    tmp.innerHTML = renderSensorStatusPills(stats);
    pills.replaceWith(tmp.firstElementChild);
  }

  const table = document.getElementById('sensorFleetTable');
  if (table && fleet) table.innerHTML = renderSensorFleetTable(fleet);

  const feed = document.getElementById('sensorLiveFeed');
  if (feed) feed.innerHTML = renderSensorLiveFeed(readings);

  const badge = document.getElementById('sensorLiveBadge');
  if (badge && stats) badge.textContent = `${stats.onlineSensors ?? 0} live`;
}

window.SENSOR_STATE = SENSOR_STATE;
window.renderSensorInsightsSection = renderSensorInsightsSection;
window.refreshSensorInsightsUI = refreshSensorInsightsUI;
