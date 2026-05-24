const CIRCUMFERENCE = 2 * Math.PI * 22;

function gaugeColor(fill) {
  if (fill >= 90) return 'var(--danger)';
  if (fill >= 70) return 'var(--warning)';
  return 'var(--success)';
}

function statusLabel(status) {
  if (status === 'critical') return 'Critical';
  if (status === 'warning') return 'Warning';
  return 'Normal';
}

function collectionTag(bin) {
  const map = {
    scheduled: '<span class="collection-tag scheduled">Scheduled</span>',
    in_progress: '<span class="collection-tag in-progress">In progress</span>',
    collected: '<span class="collection-tag done">Collected</span>',
  };
  return map[bin.collectionStatus] || '';
}

function buildBinCard(bin, opts = {}) {
  const offset = CIRCUMFERENCE * (1 - bin.fill / 100);
  const color = gaugeColor(bin.fill);
  const label = statusLabel(bin.status);
  const showCollect = opts.showCollect || false;
  const collectBtn = showCollect
    ? '<button type="button" class="btn btn-sm btn-secondary collect-btn" data-collect="' +
      escapeHtml(bin.id) +
      '">' + icon('truck') + ' Mark collected</button>'
    : '';

  const parts = [];
  parts.push('<article class="bin-card ' + bin.status + '" data-bin-id="' + escapeHtml(bin.id) + '">');
  parts.push('<div class="bin-header"><div>');
  parts.push('<div class="bin-id">' + escapeHtml(bin.id) + '</div>');
  parts.push('<div class="bin-location">' + escapeHtml(bin.location) + '</div></div>');
  parts.push(
    '<span class="bin-header-tags"><span class="bin-status ' +
      bin.status +
      '">' +
      label +
      '</span>' +
      collectionTag(bin) +
      '</span></div>'
  );
  parts.push('<div class="bin-card-body">');
  parts.push('<div class="bin-gauge-wrap"><div class="bin-gauge" aria-hidden="true">');
  parts.push('<svg width="56" height="56" viewBox="0 0 56 56">');
  parts.push('<circle class="gauge-track" cx="28" cy="28" r="22"/>');
  parts.push(
    '<circle class="gauge-fill" cx="28" cy="28" r="22" stroke="' +
      color +
      '" stroke-dasharray="' +
      CIRCUMFERENCE.toFixed(2) +
      '" stroke-dashoffset="' +
      offset.toFixed(2) +
      '" transform="rotate(-90 28 28)"/>'
  );
  parts.push('</svg><div class="gauge-center" style="color:' + color + '">' + bin.fill + '</div></div>');
  parts.push('<div class="bin-info"><div class="bin-fill-label" style="color:' + color + '">' + bin.fill + '%</div>');
  parts.push(
    '<div class="bin-meta">' +
      (bin.sensorOnline ? 'Sensor live' : 'Sensor offline') +
      ' · Updated ' +
      timeAgo(bin.updatedAt) +
      '</div></div></div>'
  );
  parts.push('<div class="bin-sensors">');
  parts.push('<span class="sensor-pill">' + icon('battery') + ' ' + bin.battery + '%</span>');
  parts.push(
    '<span class="sensor-pill' + (bin.wifi ? '' : ' offline') + '">' +
      icon(bin.wifi ? 'wifi' : 'wifiOff') + ' ' + (bin.wifi ? 'Online' : 'Offline') + '</span>'
  );
  parts.push('<span class="sensor-pill muted">' + escapeHtml(bin.wasteType) + '</span></div>');
  if (collectBtn) {
    parts.push('<div class="bin-card-actions">' + collectBtn + '</div>');
  }
  parts.push('</div>');
  parts.push(
    '<div class="bin-fill-bar" aria-hidden="true"><span class="bin-fill-bar-inner" style="width:' +
      bin.fill +
      '%;background:' +
      color +
      '"></span></div>'
  );
  parts.push('</article>');
  return parts.join('');
}


function renderBinGrid(container, bins, opts) {
  if (!container) return;
  if (!bins.length) {
    container.innerHTML = '<p class="empty-state">No bins registered yet.</p>';
    return;
  }
  container.innerHTML = bins.map((b) => buildBinCard(b, opts)).join('');
}

function updateBinCard(bin) {
  const el = document.querySelector('[data-bin-id="' + bin.id + '"]');
  if (!el) return;
  const parent = el.parentElement;
  const opts = el.querySelector('.collect-btn') ? { showCollect: true } : {};
  const tmp = document.createElement('div');
  tmp.innerHTML = buildBinCard(bin, opts);
  el.replaceWith(tmp.firstElementChild);
}

window.buildBinCard = buildBinCard;
window.renderBinGrid = renderBinGrid;
window.updateBinCard = updateBinCard;
