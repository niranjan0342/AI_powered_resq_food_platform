/**
 * Browser-persisted standalone runtime engine for ResQFood.
 * Automatically activates when the FastAPI backend is unreachable (e.g. on static
 * Netlify deployments without a configured cloud API URL), preserving full real-time
 * registration, credential matching, role routing, and 4-role rescue workflows.
 */

const STORAGE_KEY = 'resq_standalone_db_v1';

const CHENNAI_ANCHORS = [
  { name: 'T. Nagar', lat: 13.0418, lng: 80.2341 },
  { name: 'Anna Nagar', lat: 13.085, lng: 80.2101 },
  { name: 'Adyar', lat: 13.0012, lng: 80.2565 },
  { name: 'Velachery', lat: 12.9815, lng: 80.218 },
  { name: 'Mylapore', lat: 13.0368, lng: 80.2676 }
];

const DEFAULT_FOOD_IMG =
  'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&q=80&w=400&h=300';

const isoOffsetHours = (hours) => new Date(Date.now() + hours * 3600 * 1000).toISOString();

const haversineKm = (lat1, lng1, lat2, lng2) => {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const r = 6371.0;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return Number((r * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))).toFixed(2));
};

const createInitialDb = () => {
  const now = new Date().toISOString();
  return {
    nextIds: { user: 10, donation: 10, notification: 10, audit: 10 },
    users: [
      {
        id: 1,
        email: 'donor@resq.org',
        password: 'donor123',
        fullName: 'Green Harvest Bakery',
        role: 'DONOR',
        organizationName: 'Green Harvest Bakery',
        phone: '+91 98400 11223',
        address: 'T. Nagar, Chennai',
        lat: 13.0418,
        lng: 80.2341,
        isAvailable: true,
        vehicleInfo: null,
        capacityKg: null,
        isActive: true,
        lastLocationAt: now,
        createdAt: now
      },
      {
        id: 2,
        email: 'ngo@resq.org',
        password: 'ngo123',
        fullName: 'Hope Foundation Shelter',
        role: 'NGO',
        organizationName: 'Hope Foundation',
        phone: '+91 98401 44556',
        address: 'Adyar, Chennai',
        lat: 13.0012,
        lng: 80.2565,
        isAvailable: true,
        vehicleInfo: null,
        capacityKg: 450,
        isActive: true,
        lastLocationAt: now,
        createdAt: now
      },
      {
        id: 3,
        email: 'volunteer@resq.org',
        password: 'volunteer123',
        fullName: 'Arun Kumar',
        role: 'VOLUNTEER',
        organizationName: 'ResQ Rapid Fleet',
        phone: '+91 98402 77889',
        address: 'Anna Nagar, Chennai',
        lat: 13.085,
        lng: 80.2101,
        isAvailable: true,
        vehicleInfo: 'Two-Wheeler Rescue Unit',
        capacityKg: 40,
        isActive: true,
        lastLocationAt: now,
        createdAt: now
      },
      {
        id: 4,
        email: 'admin@resq.org',
        password: 'admin123',
        fullName: 'ResQ Command HQ',
        role: 'ADMIN',
        organizationName: 'ResQ Food Network',
        phone: '+91 98403 99000',
        address: 'Chennai Central HQ',
        lat: 13.06,
        lng: 80.24,
        isAvailable: true,
        vehicleInfo: null,
        capacityKg: null,
        isActive: true,
        lastLocationAt: now,
        createdAt: now
      }
    ],
    donations: [
      {
        id: 1,
        donorId: 1,
        ngoId: null,
        volunteerId: null,
        foodType: 'Assorted Wholegrain Bread & Pastries',
        quantity: 18,
        unit: 'kg',
        status: 'Posted',
        pickupLocation: 'T. Nagar Main Road, Chennai',
        pickupLat: 13.0418,
        pickupLng: 80.2341,
        expiryTime: isoOffsetHours(5),
        createdAt: now,
        updatedAt: now,
        notes: 'Packed fresh in sealed food-grade trays.',
        matchedNgo: null,
        assignedVolunteer: null,
        handoverOtp: null,
        podPhotoUrl: null,
        podVerifiedAt: null,
        searchRadiusKm: 5.0,
        rerouteCount: 0,
        declinedNgoIds: [],
        imageUrl: DEFAULT_FOOD_IMG,
        freshnessEstimate: 'High Freshness (92%)',
        predictedCategory: 'bakery_bread',
        urgencyScore: 76
      },
      {
        id: 2,
        donorId: 1,
        ngoId: 2,
        volunteerId: null,
        foodType: 'Cooked Veg Biryani & Raita',
        quantity: 45,
        unit: 'plates',
        status: 'Matched',
        pickupLocation: 'Anna Nagar 2nd Ave, Chennai',
        pickupLat: 13.085,
        pickupLng: 80.2101,
        expiryTime: isoOffsetHours(3.5),
        createdAt: now,
        updatedAt: now,
        notes: 'Hot insulated containers ready for dispatch.',
        matchedNgo: 'Hope Foundation',
        assignedVolunteer: null,
        handoverOtp: '4821',
        podPhotoUrl: null,
        podVerifiedAt: null,
        searchRadiusKm: 5.0,
        rerouteCount: 0,
        declinedNgoIds: [],
        imageUrl: 'https://images.unsplash.com/photo-1512152272829-e3139592d56f?auto=format&fit=crop&q=80&w=400&h=300',
        freshnessEstimate: 'Fresh (88%)',
        predictedCategory: 'cooked_rice',
        urgencyScore: 86
      }
    ],
    notifications: [
      {
        id: 1,
        recipientUserId: 2,
        recipientRole: 'NGO',
        donationId: 1,
        title: 'New Surplus Food Near You',
        message: 'Assorted Wholegrain Bread & Pastries (18 kg) is available in T. Nagar.',
        category: 'MATCH',
        isRead: false,
        createdAt: now
      }
    ],
    auditLogs: [
      {
        id: 1,
        userId: 1,
        userEmail: 'donor@resq.org',
        userRole: 'DONOR',
        donationId: 1,
        action: 'DONATION_CREATED',
        details: 'Posted Assorted Wholegrain Bread & Pastries (18 kg).',
        createdAt: now
      }
    ]
  };
};

