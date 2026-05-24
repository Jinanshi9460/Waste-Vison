const Database = require('./sqlite-compat');
const path = require('path');
const bcrypt = require('bcryptjs');
const { runMigrations } = require('./migrate');

const SENSOR_OFFLINE_MINUTES = 15;

const DB_PATH = path.join(__dirname, '..', 'data', 'smartwaste.db');

let db;

function getDb() {
  if (!db) {
    const fs = require('fs');
    fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
    db = new Database(DB_PATH);
    db.pragma('journal_mode = WAL');
    db.pragma('foreign_keys = ON');
    initSchema();
    runMigrations(db);
    seedIfEmpty();
  }
  return db;
}

function initSchema() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      name TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'viewer',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS bins (
      id TEXT PRIMARY KEY,
      location TEXT NOT NULL,
      lat REAL NOT NULL,
      lng REAL NOT NULL,
      waste_type TEXT NOT NULL DEFAULT 'general',
      fill_percent INTEGER NOT NULL DEFAULT 0,
      battery_percent INTEGER NOT NULL DEFAULT 100,
      wifi_online INTEGER NOT NULL DEFAULT 1,
      status TEXT NOT NULL DEFAULT 'ok',
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS alerts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      bin_id TEXT,
      severity TEXT NOT NULL,
      message TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      resolved INTEGER NOT NULL DEFAULT 0,
      FOREIGN KEY (bin_id) REFERENCES bins(id)
    );

    CREATE TABLE IF NOT EXISTS activity (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      type TEXT NOT NULL,
      message TEXT NOT NULL,
      color TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS fill_readings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      bin_id TEXT NOT NULL,
      fill_percent INTEGER NOT NULL,
      recorded_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (bin_id) REFERENCES bins(id)
    );

    CREATE TABLE IF NOT EXISTS collections (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      bin_id TEXT NOT NULL,
      collected_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (bin_id) REFERENCES bins(id)
    );
  `);
}

function computeStatus(fill) {
  if (fill >= 90) return 'critical';
  if (fill >= 70) return 'warning';
  return 'ok';
}

function seedIfEmpty() {
  const userCount = db.prepare('SELECT COUNT(*) AS c FROM users').get().c;
  if (userCount === 0) {
    const hash = bcrypt.hashSync('admin123', 10);
    db.prepare(
      'INSERT INTO users (email, password_hash, name, role) VALUES (?, ?, ?, ?)'
    ).run('admin@wastevision.city', hash, 'System Admin', 'admin');
  }

  const binCount = db.prepare('SELECT COUNT(*) AS c FROM bins').get().c;
  if (binCount === 0) {
    const bins = [
      { id: 'B-01', location: 'Central Park', lat: 28.6139, lng: 77.209, waste_type: 'general', fill: 42 },
      { id: 'B-02', location: 'Mall Road', lat: 28.6315, lng: 77.2167, waste_type: 'recyclable', fill: 88 },
      { id: 'B-03', location: 'Sector 18', lat: 28.6289, lng: 77.2065, waste_type: 'organic', fill: 76 },
      { id: 'B-04', location: 'City Square', lat: 28.6201, lng: 77.218, waste_type: 'general', fill: 35 },
      { id: 'B-05', location: 'Green Avenue', lat: 28.6088, lng: 77.222, waste_type: 'recyclable', fill: 52 },
      { id: 'B-06', location: 'Tech Park', lat: 28.635, lng: 77.23, waste_type: 'general', fill: 94 },
      { id: 'B-07', location: 'Railway Station', lat: 28.642, lng: 77.221, waste_type: 'general', fill: 91 },
      { id: 'B-08', location: 'Hospital Block', lat: 28.617, lng: 77.235, waste_type: 'hazardous', fill: 68 },
      { id: 'B-09', location: 'University Gate', lat: 28.625, lng: 77.198, waste_type: 'organic', fill: 55 },
      { id: 'B-10', location: 'Market Street', lat: 28.639, lng: 77.205, waste_type: 'general', fill: 82 },
      { id: 'B-11', location: 'Sports Complex', lat: 28.605, lng: 77.212, waste_type: 'recyclable', fill: 28 },
      { id: 'B-12', location: 'Metro Plaza', lat: 28.648, lng: 77.228, waste_type: 'general', fill: 97 },
    ];

    const insertBin = db.prepare(`
      INSERT INTO bins (id, location, lat, lng, waste_type, fill_percent, battery_percent, wifi_online, status, updated_at)
      VALUES (@id, @location, @lat, @lng, @waste_type, @fill, @battery, @wifi, @status, datetime('now'))
    `);

    const insertReading = db.prepare(
      'INSERT INTO fill_readings (bin_id, fill_percent) VALUES (?, ?)'
    );

    for (const b of bins) {
      const battery = 20 + Math.floor(Math.random() * 75);
      const wifi = Math.random() > 0.12 ? 1 : 0;
      insertBin.run({
        id: b.id,
        location: b.location,
        lat: b.lat,
        lng: b.lng,
        waste_type: b.waste_type,
        fill: b.fill,
        battery,
        wifi,
        status: computeStatus(b.fill),
      });
      insertReading.run(b.id, b.fill);
    }

    const activities = [
      ['alert', 'Bin B-12 reached critical fill level', '#dc2626'],
      ['collection', 'Route R-2 completed — 8 bins emptied', '#16a34a'],
      ['system', 'Daily sensor health check passed', '#2563eb'],
      ['onboard', 'Bin B-11 registered on network', '#64748b'],
    ];
    const insertAct = db.prepare(
      'INSERT INTO activity (type, message, color) VALUES (?, ?, ?)'
    );
    for (const [type, msg, color] of activities) insertAct.run(type, msg, color);

    const insertAlert = db.prepare(
      'INSERT INTO alerts (bin_id, severity, message) VALUES (?, ?, ?)'
    );
    insertAlert.run('B-12', 'critical', 'Bin B-12 at 97% — Metro Plaza');
    insertAlert.run('B-07', 'critical', 'Bin B-07 overflow risk — Railway Station');
    insertAlert.run('B-06', 'critical', 'Bin B-06 at 94% — Tech Park');
    insertAlert.run('B-03', 'warning', 'Bin B-03 battery low — Sector 18');
    insertAlert.run(null, 'info', 'Collection route R-4 optimized');
  }
}

function getBins() {
  return getDb()
    .prepare('SELECT * FROM bins ORDER BY fill_percent DESC')
    .all()
    .map(mapBin);
}

function getBin(id) {
  const row = getDb().prepare('SELECT * FROM bins WHERE id = ?').get(id);
  return row ? mapBin(row) : null;
}

function isSensorOnline(sensorLastSeen, wifiOnline) {
  if (sensorLastSeen) {
    const seen = new Date(sensorLastSeen.replace(' ', 'T') + 'Z');
    const mins = (Date.now() - seen.getTime()) / 60000;
    if (mins <= SENSOR_OFFLINE_MINUTES) return true;
  }
  return Boolean(wifiOnline);
}

function mapBin(row) {
  const collectionStatus = row.collection_status || 'none';
  return {
    id: row.id,
    location: row.location,
    lat: row.lat,
    lng: row.lng,
    wasteType: row.waste_type,
    fill: row.fill_percent,
    battery: row.battery_percent,
    wifi: Boolean(row.wifi_online),
    sensorOnline: isSensorOnline(row.sensor_last_seen, row.wifi_online),
    status: row.status,
    collectionStatus,
    lastCollectedAt: row.last_collected_at || null,
    sensorLastSeen: row.sensor_last_seen || null,
    updatedAt: row.updated_at,
  };
}

function updateBin(id, updates) {
  const fields = [];
  const values = [];
  if (updates.fill !== undefined) {
    fields.push('fill_percent = ?', 'status = ?');
    values.push(updates.fill, computeStatus(updates.fill));
  }
  if (updates.battery !== undefined) {
    fields.push('battery_percent = ?');
    values.push(updates.battery);
  }
  if (updates.wifi !== undefined) {
    fields.push('wifi_online = ?');
    values.push(updates.wifi ? 1 : 0);
  }
  fields.push("updated_at = datetime('now')");
  values.push(id);
  getDb()
    .prepare(`UPDATE bins SET ${fields.join(', ')} WHERE id = ?`)
    .run(...values);

  if (updates.fill !== undefined) {
    getDb()
      .prepare('INSERT INTO fill_readings (bin_id, fill_percent) VALUES (?, ?)')
      .run(id, updates.fill);
    const fill = updates.fill;
    if (fill >= 70) {
      const bin = getBin(id);
      if (bin && bin.collectionStatus === 'none') {
        setCollectionStatus(id, 'scheduled', false);
      }
    }
  }
  return getBin(id);
}

function ingestSensorReading(binId, data) {
  const bin = getBin(binId);
  if (!bin) return null;

  const fill = Math.max(0, Math.min(100, Math.round(data.fillPercent)));
  const battery =
    data.batteryPercent !== undefined
      ? Math.max(0, Math.min(100, Math.round(data.batteryPercent)))
      : bin.battery;
  const wifi = data.wifiOnline !== undefined ? Boolean(data.wifiOnline) : bin.wifi;
  const rssi = data.rssi !== undefined ? data.rssi : null;
  const recordedAt = data.timestamp || null;

  const database = getDb();
  const insertSensor = database.prepare(`
    INSERT INTO sensor_readings (bin_id, fill_percent, battery_percent, wifi_online, rssi, recorded_at)
    VALUES (?, ?, ?, ?, ?, COALESCE(?, datetime('now')))
  `);
  insertSensor.run(binId, fill, battery, wifi ? 1 : 0, rssi, recordedAt);

  database
    .prepare(
      `UPDATE bins SET fill_percent = ?, battery_percent = ?, wifi_online = ?, status = ?,
       sensor_last_seen = COALESCE(?, datetime('now')), updated_at = datetime('now') WHERE id = ?`
    )
    .run(fill, battery, wifi ? 1 : 0, computeStatus(fill), recordedAt, binId);

  database
    .prepare('INSERT INTO fill_readings (bin_id, fill_percent, recorded_at) VALUES (?, ?, COALESCE(?, datetime(\'now\')))')
    .run(binId, fill, recordedAt);

  const prevFill = bin.fill;
  if (fill >= 90 && prevFill < 90) {
    addAlert(binId, 'critical', `Bin ${binId} critical at ${fill}% — ${bin.location}`);
    addActivity('alert', `Sensor: ${binId} reached ${fill}% fill`, '#dc2626');
  } else if (fill >= 70 && prevFill < 70) {
    addAlert(binId, 'warning', `Bin ${binId} needs collection (${fill}%) — ${bin.location}`);
    setCollectionStatus(binId, 'scheduled', false);
  }

  if (battery <= 20 && bin.battery > 20) {
    addActivity('alert', `Sensor: ${binId} battery at ${battery}%`, '#d97706');
  }

  return getBin(binId);
}

function nextBinId() {
  const rows = getDb().prepare("SELECT id FROM bins WHERE id LIKE 'B-%'").all();
  let max = 0;
  for (const r of rows) {
    const n = parseInt(r.id.replace('B-', ''), 10);
    if (!isNaN(n) && n > max) max = n;
  }
  return `B-${String(max + 1).padStart(2, '0')}`;
}

function createBin({ id, location, lat, lng, wasteType }) {
  const database = getDb();
  const binId = (id || nextBinId()).trim().toUpperCase();
  if (database.prepare('SELECT id FROM bins WHERE id = ?').get(binId)) {
    throw new Error('Bin ID already exists');
  }
  const validTypes = ['general', 'recyclable', 'organic', 'hazardous'];
  const wt = validTypes.includes(wasteType) ? wasteType : 'general';
  database
    .prepare(
      `INSERT INTO bins (id, location, lat, lng, waste_type, fill_percent, battery_percent, wifi_online, status, collection_status)
       VALUES (?, ?, ?, ?, ?, 0, 100, 0, 'ok', 'none')`
    )
    .run(binId, location.trim(), lat, lng, wt);
  database.prepare('INSERT INTO fill_readings (bin_id, fill_percent) VALUES (?, 0)').run(binId);
  addActivity('onboard', `Bin ${binId} registered — ${location}`, '#2563eb');
  return getBin(binId);
}

function setCollectionStatus(binId, status, logActivity = true) {
  const valid = ['none', 'scheduled', 'in_progress', 'collected'];
  if (!valid.includes(status)) throw new Error('Invalid collection status');
  getDb()
    .prepare('UPDATE bins SET collection_status = ?, updated_at = datetime(\'now\') WHERE id = ?')
    .run(status, binId);
  if (logActivity) {
    const labels = {
      scheduled: 'scheduled for collection',
      in_progress: 'collection in progress',
      collected: 'marked collected',
      none: 'returned to monitoring',
    };
    addActivity('collection', `Bin ${binId} ${labels[status]}`, '#16a34a');
  }
  return getBin(binId);
}

function getCollectionOverview() {
  const bins = getBins();
  const today = new Date().toISOString().slice(0, 10);
  const groups = {
    needsPickup: bins.filter((b) => b.fill >= 70 && b.collectionStatus !== 'collected'),
    scheduled: bins.filter((b) => b.collectionStatus === 'scheduled'),
    inProgress: bins.filter((b) => b.collectionStatus === 'in_progress'),
    collectedToday: bins.filter(
      (b) => b.lastCollectedAt && b.lastCollectedAt.slice(0, 10) === today
    ),
    normal: bins.filter((b) => b.fill < 70 && b.collectionStatus === 'none'),
  };
  return {
    summary: {
      needsPickup: groups.needsPickup.length,
      scheduled: groups.scheduled.length,
      inProgress: groups.inProgress.length,
      collectedToday: groups.collectedToday.length,
      total: bins.length,
    },
    groups,
  };
}

function getCollectionsTodayCount() {
  const today = new Date().toISOString().slice(0, 10);
  return getDb()
    .prepare(`SELECT COUNT(*) AS c FROM collections WHERE date(collected_at) = ?`)
    .get(today).c;
}

function getFastestFillingBins(limit = 5) {
  const rows = getDb()
    .prepare(
      `
    SELECT bin_id,
           MIN(fill_percent) AS min_fill,
           MAX(fill_percent) AS max_fill
    FROM sensor_readings
    WHERE recorded_at >= datetime('now', '-1 day')
    GROUP BY bin_id
    HAVING (max_fill - min_fill) > 0
    ORDER BY (max_fill - min_fill) DESC
    LIMIT ?
  `
    )
    .all(limit);
  return rows.map((r) => {
    const bin = getBin(r.bin_id);
    return {
      id: r.bin_id,
      location: bin?.location || '',
      delta: r.max_fill - r.min_fill,
      fill: bin?.fill || r.max_fill,
    };
  });
}

function getHourlySensorActivity(hours = 24) {
  const rows = getDb()
    .prepare(
      `
    SELECT strftime('%H', recorded_at) AS hour, COUNT(*) AS count
    FROM sensor_readings
    WHERE recorded_at >= datetime('now', '-' || ? || ' hours')
    GROUP BY hour
    ORDER BY hour ASC
  `
    )
    .all(hours);
  const labels = [];
  const counts = [];
  for (let h = 0; h < 24; h++) {
    const label = String(h).padStart(2, '0') + ':00';
    labels.push(label);
    const row = rows.find((r) => r.hour === String(h).padStart(2, '0'));
    counts.push(row ? row.count : 0);
  }
  return { labels, counts };
}

function getSensorStats() {
  const database = getDb();
  const totalReadings = database.prepare('SELECT COUNT(*) AS c FROM sensor_readings').get().c;
  const readings24h = database
    .prepare(`SELECT COUNT(*) AS c FROM sensor_readings WHERE recorded_at >= datetime('now', '-1 day')`)
    .get().c;
  const bins = getBins();
  const online = bins.filter((b) => b.sensorOnline).length;
  const fleet = getSensorFleet();
  return {
    totalReadings,
    readings24h,
    onlineSensors: online,
    totalBins: bins.length,
    awaiting: fleet.filter((s) => s.connectionState === 'awaiting').length,
    stale: fleet.filter((s) => s.connectionState === 'stale').length,
  };
}

function getSensorConnectionState(sensorOnline, hasEverReported) {
  if (sensorOnline) return 'connected';
  if (!hasEverReported) return 'awaiting';
  return 'stale';
}

function getSensorFleet() {
  const database = getDb();
  const rows = database
    .prepare(
      `
    SELECT
      b.id,
      b.location,
      b.fill_percent,
      b.battery_percent,
      b.wifi_online,
      b.sensor_last_seen,
      b.status,
      (SELECT COUNT(*) FROM sensor_readings sr
       WHERE sr.bin_id = b.id AND sr.recorded_at >= datetime('now', '-1 day')) AS readings_24h,
      (SELECT recorded_at FROM sensor_readings sr
       WHERE sr.bin_id = b.id ORDER BY sr.recorded_at DESC LIMIT 1) AS last_reading_at,
      (SELECT rssi FROM sensor_readings sr
       WHERE sr.bin_id = b.id ORDER BY sr.recorded_at DESC LIMIT 1) AS last_rssi,
      (SELECT COUNT(*) FROM sensor_readings sr WHERE sr.bin_id = b.id) AS total_readings
    FROM bins b
    ORDER BY
      CASE WHEN b.sensor_last_seen IS NULL THEN 1 ELSE 0 END,
      b.sensor_last_seen DESC
  `
    )
    .all();

  return rows.map((r) => {
    const sensorOnline = isSensorOnline(r.sensor_last_seen, r.wifi_online);
    const hasEverReported = r.total_readings > 0;
    const connectionState = getSensorConnectionState(sensorOnline, hasEverReported);
    return {
      binId: r.id,
      location: r.location,
      fill: r.fill_percent,
      battery: r.battery_percent,
      wifi: Boolean(r.wifi_online),
      sensorOnline,
      connectionState,
      status: r.status,
      readings24h: r.readings_24h,
      totalReadings: r.total_readings,
      lastReadingAt: r.last_reading_at,
      lastRssi: r.last_rssi,
      sensorLastSeen: r.sensor_last_seen,
    };
  });
}

function getRecentSensorReadings(limit = 15) {
  return getDb()
    .prepare(
      `
    SELECT sr.id, sr.bin_id, sr.fill_percent, sr.battery_percent, sr.wifi_online, sr.rssi, sr.recorded_at,
           b.location
    FROM sensor_readings sr
    JOIN bins b ON b.id = sr.bin_id
    ORDER BY sr.recorded_at DESC
    LIMIT ?
  `
    )
    .all(limit)
    .map((r) => ({
      id: r.id,
      binId: r.bin_id,
      location: r.location,
      fill: r.fill_percent,
      battery: r.battery_percent,
      wifi: Boolean(r.wifi_online),
      rssi: r.rssi,
      recordedAt: r.recorded_at,
    }));
}

function getKpis() {
  const db = getDb();
  const total = db.prepare('SELECT COUNT(*) AS c FROM bins').get().c;
  const critical = db
    .prepare("SELECT COUNT(*) AS c FROM bins WHERE status = 'critical'")
    .get().c;
  const needsCollection = db
    .prepare('SELECT COUNT(*) AS c FROM bins WHERE fill_percent >= 70')
    .get().c;
  const bins = getBins();
  const online = bins.filter((b) => b.sensorOnline).length;
  const avgFill =
    db.prepare('SELECT ROUND(AVG(fill_percent), 1) AS avg FROM bins').get().avg || 0;
  const efficiency = Math.min(
    99.9,
    Math.max(75, 100 - avgFill * 0.35 - critical * 2.5)
  );

  return {
    activeBins: total,
    onlineBins: online,
    needsCollection,
    critical,
    efficiency: Number(efficiency.toFixed(1)),
    avgFill: Number(avgFill),
  };
}

function getAlerts(limit = 20, unresolvedOnly = false) {
  const sql = unresolvedOnly
    ? 'SELECT * FROM alerts WHERE resolved = 0 ORDER BY created_at DESC LIMIT ?'
    : 'SELECT * FROM alerts ORDER BY created_at DESC LIMIT ?';
  return getDb()
    .prepare(sql)
    .all(limit)
    .map((r) => ({
      id: r.id,
      binId: r.bin_id,
      severity: r.severity,
      message: r.message,
      createdAt: r.created_at,
      resolved: Boolean(r.resolved),
    }));
}

function getActivity(limit = 15) {
  return getDb()
    .prepare('SELECT * FROM activity ORDER BY created_at DESC LIMIT ?')
    .all(limit)
    .map((r) => ({
      id: r.id,
      type: r.type,
      message: r.message,
      color: r.color,
      createdAt: r.created_at,
    }));
}

function addActivity(type, message, color) {
  const r = getDb()
    .prepare('INSERT INTO activity (type, message, color) VALUES (?, ?, ?)')
    .run(type, message, color);
  return r.lastInsertRowid;
}

function addAlert(binId, severity, message) {
  const r = getDb()
    .prepare('INSERT INTO alerts (bin_id, severity, message) VALUES (?, ?, ?)')
    .run(binId, severity, message);
  return r.lastInsertRowid;
}

function resolveAlert(id) {
  getDb()
    .prepare('UPDATE alerts SET resolved = 1 WHERE id = ?')
    .run(id);
}

function getFillTrend(days = 7) {
  const rows = getDb()
    .prepare(
      `
    SELECT date(recorded_at) AS day,
           ROUND(AVG(fill_percent), 1) AS avg_fill,
           MAX(fill_percent) AS peak_fill
    FROM fill_readings
    WHERE recorded_at >= datetime('now', '-' || ? || ' days')
    GROUP BY date(recorded_at)
    ORDER BY day ASC
  `
    )
    .all(days);

  if (rows.length === 0) {
    const labels = [];
    const avg = [];
    const peak = [];
    for (let i = days - 1; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      labels.push(d.toLocaleDateString('en-US', { weekday: 'short' }));
      avg.push(0);
      peak.push(0);
    }
    return { labels, avg, peak, empty: true };
  }

  return {
    labels: rows.map((r) =>
      new Date(r.day + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'short' })
    ),
    avg: rows.map((r) => r.avg_fill),
    peak: rows.map((r) => r.peak_fill),
  };
}

function getWasteDistribution() {
  const rows = getDb()
    .prepare(
      `
    SELECT waste_type, COUNT(*) AS count FROM bins GROUP BY waste_type
  `
    )
    .all();
  const total = rows.reduce((s, r) => s + r.count, 0) || 1;
  const colors = {
    general: '#2563eb',
    recyclable: '#16a34a',
    organic: '#d97706',
    hazardous: '#dc2626',
  };
  const labels = {
    general: 'General',
    recyclable: 'Recyclable',
    organic: 'Organic',
    hazardous: 'Hazardous',
  };
  return rows.map((r) => ({
    label: labels[r.waste_type] || r.waste_type,
    val: Math.round((r.count / total) * 100),
    color: colors[r.waste_type] || '#64748b',
  }));
}

function getDailyCollections() {
  const rows = getDb()
    .prepare(
      `
    SELECT date(collected_at) AS day, COUNT(*) AS count
    FROM collections
    WHERE collected_at >= datetime('now', '-7 days')
    GROUP BY date(collected_at)
    ORDER BY day ASC
  `
    )
    .all();

  const labels = [];
  const counts = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const key = d.toISOString().slice(0, 10);
    labels.push(d.toLocaleDateString('en-US', { weekday: 'short' }));
    const found = rows.find((r) => r.day === key);
    counts.push(found ? found.count : 0);
  }
  return { labels, counts };
}

function recordCollection(binId) {
  const database = getDb();
  database.prepare('INSERT INTO collections (bin_id) VALUES (?)').run(binId);
  database
    .prepare(
      `UPDATE bins SET fill_percent = 8, status = 'ok', collection_status = 'collected',
       last_collected_at = datetime('now'), updated_at = datetime('now') WHERE id = ?`
    )
    .run(binId);
  database.prepare('INSERT INTO fill_readings (bin_id, fill_percent) VALUES (?, 8)').run(binId);
  addActivity('collection', `Bin ${binId} collected and reset (sensor baseline 8%)`, '#16a34a');
  return getBin(binId);
}

function getUserByEmail(email) {
  return getDb().prepare('SELECT * FROM users WHERE email = ?').get(email);
}

function getUserById(id) {
  return getDb().prepare('SELECT * FROM users WHERE id = ?').get(id);
}

/** Self-service sign-up — always viewer, never admin/operator */
function createRegisteredUser(email, passwordHash, name) {
  const r = getDb()
    .prepare(
      'INSERT INTO users (email, password_hash, name, role, invited_by) VALUES (?, ?, ?, ?, NULL)'
    )
    .run(email, passwordHash, name, 'viewer');
  const user = getUserById(r.lastInsertRowid);
  if (user.role !== 'viewer') {
    getDb().prepare("UPDATE users SET role = 'viewer' WHERE id = ?").run(user.id);
    return getUserById(user.id);
  }
  return user;
}

/** Admin-invited account — operator or viewer only */
function createInvitedUser(email, passwordHash, name, role, invitedByUserId) {
  const safeRole = role === 'operator' || role === 'viewer' ? role : 'viewer';
  const r = getDb()
    .prepare(
      'INSERT INTO users (email, password_hash, name, role, invited_by) VALUES (?, ?, ?, ?, ?)'
    )
    .run(email, passwordHash, name, safeRole, invitedByUserId);
  return getUserById(r.lastInsertRowid);
}

function createUser(email, passwordHash, name, role = 'viewer') {
  return createInvitedUser(email, passwordHash, name, role, null);
}

function listUsers() {
  return getDb()
    .prepare('SELECT id, email, name, role, created_at FROM users ORDER BY created_at DESC')
    .all();
}

function updateUserRole(userId, role) {
  if (!['viewer', 'operator', 'admin'].includes(role)) {
    throw new Error('Invalid role');
  }
  const adminCount = getDb()
    .prepare("SELECT COUNT(*) AS c FROM users WHERE role = 'admin'")
    .get().c;
  const target = getUserById(userId);
  if (!target) throw new Error('User not found');
  if (target.role === 'admin' && role !== 'admin' && adminCount <= 1) {
    throw new Error('Cannot remove the last administrator');
  }
  getDb().prepare('UPDATE users SET role = ? WHERE id = ?').run(role, userId);
  return getUserById(userId);
}

function deleteUser(userId) {
  const target = getUserById(userId);
  if (!target) throw new Error('User not found');
  if (target.role === 'admin') {
    const adminCount = getDb()
      .prepare("SELECT COUNT(*) AS c FROM users WHERE role = 'admin'")
      .get().c;
    if (adminCount <= 1) throw new Error('Cannot delete the last administrator');
  }
  getDb().prepare('DELETE FROM users WHERE id = ?').run(userId);
  return true;
}

module.exports = {
  getDb,
  getBins,
  getBin,
  updateBin,
  ingestSensorReading,
  createBin,
  setCollectionStatus,
  getCollectionOverview,
  getCollectionsTodayCount,
  getFastestFillingBins,
  getHourlySensorActivity,
  getSensorStats,
  getSensorFleet,
  getRecentSensorReadings,
  getKpis,
  getAlerts,
  getActivity,
  addActivity,
  addAlert,
  resolveAlert,
  getFillTrend,
  getWasteDistribution,
  getDailyCollections,
  recordCollection,
  getUserByEmail,
  getUserById,
  createUser,
  createRegisteredUser,
  createInvitedUser,
  listUsers,
  updateUserRole,
  deleteUser,
  computeStatus,
  nextBinId,
};
