const db = require('./db');

function getInsights() {
  const bins = db.getBins();
  const items = [];

  const critical = bins.filter((b) => b.status === 'critical');
  if (critical.length) {
    items.push({
      type: 'critical',
      title: `${critical.length} bin${critical.length > 1 ? 's' : ''} at critical fill`,
      detail: critical.map((b) => `${b.id} (${b.fill}%)`).join(', '),
      severity: 'high',
    });
  }

  const fleet = db.getSensorFleet();
  const connected = fleet.filter((s) => s.connectionState === 'connected').length;
  const awaiting = fleet.filter((s) => s.connectionState === 'awaiting').length;
  const stale = fleet.filter((s) => s.connectionState === 'stale').length;

  if (connected > 0) {
    items.push({
      type: 'success',
      title: `${connected} sensor${connected > 1 ? 's' : ''} actively reporting`,
      detail: 'Receiving live readings — dashboards and alerts are updating in real time.',
      severity: 'low',
    });
  }

  if (awaiting > 0) {
    items.push({
      type: 'offline',
      title: `${awaiting} bin${awaiting > 1 ? 's' : ''} awaiting first sensor connection`,
      detail: 'Register the bin ID on your ESP32 and POST to the sensor API to go live.',
      severity: 'medium',
    });
  }

  if (stale > 0) {
    items.push({
      type: 'offline',
      title: `${stale} sensor${stale > 1 ? 's' : ''} stopped reporting`,
      detail: 'Previously connected but no reading in 15+ minutes — check power or WiFi.',
      severity: 'medium',
    });
  }

  const lowBattery = bins.filter((b) => b.battery <= 20);
  if (lowBattery.length) {
    items.push({
      type: 'battery',
      title: `${lowBattery.length} low-battery sensor${lowBattery.length > 1 ? 's' : ''}`,
      detail: lowBattery.map((b) => `${b.id}: ${b.battery}%`).join(', '),
      severity: 'medium',
    });
  }

  const fastFill = db.getFastestFillingBins(3);
  if (fastFill.length) {
    items.push({
      type: 'trend',
      title: 'Fastest filling locations (24h)',
      detail: fastFill.map((b) => `${b.id} +${b.delta}% at ${b.location}`).join(' · '),
      severity: 'info',
    });
  }

  const scheduled = bins.filter((b) => b.collectionStatus === 'scheduled').length;
  const inProgress = bins.filter((b) => b.collectionStatus === 'in_progress').length;
  if (scheduled + inProgress > 0) {
    items.push({
      type: 'collection',
      title: 'Collection queue active',
      detail: `${scheduled} scheduled, ${inProgress} in progress — from live fill thresholds.`,
      severity: 'info',
    });
  }

  const collectedToday = db.getCollectionsTodayCount();
  if (collectedToday > 0) {
    items.push({
      type: 'success',
      title: `${collectedToday} collection${collectedToday > 1 ? 's' : ''} completed today`,
      detail: 'Based on confirmed collection events from the field.',
      severity: 'low',
    });
  }

  if (!items.length) {
    items.push({
      type: 'success',
      title: 'Network healthy',
      detail: 'All sensors reporting normally. No immediate action required.',
      severity: 'low',
    });
  }

  return items;
}

module.exports = { getInsights };
