const CHART_DEFAULTS = {
  tooltip: {
    backgroundColor: 'rgba(15, 23, 42, 0.95)',
    borderColor: 'rgba(255, 255, 255, 0.08)',
    borderWidth: 1,
    titleColor: '#f8fafc',
    bodyColor: '#94a3b8',
    padding: 12,
    cornerRadius: 10,
    titleFont: { weight: '600', family: "'Plus Jakarta Sans', sans-serif" },
    bodyFont: { family: "'Plus Jakarta Sans', sans-serif" },
  },
  ticks: {
    color: '#94a3b8',
    font: { size: 11, family: "'Plus Jakarta Sans', sans-serif" },
  },
  grid: { color: 'rgba(15, 23, 42, 0.06)' },
};

const chartInstances = {};

function destroyChart(id) {
  if (chartInstances[id]) {
    chartInstances[id].destroy();
    delete chartInstances[id];
  }
}

function initLineChart(canvasId, data) {
  destroyChart(canvasId);
  const ctx = document.getElementById(canvasId);
  if (!ctx) return;
  chartInstances[canvasId] = new Chart(ctx, {
    type: 'line',
    data: {
      labels: data.labels,
      datasets: [
        {
          label: 'Average fill',
          data: data.avg,
          borderColor: '#3b82f6',
          backgroundColor: 'rgba(59, 130, 246, 0.1)',
          fill: true,
          tension: 0.35,
          borderWidth: 2,
          pointRadius: 3,
        },
        {
          label: 'Peak fill',
          data: data.peak,
          borderColor: '#ef4444',
          backgroundColor: 'rgba(220, 38, 38, 0.05)',
          fill: false,
          tension: 0.35,
          borderWidth: 1.5,
          borderDash: [4, 3],
          pointRadius: 2,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false }, tooltip: CHART_DEFAULTS.tooltip },
      scales: {
        x: { grid: CHART_DEFAULTS.grid, ticks: CHART_DEFAULTS.ticks },
        y: {
          grid: CHART_DEFAULTS.grid,
          ticks: { ...CHART_DEFAULTS.ticks, callback: (v) => v + '%' },
          min: 0,
          max: 100,
        },
      },
    },
  });
}

function initDonutChart(canvasId, wasteTypes, legendId) {
  destroyChart(canvasId);
  const ctx = document.getElementById(canvasId);
  if (!ctx) return;
  chartInstances[canvasId] = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels: wasteTypes.map((d) => d.label),
      datasets: [
        {
          data: wasteTypes.map((d) => d.val),
          backgroundColor: wasteTypes.map((d) => d.color),
          borderWidth: 0,
        },
      ],
    },
    options: {
      responsive: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          ...CHART_DEFAULTS.tooltip,
          callbacks: { label: (c) => ` ${c.label}: ${c.parsed}%` },
        },
      },
      cutout: '68%',
    },
  });
  const legend = document.getElementById(legendId);
  if (legend) {
    legend.innerHTML = wasteTypes
      .map(
        (d) => `
      <div class="donut-leg-row">
        <span class="donut-leg-label"><span class="donut-leg-dot" style="background:${d.color}"></span>${escapeHtml(d.label)}</span>
        <span class="donut-leg-val">${d.val}%</span>
      </div>`
      )
      .join('');
  }
}

function initBarChart(canvasId, data) {
  destroyChart(canvasId);
  const ctx = document.getElementById(canvasId);
  if (!ctx) return;
  chartInstances[canvasId] = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: data.labels,
      datasets: [
        {
          label: 'Collections',
          data: data.counts,
          backgroundColor: 'rgba(59, 130, 246, 0.2)',
          borderColor: '#3b82f6',
          borderWidth: 1,
          borderRadius: 4,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false }, tooltip: CHART_DEFAULTS.tooltip },
      scales: {
        x: { grid: CHART_DEFAULTS.grid, ticks: CHART_DEFAULTS.ticks },
        y: { grid: CHART_DEFAULTS.grid, ticks: CHART_DEFAULTS.ticks, beginAtZero: true },
      },
    },
  });
}

function initHourlyChart(canvasId, data) {
  destroyChart(canvasId);
  const ctx = document.getElementById(canvasId);
  if (!ctx) return;
  chartInstances[canvasId] = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: data.labels,
      datasets: [
        {
          label: 'Sensor readings',
          data: data.counts,
          backgroundColor: 'rgba(37, 99, 235, 0.35)',
          borderColor: '#2563eb',
          borderWidth: 1,
          borderRadius: 3,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false }, tooltip: CHART_DEFAULTS.tooltip },
      scales: {
        x: {
          grid: CHART_DEFAULTS.grid,
          ticks: { ...CHART_DEFAULTS.ticks, maxRotation: 0, autoSkip: true, maxTicksLimit: 12 },
        },
        y: { grid: CHART_DEFAULTS.grid, ticks: CHART_DEFAULTS.ticks, beginAtZero: true },
      },
    },
  });
}

window.ChartManager = { initLineChart, initDonutChart, initBarChart, initHourlyChart, destroyChart };
