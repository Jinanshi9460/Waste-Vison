const COLLECTION_LABELS = {
  scheduled: 'Scheduled',
  in_progress: 'In progress',
  collected: 'Collected today',
};

function renderCollectionColumn(title, bins, emptyMsg, readOnly) {
  const cards = bins.length
    ? bins
        .map(
          (b) => {
            const actions = readOnly
              ? ''
              : `<div class="collection-actions">
          ${
            b.collectionStatus === 'scheduled'
              ? `<button type="button" class="btn btn-sm btn-primary" data-status="in_progress" data-bin="${escapeHtml(b.id)}">Start</button>`
              : ''
          }
          ${
            b.collectionStatus === 'in_progress'
              ? `<button type="button" class="btn btn-sm btn-primary" data-status="collected" data-bin="${escapeHtml(b.id)}">Complete</button>`
              : ''
          }
          ${
            b.fill >= 70 && b.collectionStatus === 'none'
              ? `<button type="button" class="btn btn-sm btn-secondary" data-status="scheduled" data-bin="${escapeHtml(b.id)}">Schedule</button>`
              : ''
          }
        </div>`;
            return `
      <article class="collection-card status-${b.status}">
        <header>
          <strong>${escapeHtml(b.id)}</strong>
          <span class="fill-pill">${b.fill}%</span>
        </header>
        <p>${escapeHtml(b.location)}</p>
        <p class="collection-card-meta">${b.sensorOnline ? 'Sensor online' : 'Sensor offline'} · ${timeAgo(b.updatedAt)}</p>
        ${actions}
      </article>`;
          }
        )
        .join('')
    : `<p class="column-empty">${emptyMsg}</p>`;
  return `
    <section class="collection-column">
      <header class="column-head">
        <h3>${title}</h3>
        <span class="column-count">${bins.length}</span>
      </header>
      <div class="column-cards">${cards}</div>
    </section>`;
}

function renderCollectionsPage(data, opts = {}) {
  const s = data.summary;
  const g = data.groups;
  const readOnly = opts.readOnly || false;
  const hint = readOnly
    ? '<p class="page-hint page-hint--readonly">View-only — you cannot change collection status.</p>'
    : '<p class="page-hint">Statuses update from sensor fill levels (≥70% auto-schedules) and field actions.</p>';
  return `
    <header class="page-intro">
      <p class="page-intro-eyebrow">Pickup workflow</p>
      <p class="page-intro-desc">Track collection routes from sensor threshold to completion.</p>
    </header>
    <section class="collections-summary">
      <article class="summary-pill"><span class="summary-num">${s.needsPickup}</span> need pickup</article>
      <article class="summary-pill summary-pill--blue"><span class="summary-num">${s.scheduled}</span> scheduled</article>
      <article class="summary-pill summary-pill--amber"><span class="summary-num">${s.inProgress}</span> in progress</article>
      <article class="summary-pill summary-pill--green"><span class="summary-num">${s.collectedToday}</span> done today</article>
    </section>
    ${hint}
    <section class="collections-board">
      ${renderCollectionColumn('Needs pickup', g.needsPickup, 'No bins above threshold', readOnly)}
      ${renderCollectionColumn('Scheduled', g.scheduled, 'None scheduled', readOnly)}
      ${renderCollectionColumn('In progress', g.inProgress, 'No active routes', readOnly)}
      ${renderCollectionColumn('Collected today', g.collectedToday, 'No collections yet today', readOnly)}
    </section>`;
}

function loadCollectionsPage() {
  return API.collections();
}

window.renderCollectionsPage = renderCollectionsPage;
window.loadCollectionsPage = loadCollectionsPage;