const loadDb = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.users) && Array.isArray(parsed.donations)) {
        return parsed;
      }
    }
  } catch {
    // Fallback to initial seed
  }
  const initial = createInitialDb();
  localStorage.setItem(STORAGE_KEY, JSON.stringify(initial));
  return initial;
};

const saveDb = (db) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
  } catch {
    // Ignore quota errors in restricted privacy modes
  }
};

const toPublicUser = (u) => ({
  id: u.id,
  email: u.email,
  fullName: u.fullName,
  role: u.role,
  organizationName: u.organizationName || null,
  phone: u.phone || null,
  address: u.address || 'Chennai Metropolitan Area',
  lat: u.lat ?? 13.0418,
  lng: u.lng ?? 80.2341,
  isAvailable: u.isAvailable ?? true,
  vehicleInfo: u.vehicleInfo || null,
  capacityKg: u.capacityKg || null,
  isActive: u.isActive ?? true,
  createdAt: u.createdAt
});

const serializeDonation = (d, includeOtp = true) => ({
  id: d.id,
  donorId: d.donorId,
  ngoId: d.ngoId,
  volunteerId: d.volunteerId,
  foodType: d.foodType,
  quantity: d.quantity,
  unit: d.unit,
  status: d.status,
  pickupLocation: d.pickupLocation,
  pickupLat: d.pickupLat,
  pickupLng: d.pickupLng,
  expiryTime: d.expiryTime,
  createdAt: d.createdAt,
  notes: d.notes || '',
  matchedNgo: d.matchedNgo || null,
  assignedVolunteer: d.assignedVolunteer || null,
  handoverOtp: includeOtp ? d.handoverOtp : null,
  podPhotoUrl: d.podPhotoUrl || null,
  podVerifiedAt: d.podVerifiedAt || null,
  searchRadiusKm: d.searchRadiusKm ?? 5.0,
  rerouteCount: d.rerouteCount ?? 0,
  imageUrl: d.imageUrl || DEFAULT_FOOD_IMG,
  freshnessEstimate: d.freshnessEstimate || 'Fresh (88%)',
  predictedCategory: d.predictedCategory || null,
  urgencyScore: d.urgencyScore ?? 78
});

