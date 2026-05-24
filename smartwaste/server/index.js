const express = require('express');
const cors = require('cors');
const path = require('path');
const http = require('http');
const { WebSocketServer } = require('ws');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('./db');
const { getInsights } = require('./insights');
const { startSimulator } = require('./simulator');
const {
  requirePermission,
  requireRole,
  isValidAssignableRole,
  viewerDashboardPayload,
  viewerAnalyticsPayload,
} = require('./permissions');

const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'wastevision-dev-secret-change-in-production';
const SENSOR_API_KEY = process.env.SENSOR_API_KEY || 'wastevision-sensor-dev-key';
const ENABLE_SIMULATOR = process.env.ENABLE_SIMULATOR === 'true';
const ROOT = path.join(__dirname, '..');

const app = express();
app.use(cors({ origin: true, credentials: true }));
app.use(express.json());

function authMiddleware(req, res, next) {
  const header = req.headers.authorization;
  const token = header?.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ error: 'Authentication required' });
  try {
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ error: 'Invalid or expired session' });
  }
}

function publicUser(row) {
  return { id: row.id, email: row.email, name: row.name, role: row.role };
}

function sensorAuth(req, res, next) {
  const key = req.headers['x-sensor-key'] || req.query.key;
  if (key !== SENSOR_API_KEY) {
    return res.status(401).json({ error: 'Invalid sensor API key' });
  }
  next();
}

/* ── Auth ─────────────────────────────────────────────────── */
app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required' });
  }
  const user = db.getUserByEmail(email.trim().toLowerCase());
  if (!user || !bcrypt.compareSync(password, user.password_hash)) {
    return res.status(401).json({ error: 'Invalid email or password' });
  }
  const token = jwt.sign(
    { id: user.id, email: user.email, name: user.name, role: user.role },
    JWT_SECRET,
    { expiresIn: '7d' }
  );
  res.json({ token, user: publicUser(user) });
});

app.post('/api/auth/register', (req, res) => {
  const { email, password, name } = req.body || {};
  if (!email || !password || !name) {
    return res.status(400).json({ error: 'Name, email, and password are required' });
  }
  if (password.length < 6) {
    return res.status(400).json({ error: 'Password must be at least 6 characters' });
  }
  const normalized = email.trim().toLowerCase();
  if (db.getUserByEmail(normalized)) {
    return res.status(409).json({ error: 'An account with this email already exists' });
  }
  const hash = bcrypt.hashSync(password, 10);
  // Never trust role from client — self-registration is viewer only
  const user = db.createRegisteredUser(normalized, hash, name.trim());
  const token = jwt.sign(
    { id: user.id, email: user.email, name: user.name, role: user.role },
    JWT_SECRET,
    { expiresIn: '7d' }
  );
  res.status(201).json({
    token,
    user: publicUser(user),
    message: 'Account created with viewer access. Contact an administrator for elevated permissions.',
  });
});

app.get('/api/auth/me', authMiddleware, (req, res) => {
  const user = db.getUserById(req.user.id);
  if (!user) return res.status(404).json({ error: 'User not found' });
  res.json({ user: publicUser(user) });
});

/* ── User management (admin) ───────────────────────────────── */
app.get('/api/users', authMiddleware, requireRole('admin'), (req, res) => {
  res.json({
    users: db.listUsers().map((u) => ({
      id: u.id,
      email: u.email,
      name: u.name,
      role: u.role,
      createdAt: u.created_at,
    })),
  });
});

app.post('/api/users', authMiddleware, requireRole('admin'), (req, res) => {
  const { email, password, name, role } = req.body || {};
  if (!email || !password || !name) {
    return res.status(400).json({ error: 'Name, email, and password are required' });
  }
  if (password.length < 6) {
    return res.status(400).json({ error: 'Password must be at least 6 characters' });
  }
  if (!isValidAssignableRole(role)) {
    return res.status(400).json({ error: 'Role must be viewer or operator' });
  }
  const normalized = email.trim().toLowerCase();
  if (db.getUserByEmail(normalized)) {
    return res.status(409).json({ error: 'An account with this email already exists' });
  }
  const hash = bcrypt.hashSync(password, 10);
  const user = db.createInvitedUser(normalized, hash, name.trim(), role, req.user.id);
  res.status(201).json({ user: publicUser(user) });
});

