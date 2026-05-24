function runMigrations(db) {
  db.exec(`UPDATE users SET email = 'admin@wastevision.city' WHERE email = 'admin@smartwaste.city'`);

  const userCols = db.prepare('PRAGMA table_info(users)').all().map((c) => c.name);
  if (!userCols.includes('invited_by')) {
    db.exec(`ALTER TABLE users ADD COLUMN invited_by INTEGER REFERENCES users(id)`);
    // Self-registered accounts were incorrectly defaulting to operator
    db.exec(`
      UPDATE users SET role = 'viewer'
      WHERE role = 'operator' AND invited_by IS NULL AND email != 'admin@wastevision.city'
    `);
  }

  const cols = db.prepare('PRAGMA table_info(bins)').all().map((c) => c.name);
  if (!cols.includes('collection_status')) {
    db.exec(`ALTER TABLE bins ADD COLUMN collection_status TEXT NOT NULL DEFAULT 'none'`);
  }
  if (!cols.includes('last_collected_at')) {
    db.exec(`ALTER TABLE bins ADD COLUMN last_collected_at TEXT`);
  }
  if (!cols.includes('sensor_last_seen')) {
    db.exec(`ALTER TABLE bins ADD COLUMN sensor_last_seen TEXT`);
  }

  db.exec(`
    CREATE TABLE IF NOT EXISTS sensor_readings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      bin_id TEXT NOT NULL,
      fill_percent INTEGER NOT NULL,
      battery_percent INTEGER,
      wifi_online INTEGER,
      rssi INTEGER,
      recorded_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (bin_id) REFERENCES bins(id)
    );
    CREATE INDEX IF NOT EXISTS idx_sensor_readings_bin_time ON sensor_readings(bin_id, recorded_at);
    CREATE INDEX IF NOT EXISTS idx_fill_readings_bin_time ON fill_readings(bin_id, recorded_at);
  `);

  const sensorCount = db.prepare('SELECT COUNT(*) AS c FROM sensor_readings').get().c;
  if (sensorCount === 0) {
    db.exec(`
      INSERT INTO sensor_readings (bin_id, fill_percent, battery_percent, wifi_online, recorded_at)
      SELECT b.id, fr.fill_percent, b.battery_percent, b.wifi_online, fr.recorded_at
      FROM fill_readings fr
      JOIN bins b ON b.id = fr.bin_id
    `);
    db.exec(`UPDATE bins SET sensor_last_seen = updated_at WHERE sensor_last_seen IS NULL`);
  }
}

module.exports = { runMigrations };