const serializePickup = (db, d, volunteerUser) => {
  const donor = db.users.find((u) => u.id === d.donorId);
  const ngo = db.users.find((u) => u.id === d.ngoId) || db.users.find((u) => u.role === 'NGO');
  const volLat = volunteerUser?.lat ?? 13.085;
  const volLng = volunteerUser?.lng ?? 80.2101;
  const donorLat = d.pickupLat ?? donor?.lat ?? 13.0418;
  const donorLng = d.pickupLng ?? donor?.lng ?? 80.2341;
  const ngoLat = ngo?.lat ?? 13.0012;
  const ngoLng = ngo?.lng ?? 80.2565;

  const vToD = haversineKm(volLat, volLng, donorLat, donorLng);
  const dToN = haversineKm(donorLat, donorLng, ngoLat, ngoLng);
  const totalDist = Number((vToD + dToN).toFixed(2));
  const etaMins = Math.max(8, Math.round((totalDist / 22) * 60));
  const stage =
    d.status === 'Delivered'
      ? 'DELIVERED'
      : d.status === 'Picked Up'
      ? 'PICKED_UP'
      : 'ASSIGNED';

  return {
    id: `p_${d.id}`,
    donationId: d.id,
    donorName: donor?.organizationName || donor?.fullName || 'Food Donor',
    donorAddress: d.pickupLocation || donor?.address || 'Chennai Metropolitan Area',
    donorPhone: donor?.phone || '+91 98400 11223',
    donorContactPerson: donor?.fullName || 'Donor Coordinator',
    ngoName: ngo?.organizationName || ngo?.fullName || d.matchedNgo || 'Hope Foundation',
    ngoAddress: ngo?.address || 'Adyar, Chennai',
    ngoPhone: ngo?.phone || '+91 98401 44556',
    ngoContactPerson: ngo?.fullName || 'NGO Coordinator',
    foodType: d.foodType,
    quantity: d.quantity,
    unit: d.unit,
    urgency: (d.urgencyScore || 80) >= 80 ? 'High' : 'Medium',
    urgencyScore: d.urgencyScore || 82,
    stage,
    podPhotoUrl: d.podPhotoUrl || null,
    podVerifiedAt: d.podVerifiedAt || null,
    volunteerLocation: {
      lat: volLat,
      lng: volLng,
      label: `${volunteerUser?.fullName || 'Volunteer'} (Courier)`,
      isLive: Boolean(volunteerUser?.lastLocationAt),
      updatedAt: volunteerUser?.lastLocationAt || null
    },
    donorLocation: { lat: donorLat, lng: donorLng, label: `Pickup: ${d.foodType}` },
    ngoLocation: { lat: ngoLat, lng: ngoLng, label: `Dropoff: ${ngo?.organizationName || 'NGO'}` },
    volunteerDistanceToDonor: `${vToD} km`,
    donorToNgoDistance: `${dToN} km`,
    totalDistance: `${totalDist} km`,
    estimatedTime: `${etaMins} mins`,
    routeSteps: [
      {
        step: 1,
        title: 'Head to Donor Pickup',
        location: donor?.organizationName || donor?.fullName || 'Food Donor',
        address: d.pickupLocation || 'Chennai',
        distance: `${vToD} km`,
        eta: `${Math.max(3, Math.round((vToD / 22) * 60))} mins`,
        instruction: `Collect ${d.quantity} ${d.unit} of ${d.foodType}.`
      },
      {
        step: 2,
        title: 'Deliver to NGO (Handover PoD)',
        location: ngo?.organizationName || d.matchedNgo || 'NGO Shelter',
        address: ngo?.address || 'Adyar, Chennai',
        distance: `${dToN} km`,
        eta: `${Math.max(3, Math.round((dToN / 22) * 60))} mins`,
        instruction: `Deliver and verify OTP (${d.handoverOtp || 'generated at NGO accept'}) with PoD photo.`
      }
    ],
    notes: d.notes || 'Keep containers upright during transit.',
    assignedAt: d.updatedAt || d.createdAt
  };
};

const addAudit = (db, { user = null, donationId = null, action, details }) => {
  const id = db.nextIds.audit++;
  db.auditLogs.unshift({
    id,
    userId: user?.id || null,
    userEmail: user?.email || 'system@resq.org',
    userRole: user?.role || 'SYSTEM',
    donationId,
    action,
    details,
    createdAt: new Date().toISOString()
  });
};

const addNotification = (db, { recipientUserId, recipientRole, donationId = null, title, message, category = 'INFO' }) => {
  const id = db.nextIds.notification++;
  db.notifications.unshift({
    id,
    recipientUserId,
    recipientRole,
    donationId,
    title,
    message,
    category,
    isRead: false,
    createdAt: new Date().toISOString()
  });
};

const computeFreshness = (payload = {}) => {
  const hours = Math.max(0.2, Number(payload.hoursSinceCooked ?? payload.hours_since_cooked ?? 1.0));
  const storage = String(payload.storageCondition ?? payload.storage_condition ?? 'ambient').toLowerCase();
  const divisor = storage.includes('refrig') ? 0.35 : storage.includes('hot') ? 0.5 : 1.0;
  const effHours = hours * divisor;
  const score = Math.max(10, Math.min(99, Math.round(100 * (1 - (effHours / 12) ** 1.15))));
  const label = score >= 80 ? `High Freshness (${score}%)` : score >= 55 ? `Moderate Freshness (${score}%)` : `Urgent Dispatch (${score}%)`;
  const urgencyScore = Math.max(45, Math.min(98, 120 - score));
  const urgencyTier = urgencyScore >= 80 ? 'HIGH' : urgencyScore >= 60 ? 'MEDIUM' : 'LOW';
  const safeWindowHours = Number(Math.max(1.0, (12 - effHours) / divisor).toFixed(1));
  return {
    freshnessScore: score,
    freshnessLabel: label,
    urgencyTier,
    urgencyScore,
    safeWindowHours,
    factors: [
      { factor: 'Storage Environment', value: storage, impact: `Decay factor x${divisor}` },
      { factor: 'Elapsed Prep Time', value: `${hours} hrs`, impact: `${safeWindowHours} hrs remaining` }
    ]
  };
};

const parseBody = (data) => {
  if (!data) return {};
  if (typeof data === 'string') {
    try {
      return JSON.parse(data);
    } catch {
      return {};
    }
  }
  return data;
};

const normalizePath = (url = '') => {
  const noQuery = String(url).split('?')[0];
  return noQuery.replace(/^https?:\/\/[^/]+/, '').replace(/^\/api/, '') || '/';
};