app.patch('/api/users/:id', authMiddleware, requireRole('admin'), (req, res) => {
  const id = Number(req.params.id);
  const { role } = req.body || {};
  if (!role || !['viewer', 'operator', 'admin'].includes(role)) {
    return res.status(400).json({ error: 'Valid role required: viewer, operator, or admin' });
  }
  if (id === req.user.id && role !== 'admin') {
    return res.status(400).json({ error: 'You cannot downgrade your own admin account' });
  }
  try {
    const user = db.updateUserRole(id, role);
    res.json({ user: publicUser(user) });
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

app.delete('/api/users/:id', authMiddleware, requireRole('admin'), (req, res) => {
  const id = Number(req.params.id);
  if (id === req.user.id) {
    return res.status(400).json({ error: 'You cannot delete your own account' });
  }
  try {
    db.deleteUser(id);
    res.json({ ok: true });
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

/* ── Data ─────────────────────────────────────────────────── */
app.get('/api/dashboard', authMiddleware, (req, res) => {
  const payload = {
    kpis: db.getKpis(),
    bins: db.getBins().slice(0, 6),
    alerts: db.getAlerts(8, true),
    activity: db.getActivity(8),
    fillTrend: db.getFillTrend(7),
    wasteTypes: db.getWasteDistribution(),
    dailyCollections: db.getDailyCollections(),
    sensorStats: db.getSensorStats(),
    sensorFleet: db.getSensorFleet(),
    recentReadings: db.getRecentSensorReadings(8),
  };
  if (req.user.role === 'viewer') {
    return res.json(viewerDashboardPayload(payload));
  }
  res.json(payload);
});

/* ── Sensor ingress (IoT / ESP32) ───────────────────────────── */
app.post('/api/sensor/reading', sensorAuth, (req, res) => {
  const { binId, fillPercent, batteryPercent, wifiOnline, rssi, timestamp } = req.body || {};
  if (!binId || fillPercent === undefined) {
    return res.status(400).json({ error: 'binId and fillPercent are required' });
  }
  const bin = db.ingestSensorReading(String(binId).trim(), {
    fillPercent,
    batteryPercent,
    wifiOnline,
    rssi,
    timestamp,
  });
  if (!bin) return res.status(404).json({ error: 'Bin not found' });
  broadcast({ type: 'bin_update', bin, kpis: db.getKpis() });
  res.json({ ok: true, bin });
});

app.get('/api/bins', authMiddleware, (req, res) => {
  res.json({ bins: db.getBins(), nextId: db.nextBinId() });
});

app.post('/api/bins', authMiddleware, requirePermission('bins.write'), (req, res) => {
  const { id, location, lat, lng, wasteType } = req.body || {};
  if (!location || lat === undefined || lng === undefined) {
    return res.status(400).json({ error: 'location, lat, and lng are required' });
  }
  try {
    const bin = db.createBin({ id, location, lat: Number(lat), lng: Number(lng), wasteType });
    broadcast({ type: 'refresh', kpis: db.getKpis() });
    res.status(201).json({ bin });
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

app.get('/api/bins/:id', authMiddleware, (req, res) => {
  const bin = db.getBin(req.params.id);
  if (!bin) return res.status(404).json({ error: 'Bin not found' });
  res.json({ bin });
});

app.post('/api/bins/:id/collect', authMiddleware, requirePermission('bins.collect'), (req, res) => {
  const bin = db.getBin(req.params.id);
  if (!bin) return res.status(404).json({ error: 'Bin not found' });
  const updated = db.recordCollection(req.params.id);
  broadcast({ type: 'bin_update', bin: updated, kpis: db.getKpis() });
  res.json({ bin: updated });
});

app.patch('/api/bins/:id/collection-status', authMiddleware, requirePermission('collections.manage'), (req, res) => {
  const bin = db.getBin(req.params.id);
  if (!bin) return res.status(404).json({ error: 'Bin not found' });
  const { status } = req.body || {};
  if (!status) return res.status(400).json({ error: 'status is required' });
  let updated;
  if (status === 'collected') {
    updated = db.recordCollection(req.params.id);
  } else {
    updated = db.setCollectionStatus(req.params.id, status);
  }
  broadcast({ type: 'bin_update', bin: updated, kpis: db.getKpis() });
  res.json({ bin: updated });
});

app.get('/api/collections', authMiddleware, (req, res) => {
  res.json(db.getCollectionOverview());
});

app.get('/api/alerts', authMiddleware, (req, res) => {
  res.json({ alerts: db.getAlerts(50, req.query.unresolved === '1') });
});

app.patch('/api/alerts/:id/resolve', authMiddleware, requirePermission('alerts.resolve'), (req, res) => {
  db.resolveAlert(Number(req.params.id));
  broadcast({ type: 'refresh' });
  res.json({ ok: true });
});

app.get('/api/analytics', authMiddleware, (req, res) => {
  const payload = {
    fillTrend: db.getFillTrend(14),
    wasteTypes: db.getWasteDistribution(),
    dailyCollections: db.getDailyCollections(),
    hourlyActivity: db.getHourlySensorActivity(24),
    sensorStats: db.getSensorStats(),
    sensorFleet: db.getSensorFleet(),
    recentReadings: db.getRecentSensorReadings(20),
    insights: getInsights(),
    fastFilling: db.getFastestFillingBins(5),
    kpis: db.getKpis(),
  };
  if (req.user.role === 'viewer') {
    return res.json(viewerAnalyticsPayload(payload));
  }
  res.json(payload);
});

app.get('/api/sensors/insights', authMiddleware, (req, res) => {
  res.json({
    stats: db.getSensorStats(),
    fleet: db.getSensorFleet(),
    recentReadings: db.getRecentSensorReadings(25),
  });
});

app.get('/api/config/sensor', authMiddleware, requirePermission('sensor.api'), (req, res) => {
  res.json({
    endpoint: '/api/sensor/reading',
    header: 'X-Sensor-Key',
    sampleKey: SENSOR_API_KEY,
  });
});

app.get('/api/activity', authMiddleware, (req, res) => {
  res.json({ activity: db.getActivity(30) });
});

/* ── Static ───────────────────────────────────────────────── */
app.use(express.static(ROOT));

app.get('*', (req, res, next) => {
  if (req.path.startsWith('/api')) return next();
  if (req.path === '/' || req.path === '') {
    return res.sendFile(path.join(ROOT, 'index.html'));
  }
  const rel = req.path.startsWith('/') ? req.path.slice(1) : req.path;
  if (rel.includes('.')) {
    return res.sendFile(path.join(ROOT, rel), (err) => {
      if (err) res.status(404).send('Not found');
    });
  }
  return res.status(404).send('Not found');
});

const server = http.createServer(app);
const wss = new WebSocketServer({ server, path: '/ws' });

const clients = new Set();

function broadcast(payload) {
  const msg = JSON.stringify(payload);
  for (const ws of clients) {
    if (ws.readyState === 1) ws.send(msg);
  }
}

wss.on('connection', (ws, req) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  const token = url.searchParams.get('token');
  if (!token) {
    ws.close(4001, 'Unauthorized');
    return;
  }
  try {
    jwt.verify(token, JWT_SECRET);
  } catch {
    ws.close(4001, 'Unauthorized');
    return;
  }
  clients.add(ws);
  ws.on('close', () => clients.delete(ws));
  ws.send(JSON.stringify({ type: 'connected', kpis: db.getKpis() }));
});

db.getDb();
if (ENABLE_SIMULATOR) {
  startSimulator(broadcast);
  console.log('IoT simulator enabled (set ENABLE_SIMULATOR=false for production)');
} else {
  console.log('Sensor-only mode — POST readings to /api/sensor/reading');
}

server.listen(PORT, () => {
  console.log(`WasteVision running at http://localhost:${PORT}`);
  console.log('Default login: admin@wastevision.city / admin123');
  console.log(`Sensor API key: ${SENSOR_API_KEY}`);
});
