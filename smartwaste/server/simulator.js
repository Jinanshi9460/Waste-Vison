const db = require('./db');

const INTERVAL_MS = 8000;

function startSimulator(broadcast) {
  setInterval(() => {
    const bins = db.getBins();
    if (!bins.length) return;

    const target = bins[Math.floor(Math.random() * bins.length)];
    let fill = target.fill + (Math.random() > 0.35 ? 1 : -1) * Math.floor(1 + Math.random() * 4);
    fill = Math.max(5, Math.min(100, fill));

    const battery = Math.max(
      5,
      target.battery + (Math.random() > 0.7 ? -1 : 0) * Math.floor(Math.random() * 3)
    );

    const updated = db.ingestSensorReading(target.id, {
      fillPercent: fill,
      batteryPercent: battery,
      wifiOnline: true,
    });

    broadcast({
      type: 'bin_update',
      bin: updated,
      kpis: db.getKpis(),
    });
  }, INTERVAL_MS);

  setInterval(() => {
    broadcast({
      type: 'heartbeat',
      kpis: db.getKpis(),
      timestamp: new Date().toISOString(),
    });
  }, 30000);
}

module.exports = { startSimulator };