const extractTokenUser = (db, config) => {
  const headers = config?.headers || {};
  const auth = headers.Authorization || headers.authorization || '';
  if (!String(auth).startsWith('Bearer ')) return null;
  const token = String(auth).slice(7).trim();
  const parts = token.split(':');
  if (parts[0] === 'resq-local-token' && parts[1]) {
    const id = Number(parts[1]);
    return db.users.find((u) => u.id === id) || null;
  }
  // If browser still holds an old backend JWT user in localStorage, match by stored user email
  try {
    const saved = JSON.parse(localStorage.getItem('resq_user') || 'null');
    if (saved?.email) {
      return db.users.find((u) => u.email.toLowerCase() === saved.email.toLowerCase()) || null;
    }
  } catch {
    return null;
  }
  return null;
};

const fileToDataUrl = (file) =>
  new Promise((resolve) => {
    if (typeof FileReader === 'undefined' || !(file instanceof Blob)) {
      resolve(DEFAULT_FOOD_IMG);
      return;
    }
    const reader = new FileReader();
    reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : DEFAULT_FOOD_IMG);
    reader.onerror = () => resolve(DEFAULT_FOOD_IMG);
    reader.readAsDataURL(file);
  });

const httpResult = (config, status, data) => ({
  data,
  status,
  statusText: status >= 200 && status < 300 ? 'OK' : 'Error',
  headers: {},
  config
});

const makeHttpError = (config, status, detail) => {
  const err = new Error(detail);
  err.config = config;
  err.response = { status, data: { detail }, headers: {}, config };
  return err;
};

/**
 * Executes a frontend Axios request against the browser-persisted standalone store.
 * Throws an Axios-compatible error with `.response` for validation/auth failures (4xx).
 */
