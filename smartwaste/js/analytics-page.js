function renderAnalyticsPage(data) {
  const stats = data.sensorStats || data.stats || {};
  const insights = data.insights || [];
  const fast = data.fastFilling || [];

  const insightHtml = insights
    .map(
      (i) => `
    <article class="insight-card insight-${i.severity}">
      <span class="insight-dot"></span>
      <section>
        <h4>${escapeHtml(i.title)}</h4>
        <p>${escapeHtml(i.detail)}</p>
      </section>
    </article>`
    )
    .join('');

  const fastHtml = fast.length
    ? fast
        .map(
          (b) => `
      <li class="rank-item">
        <span class="rank-id">${escapeHtml(b.id)}</span>
        <span class="rank-loc">${escapeHtml(b.location)}</span>
        <span class="rank-delta">+${b.delta}%</span>
      </li>`
        )
        .join('')
    : '<li class="rank-empty">Waiting for 24h of sensor readings…</li>';

  return `
    <header class="page-intro">
      <p class="page-intro-eyebrow">Sensor intelligence</p>
      <p class="page-intro-desc">Analytics and insights derived from live IoT readings.</p>
    </header>
    <section class="analytics-hero">
      <article class="hero-stat">
        <p class="hero-label">Sensor readings (24h)</p>
        <p class="hero-value">${stats.readings24h ?? 0}</p>
        <p class="hero-sub">${stats.totalReadings ?? 0} total in database</p>
      </article>
      <article class="hero-stat hero-stat--blue">
        <p class="hero-label">Sensors online</p>
        <p class="hero-value">${stats.onlineSensors ?? 0}<span class="hero-denom">/${stats.totalBins ?? 0}</span></p>
        <p class="hero-sub">Reported within 15 minutes</p>
      </article>
      <article class="hero-stat hero-stat--green">
        <p class="hero-label">Avg fill level</p>
        <p class="hero-value" id="kpi-avg">—</p>
        <p class="hero-sub">Across active bins</p>
      </article>
      <article class="hero-stat hero-stat--amber">
        <p class="hero-label">Needs collection</p>
        <p class="hero-value" id="kpi-need">—</p>
        <p class="hero-sub">Fill ≥ 70% (sensor threshold)</p>
      </article>
    </section>

    <section class="analytics-grid">
      <article class="panel panel-insights">
        <header class="panel-head">
          <h3>Sensor insights</h3>
          <span class="panel-badge">Live analysis</span>
        </header>
        <div class="insight-list">${insightHtml}</div>
      </article>

      <article class="panel">
        <header class="panel-head"><h3>Fastest filling (24h)</h3></header>
        <ul class="rank-list">${fastHtml}</ul>
      </article>
    </section>

    <section class="two-col analytics-charts">
      <article class="panel chart-panel">
        <header class="panel-head"><h3>Fill level trend</h3><span class="panel-hint">From sensor readings</span></header>
        <div class="chart-wrap-lg"><canvas id="analyticsLine"></canvas></div>
      </article>
      <article class="panel chart-panel">
        <header class="panel-head"><h3>Sensor activity by hour</h3><span class="panel-hint">Last 24 hours</span></header>
        <div class="chart-wrap-lg"><canvas id="analyticsHourly"></canvas></div>
      </article>
    </section>

    <section class="two-col analytics-charts">
      <article class="panel chart-panel">
        <header class="panel-head"><h3>Waste mix</h3></header>
        <section class="donut-wrap donut-wrap--lg">
          <canvas id="analyticsDonut" width="140" height="140"></canvas>
          <section class="donut-legend" id="analyticsDonutLegend"></section>
        </section>
      </article>
      <article class="panel chart-panel">
        <header class="panel-head"><h3>Collections completed</h3><span class="panel-hint">Confirmed events</span></header>
        <div class="chart-wrap-md"><canvas id="analyticsBar"></canvas></div>
      </article>
    </section>
    ${renderSensorInsightsSection(stats, data.sensorFleet, data.recentReadings)}`;
}

function loadAnalyticsPage() {
  return API.analytics().then((data) => {
    setKpis(data.kpis);
    ChartManager.initLineChart('analyticsLine', data.fillTrend);
    ChartManager.initHourlyChart('analyticsHourly', data.hourlyActivity);
    ChartManager.initDonutChart('analyticsDonut', data.wasteTypes, 'analyticsDonutLegend');
    ChartManager.initBarChart('analyticsBar', data.dailyCollections);
    const hint = document.querySelector('.analytics-page .sensor-hint');
    if (hint && data.fillTrend?.empty) {
      hint.hidden = false;
    }
  });
}

window.renderAnalyticsPage = renderAnalyticsPage;
window.loadAnalyticsPage = loadAnalyticsPage;
