const ROLES = ['admin', 'operator', 'viewer'];

const PERMISSIONS = {
  'bins.write': ['admin', 'operator'],
  'bins.collect': ['admin', 'operator'],
  'collections.manage': ['admin', 'operator'],
  'alerts.resolve': ['admin', 'operator'],
  'sensor.api': ['admin'],
  'users.manage': ['admin'],
  'analytics.full': ['admin', 'operator'],
};

function can(user, permission) {
  if (!user?.role) return false;
  const allowed = PERMISSIONS[permission];
  return allowed ? allowed.includes(user.role) : false;
}

function requireAuth(req, res, next) {
  if (!req.user?.role) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  next();
}

function requirePermission(permission) {
  return (req, res, next) => {
    if (!req.user?.role) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    if (!can(req.user, permission)) {
      return res.status(403).json({
        error: 'You do not have permission for this action',
        required: permission,
      });
    }
    next();
  };
}

function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user?.role) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Insufficient access level' });
    }
    next();
  };
}

function isValidAssignableRole(role) {
  return role === 'viewer' || role === 'operator';
}

function viewerDashboardPayload(data) {
  return {
    kpis: {
      activeBins: data.kpis.activeBins,
      onlineBins: data.kpis.onlineBins,
      needsCollection: data.kpis.needsCollection,
      critical: data.kpis.critical,
      avgFill: data.kpis.avgFill,
      efficiency: data.kpis.efficiency,
    },
    bins: data.bins.map((b) => ({
      id: b.id,
      location: b.location,
      fill: b.fill,
      status: b.status,
      wasteType: b.wasteType,
      sensorOnline: b.sensorOnline,
      updatedAt: b.updatedAt,
      lat: b.lat,
      lng: b.lng,
    })),
    alerts: data.alerts,
    activity: data.activity.slice(0, 5),
    fillTrend: data.fillTrend,
    wasteTypes: data.wasteTypes,
    dailyCollections: data.dailyCollections,
    sensorStats: {
      readings24h: data.sensorStats?.readings24h,
      onlineSensors: data.sensorStats?.onlineSensors,
      totalBins: data.sensorStats?.totalBins,
    },
    sensorFleet: [],
    recentReadings: (data.recentReadings || []).slice(0, 5),
    readOnly: true,
  };
}

function viewerAnalyticsPayload(data) {
  return {
    fillTrend: data.fillTrend,
    wasteTypes: data.wasteTypes,
    dailyCollections: data.dailyCollections,
    kpis: {
      activeBins: data.kpis.activeBins,
      onlineBins: data.kpis.onlineBins,
      needsCollection: data.kpis.needsCollection,
      critical: data.kpis.critical,
      avgFill: data.kpis.avgFill,
      efficiency: data.kpis.efficiency,
    },
    sensorStats: data.sensorStats,
    insights: (data.insights || []).slice(0, 4),
    fastFilling: [],
    hourlyActivity: data.hourlyActivity,
    sensorFleet: [],
    recentReadings: (data.recentReadings || []).slice(0, 8),
    readOnly: true,
  };
}

module.exports = {
  ROLES,
  PERMISSIONS,
  can,
  requireAuth,
  requirePermission,
  requireRole,
  isValidAssignableRole,
  viewerDashboardPayload,
  viewerAnalyticsPayload,
};