export const handleStandaloneRequest = async (config) => {
  const method = (config.method || 'get').toUpperCase();
  const path = normalizePath(config.url);
  const body = parseBody(config.data);
  const params = config.params || {};
  const db = loadDb();
  const currentUser = extractTokenUser(db, config);

  // --- Auth Endpoints ---
  if (method === 'POST' && path === '/auth/register') {
    const email = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '');
    const fullName = String(body.fullName || body.full_name || '').trim();
    const role = String(body.role || 'DONOR').trim().toUpperCase();

    if (!fullName || fullName.length < 2) {
      throw makeHttpError(config, 400, 'Full name must be at least 2 characters.');
    }
    if (!/^\S+@\S+\.\S+$/.test(email)) {
      throw makeHttpError(config, 400, 'Please enter a valid email address.');
    }
    if (password.length < 6) {
      throw makeHttpError(config, 400, 'Password must be at least 6 characters long.');
    }
    if (!['DONOR', 'NGO', 'VOLUNTEER'].includes(role)) {
      throw makeHttpError(config, 400, `Invalid role '${role}'.`);
    }
    if (db.users.some((u) => u.email.toLowerCase() === email)) {
      throw makeHttpError(config, 409, `An account with email '${email}' already exists`);
    }

    const now = new Date().toISOString();
    const newUser = {
      id: db.nextIds.user++,
      email,
      password,
      fullName,
      role,
      organizationName: (body.organizationName || body.organization_name || '').trim() || null,
      phone: (body.phone || '').trim() || null,
      address: (body.address || '').trim() || 'Chennai Metropolitan Area',
      lat: body.lat ?? 13.0418,
      lng: body.lng ?? 80.2341,
      isAvailable: true,
      vehicleInfo: role === 'VOLUNTEER' ? 'Two-Wheeler Rescue Unit' : null,
      capacityKg: role === 'NGO' ? 400.0 : null,
      isActive: true,
      lastLocationAt: now,
      createdAt: now
    };

    db.users.push(newUser);
    addAudit(db, {
      user: newUser,
      action: 'USER_REGISTERED',
      details: `Registered ${role} account '${email}' (${newUser.organizationName || fullName}).`
    });
    addNotification(db, {
      recipientUserId: newUser.id,
      recipientRole: role,
      title: 'Welcome to ResQFood!',
      message: `Your ${role} account (${fullName}) is active and ready.`,
      category: 'INFO'
    });
    saveDb(db);

    return httpResult(config, 200, {
      accessToken: `resq-local-token:${newUser.id}:${newUser.role}`,
      tokenType: 'bearer',
      user: toPublicUser(newUser)
    });
  }

  if (method === 'POST' && path === '/auth/login') {
    const email = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '');
    const user = db.users.find((u) => u.email.toLowerCase() === email);

    if (!user || user.password !== password) {
      throw makeHttpError(config, 401, 'Invalid email or password');
    }
    if (!user.isActive) {
      throw makeHttpError(config, 403, 'Your account has been deactivated. Please contact administrator.');
    }

    return httpResult(config, 200, {
      accessToken: `resq-local-token:${user.id}:${user.role}`,
      tokenType: 'bearer',
      user: toPublicUser(user)
    });
  }

  if (method === 'GET' && path === '/auth/me') {
    if (!currentUser) throw makeHttpError(config, 401, 'Not authenticated');
    return httpResult(config, 200, toPublicUser(currentUser));
  }

  if (method === 'PUT' && path === '/auth/location') {
    if (!currentUser) throw makeHttpError(config, 401, 'Not authenticated');
    currentUser.lat = Number(body.lat);
    currentUser.lng = Number(body.lng);
    if (body.address) currentUser.address = String(body.address).trim();
    currentUser.lastLocationAt = new Date().toISOString();
    saveDb(db);
    return httpResult(config, 200, toPublicUser(currentUser));
  }

  // --- Public AI / Geocoding / Upload Endpoints ---
  if (method === 'POST' && path === '/ai/classify-food') {
    return httpResult(config, 200, {
      suggested_class: 'cooked_meals',
      confidence: 0.91,
      alternatives: [
        { class_name: 'bakery_bread', confidence: 0.05 },
        { class_name: 'fresh_produce', confidence: 0.03 }
      ],
      requires_confirmation: true
    });
  }

  if (method === 'POST' && path === '/ai/estimate-freshness') {
    return httpResult(config, 200, computeFreshness(body));
  }

  if (method === 'GET' && path === '/geocoding/search') {
    const q = String(params.q || 'Chennai').trim();
    const match = CHENNAI_ANCHORS.find((a) => a.name.toLowerCase().includes(q.toLowerCase())) || CHENNAI_ANCHORS[0];
    return httpResult(config, 200, [
      { display_name: `${q}, Chennai, Tamil Nadu, India`, lat: match.lat, lon: match.lng, source: 'standalone' }
    ]);
  }

  if (method === 'GET' && path === '/geocoding/reverse') {
    const lat = Number(params.lat || 13.0418);
    const lon = Number(params.lon || 80.2341);
    return httpResult(config, 200, {
      display_name: `Chennai (${lat.toFixed(4)}, ${lon.toFixed(4)})`,
      lat,
      lon
    });
  }

  if (method === 'POST' && path === '/uploads/image') {
    if (!currentUser) throw makeHttpError(config, 401, 'Not authenticated');
    const file = config.data instanceof FormData ? config.data.get('file') : null;
    const dataUrl = await fileToDataUrl(file);
    return httpResult(config, 200, { url: dataUrl, fullUrl: dataUrl });
  }

  // --- Donations ---
  if (method === 'GET' && path === '/donations') {
    if (!currentUser) throw makeHttpError(config, 401, 'Not authenticated');
    const list =
      currentUser.role === 'DONOR'
        ? db.donations.filter((d) => d.donorId === currentUser.id)
        : db.donations;
    return httpResult(
      config,
      200,
      list.map((d) => serializeDonation(d, currentUser.role !== 'DONOR' || d.status === 'Delivered'))
    );
  }

  if (method === 'POST' && path === '/donations') {
    if (!currentUser) throw makeHttpError(config, 401, 'Not authenticated');
    const now = new Date().toISOString();
    const freshness = computeFreshness(body);
    const created = {
      id: db.nextIds.donation++,
      donorId: currentUser.id,
      ngoId: null,
      volunteerId: null,
      foodType: body.foodType || 'Surplus Food',
      quantity: Number(body.quantity) || 1,
      unit: body.unit || 'kg',
      status: 'Posted',
      pickupLocation: body.pickupLocation || currentUser.address || 'Chennai',
      pickupLat: body.pickupLat ?? currentUser.lat ?? 13.0418,
      pickupLng: body.pickupLng ?? currentUser.lng ?? 80.2341,
      expiryTime: body.expiryTime || isoOffsetHours(5),
      createdAt: now,
      updatedAt: now,
      notes: body.notes || '',
      matchedNgo: null,
      assignedVolunteer: null,
      handoverOtp: null,
      podPhotoUrl: null,
      podVerifiedAt: null,
      searchRadiusKm: 5.0,
      rerouteCount: 0,
      declinedNgoIds: [],
      imageUrl: body.imageUrl || DEFAULT_FOOD_IMG,
      freshnessEstimate: freshness.freshnessLabel,
      predictedCategory: body.predictedCategory || null,
      urgencyScore: freshness.urgencyScore
    };
    db.donations.unshift(created);
    addAudit(db, {
      user: currentUser,
      donationId: created.id,
      action: 'DONATION_CREATED',
      details: `Posted ${created.foodType} (${created.quantity} ${created.unit}).`
    });
    saveDb(db);
    return httpResult(config, 201, serializeDonation(created, false));
  }

  const donationDetailMatch = path.match(/^\/donations\/(\d+)$/);
  if (method === 'GET' && donationDetailMatch) {
    if (!currentUser) throw makeHttpError(config, 401, 'Not authenticated');
    const id = Number(donationDetailMatch[1]);
    const item = db.donations.find((d) => d.id === id);
    if (!item) throw makeHttpError(config, 404, 'Donation not found');
    return httpResult(config, 200, serializeDonation(item, currentUser.role !== 'DONOR' || item.status === 'Delivered'));
  }

  const donationCancelMatch = path.match(/^\/donations\/(\d+)\/cancel$/);
  if (method === 'POST' && donationCancelMatch) {
    if (!currentUser) throw makeHttpError(config, 401, 'Not authenticated');
    const id = Number(donationCancelMatch[1]);
    const item = db.donations.find((d) => d.id === id);
    if (!item) throw makeHttpError(config, 404, 'Donation not found');
    if (item.status === 'Delivered') throw makeHttpError(config, 400, 'Delivered donations cannot be cancelled');
    if (item.status === 'Picked Up') throw makeHttpError(config, 409, 'Cannot cancel after volunteer pickup');
    item.status = 'Cancelled';
    item.updatedAt = new Date().toISOString();
    saveDb(db);
    return httpResult(config, 200, serializeDonation(item, false));
  }

  // --- NGO Routes ---
  if (method === 'GET' && path === '/ngo/profile') {
    if (!currentUser) throw makeHttpError(config, 401, 'Not authenticated');
    return httpResult(config, 200, {
      id: currentUser.id,
      name: currentUser.organizationName || currentUser.fullName,
      organizationName: currentUser.organizationName || currentUser.fullName,
      email: currentUser.email,
      address: currentUser.address,
      lat: currentUser.lat,
      lng: currentUser.lng,
      capacityKg: currentUser.capacityKg || 400
    });
  }

  if (method === 'GET' && path === '/ngo/matches') {
    if (!currentUser) throw makeHttpError(config, 401, 'Not authenticated');
    const matches = db.donations
      .filter((d) => d.status === 'Posted' || (d.status === 'Matched' && d.ngoId === currentUser.id))
      .map((d) => {
        const donor = db.users.find((u) => u.id === d.donorId);
        const dist = haversineKm(currentUser.lat ?? 13.0012, currentUser.lng ?? 80.2565, d.pickupLat ?? 13.0418, d.pickupLng ?? 80.2341);
        return {
          id: `m_${d.id}`,
          donationId: d.id,
          foodType: d.foodType,
          quantity: d.quantity,
          unit: d.unit,
          donorName: donor?.organizationName || donor?.fullName || 'Food Donor',
          pickupLocation: d.pickupLocation,
          pickupLat: d.pickupLat,
          pickupLng: d.pickupLng,
          distance: `${dist} km`,
          distanceKm: dist,
          expiryTime: d.expiryTime,
          urgency: (d.urgencyScore || 80) >= 80 ? 'High' : 'Medium',
          urgencyScore: d.urgencyScore || 80,
          freshnessEstimate: d.freshnessEstimate,
          status: d.status,
          handoverOtp: d.ngoId === currentUser.id ? d.handoverOtp : null,
          imageUrl: d.imageUrl,
          notes: d.notes
        };
      });
    return httpResult(config, 200, matches);
  }

  if (method === 'GET' && path === '/ngo/history') {
    if (!currentUser) throw makeHttpError(config, 401, 'Not authenticated');
    return httpResult(
      config,
      200,
      db.donations.filter((d) => d.ngoId === currentUser.id).map((d) => serializeDonation(d, true))
    );
  }

  const ngoAcceptMatch = path.match(/^\/ngo\/matches\/(\d+)\/accept$/);
  if (method === 'POST' && ngoAcceptMatch) {
    if (!currentUser) throw makeHttpError(config, 401, 'Not authenticated');
    const id = Number(ngoAcceptMatch[1]);
    const item = db.donations.find((d) => d.id === id);
    if (!item) throw makeHttpError(config, 404, 'Donation not found');
    item.status = 'Matched';
    item.ngoId = currentUser.id;
    item.matchedNgo = currentUser.organizationName || currentUser.fullName;
    item.handoverOtp = item.handoverOtp || String(Math.floor(1000 + Math.random() * 9000));
    item.updatedAt = new Date().toISOString();
    saveDb(db);
    return httpResult(config, 200, serializeDonation(item, true));
  }

  const ngoRejectMatch = path.match(/^\/ngo\/matches\/(\d+)\/reject$/);
  if (method === 'POST' && ngoRejectMatch) {
    if (!currentUser) throw makeHttpError(config, 401, 'Not authenticated');
    const id = Number(ngoRejectMatch[1]);
    const item = db.donations.find((d) => d.id === id);
    if (!item) throw makeHttpError(config, 404, 'Donation not found');
    item.status = 'Posted';
    item.ngoId = null;
    item.matchedNgo = null;
    item.handoverOtp = null;
    item.rerouteCount = (item.rerouteCount || 0) + 1;
    item.updatedAt = new Date().toISOString();
    saveDb(db);
    return httpResult(config, 200, { message: 'Donation returned to matching pool' });
  }

  // --- Volunteer Routes ---
  if (method === 'GET' && path === '/volunteer/profile') {
    if (!currentUser) throw makeHttpError(config, 401, 'Not authenticated');
    return httpResult(config, 200, {
      id: currentUser.id,
      name: currentUser.fullName,
      email: currentUser.email,
      vehicle: currentUser.vehicleInfo || 'Two-Wheeler Rescue Unit',
      isAvailable: currentUser.isAvailable ?? true,
      lat: currentUser.lat ?? 13.085,
      lng: currentUser.lng ?? 80.2101,
      rating: 4.92
    });
  }

  if (method === 'POST' && path === '/volunteer/availability') {
    if (!currentUser) throw makeHttpError(config, 401, 'Not authenticated');
    currentUser.isAvailable = Boolean(body.isAvailable ?? body.is_available);
    saveDb(db);
    return httpResult(config, 200, { isAvailable: currentUser.isAvailable });
  }

  if (method === 'POST' && path === '/volunteer/location-permission') {
    if (!currentUser) throw makeHttpError(config, 401, 'Not authenticated');
    addAudit(db, {
      user: currentUser,
      action: `GPS_PERMISSION_${String(body.status || 'UPDATED').toUpperCase()}`,
      details: body.reason || 'Location permission status updated.'
    });
    saveDb(db);
    return httpResult(config, 200, { ok: true });
  }

  if (method === 'POST' && path === '/volunteer/location') {
    if (!currentUser) throw makeHttpError(config, 401, 'Not authenticated');
    currentUser.lat = Number(body.lat);
    currentUser.lng = Number(body.lng);
    currentUser.lastLocationAt = new Date().toISOString();
    saveDb(db);
    return httpResult(config, 200, { ok: true, lat: currentUser.lat, lng: currentUser.lng });
  }

  if (method === 'GET' && path === '/volunteer/location') {
    if (!currentUser) throw makeHttpError(config, 401, 'Not authenticated');
    return httpResult(config, 200, {
      lat: currentUser.lat ?? 13.085,
      lng: currentUser.lng ?? 80.2101,
      updatedAt: currentUser.lastLocationAt
    });
  }

  if (method === 'GET' && path === '/volunteer/stats') {
    if (!currentUser) throw makeHttpError(config, 401, 'Not authenticated');
    const mine = db.donations.filter((d) => d.volunteerId === currentUser.id);
    const delivered = mine.filter((d) => d.status === 'Delivered');
    const active = mine.filter((d) => d.status === 'Matched' || d.status === 'Picked Up');
    return httpResult(config, 200, {
      deliveriesCompleted: delivered.length,
      distanceCoveredKm: Number((delivered.length * 4.8).toFixed(1)),
      activePickups: active.length,
      mealsRescued: Math.round(delivered.reduce((sum, d) => sum + (Number(d.quantity) || 0) * 2.5, 0))
    });
  }

  if (method === 'GET' && path === '/volunteer/available') {
    if (!currentUser) throw makeHttpError(config, 401, 'Not authenticated');
    const available = db.donations
      .filter((d) => d.status === 'Matched' && !d.volunteerId)
      .map((d) => serializePickup(db, d, currentUser));
    return httpResult(config, 200, available);
  }

  if (method === 'GET' && path === '/volunteer/active') {
    if (!currentUser) throw makeHttpError(config, 401, 'Not authenticated');
    const active = db.donations.find(
      (d) => d.volunteerId === currentUser.id && (d.status === 'Matched' || d.status === 'Picked Up')
    );
    return httpResult(config, 200, active ? serializePickup(db, active, currentUser) : null);
  }

  if (method === 'GET' && path === '/volunteer/history') {
    if (!currentUser) throw makeHttpError(config, 401, 'Not authenticated');
    return httpResult(
      config,
      200,
      db.donations
        .filter((d) => d.volunteerId === currentUser.id && d.status === 'Delivered')
        .map((d) => serializePickup(db, d, currentUser))
    );
  }

  if (method === 'POST' && path === '/volunteer/accept') {
    if (!currentUser) throw makeHttpError(config, 401, 'Not authenticated');
    const donationId = Number(body.donationId || String(body.id || '').replace(/^p_/, ''));
    const item = db.donations.find((d) => d.id === donationId);
    if (!item) throw makeHttpError(config, 404, 'Pickup assignment not found');
    item.volunteerId = currentUser.id;
    item.assignedVolunteer = currentUser.fullName;
    item.updatedAt = new Date().toISOString();
    saveDb(db);
    return httpResult(config, 200, { pickup: serializePickup(db, item, currentUser) });
  }

  if (method === 'POST' && path === '/volunteer/update-stage') {
    if (!currentUser) throw makeHttpError(config, 401, 'Not authenticated');
    const donationId = Number(body.donationId || String(body.pickupId || '').replace(/^p_/, ''));
    const item = db.donations.find((d) => d.id === donationId);
    if (!item) throw makeHttpError(config, 404, 'Active pickup not found');
    const stage = String(body.stage || '').toUpperCase();
    if (stage === 'PICKED_UP') {
      item.status = 'Picked Up';
    } else if (stage === 'DELIVERED') {
      if (item.handoverOtp && String(body.otp || '').trim() !== String(item.handoverOtp)) {
        throw makeHttpError(config, 400, `Invalid Handover OTP. Expected ${item.handoverOtp}.`);
      }
      item.status = 'Delivered';
      item.podPhotoUrl = body.podPhotoUrl || DEFAULT_FOOD_IMG;
      item.podVerifiedAt = new Date().toISOString();
    }
    item.updatedAt = new Date().toISOString();
    saveDb(db);
    return httpResult(config, 200, { pickup: serializePickup(db, item, currentUser) });
  }

  if (method === 'POST' && path === '/volunteer/clear-active') {
    return httpResult(config, 200, { cleared: true });
  }

  // --- Notifications ---
  if (method === 'GET' && path === '/notifications') {
    if (!currentUser) throw makeHttpError(config, 401, 'Not authenticated');
    const mine = db.notifications.filter(
      (n) => n.recipientUserId === currentUser.id || n.recipientRole === currentUser.role
    );
    return httpResult(config, 200, {
      items: mine.slice(0, 30),
      unreadCount: mine.filter((n) => !n.isRead).length
    });
  }

  const readOneMatch = path.match(/^\/notifications\/(\d+)\/read$/);
  if (method === 'POST' && readOneMatch) {
    const id = Number(readOneMatch[1]);
    const target = db.notifications.find((n) => n.id === id);
    if (target) target.isRead = true;
    saveDb(db);
    return httpResult(config, 200, { ok: true });
  }

  if (method === 'POST' && path === '/notifications/read-all') {
    if (currentUser) {
      db.notifications.forEach((n) => {
        if (n.recipientUserId === currentUser.id || n.recipientRole === currentUser.role) {
          n.isRead = true;
        }
      });
      saveDb(db);
    }
    return httpResult(config, 200, { ok: true });
  }

  // --- Admin Endpoints ---
  if (method === 'GET' && path === '/admin/metrics') {
    const delivered = db.donations.filter((d) => d.status === 'Delivered');
    const totalQty = delivered.reduce((s, d) => s + (Number(d.quantity) || 0), 0);
    return httpResult(config, 200, {
      donations: {
        total: db.donations.length,
        delivered: delivered.length,
        activeMissions: db.donations.filter((d) => ['Posted', 'Matched', 'Picked Up'].includes(d.status)).length,
        posted: db.donations.filter((d) => d.status === 'Posted').length,
        matched: db.donations.filter((d) => d.status === 'Matched').length,
        inTransit: db.donations.filter((d) => d.status === 'Picked Up').length
      },
      users: {
        total: db.users.length,
        donors: db.users.filter((u) => u.role === 'DONOR').length,
        ngos: db.users.filter((u) => u.role === 'NGO').length,
        volunteers: db.users.filter((u) => u.role === 'VOLUNTEER').length,
        admins: db.users.filter((u) => u.role === 'ADMIN').length
      },
      impact: {
        totalDeliveredQuantity: Number(totalQty.toFixed(1)),
        estimatedMealsProvided: Math.round(totalQty * 2.5),
        co2EmissionsSavedKg: Number((totalQty * 2.75).toFixed(1))
      },
      system: { databaseStatus: 'standalone-browser', apiStatus: 'operational' }
    });
  }

  if (method === 'GET' && path === '/admin/users') {
    const roleFilter = String(params.role || 'ALL').toUpperCase();
    const search = String(params.search || '').toLowerCase();
    const filtered = db.users
      .filter((u) => roleFilter === 'ALL' || u.role === roleFilter)
      .filter(
        (u) =>
          !search ||
          u.fullName.toLowerCase().includes(search) ||
          u.email.toLowerCase().includes(search)
      )
      .map((u) => ({
        ...toPublicUser(u),
        full_name: u.fullName,
        organization_name: u.organizationName,
        is_active: u.isActive,
        created_at: u.createdAt
      }));
    return httpResult(config, 200, filtered);
  }

  const toggleUserMatch = path.match(/^\/admin\/users\/(\d+)\/toggle-status$/);
  if (method === 'POST' && toggleUserMatch) {
    const target = db.users.find((u) => u.id === Number(toggleUserMatch[1]));
    if (!target) throw makeHttpError(config, 404, 'User not found');
    target.isActive = !target.isActive;
    saveDb(db);
    return httpResult(config, 200, toPublicUser(target));
  }

  if (method === 'GET' && path === '/admin/donations') {
    const statusFilter = String(params.status || 'All');
    const search = String(params.search || '').toLowerCase();
    const list = db.donations
      .filter((d) => statusFilter === 'All' || d.status === statusFilter)
      .filter((d) => !search || d.foodType.toLowerCase().includes(search))
      .map((d) => serializeDonation(d, true));
    return httpResult(config, 200, list);
  }

  const deleteDonationMatch = path.match(/^\/admin\/donations\/(\d+)$/);
  if (method === 'DELETE' && deleteDonationMatch) {
    db.donations = db.donations.filter((d) => d.id !== Number(deleteDonationMatch[1]));
    saveDb(db);
    return httpResult(config, 200, { deleted: true });
  }

  if (method === 'GET' && path === '/admin/audit-logs') {
    return httpResult(config, 200, db.auditLogs.slice(0, Number(params.limit) || 60));
  }

  if (method === 'POST' && path === '/admin/run-escalation-sweep') {
    return httpResult(config, 200, { expanded: 0, rerouted: 0, expired: 0, mode: 'standalone' });
  }

  const certMatch = path.match(/^\/certificates\/donation\/(\d+)\/pdf$/);
  if (method === 'GET' && certMatch) {
    const id = Number(certMatch[1]);
    const item = db.donations.find((d) => d.id === id);
    if (!item || item.status !== 'Delivered') {
      throw makeHttpError(config, 400, 'Certificate is only available for delivered donations.');
    }
    const content = `%PDF-1.4\n1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj\n2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj\n3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] >> endobj\ntrailer << /Root 1 0 R >>\n%%EOF`;
    return httpResult(config, 200, new Blob([content], { type: 'application/pdf' }));
  }

  throw makeHttpError(config, 404, `Endpoint not found: ${method} ${path}`);
};
