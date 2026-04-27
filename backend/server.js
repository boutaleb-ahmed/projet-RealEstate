const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = 3000;

const DATA_FILE = path.join(__dirname, 'data', 'properties.json');
const USERS_FILE = path.join(__dirname, 'data', 'users.json');

/** Properties created before per-admin ownership: treated as belonging to the first admin (users.json id "1"). */
const LEGACY_PROPERTY_OWNER_ID = '1';

const PROPERTIES_SCHEMA = require('./schemas/properties.schema.json');
const USERS_SCHEMA = require('./schemas/users.schema.json');

app.use(cors());
app.use(express.json({ limit: '20mb' }));

const PROPERTY_SCHEMA = PROPERTIES_SCHEMA.items;
const PROPERTY_PROPS = PROPERTY_SCHEMA.properties;
const PROPERTY_REQUIRED = PROPERTY_SCHEMA.required.filter((key) => key !== 'id');

const DISTANCE_REGEX = new RegExp(PROPERTY_PROPS.proximity.properties.mosque.pattern);
const PHONE_REGEX = new RegExp(PROPERTY_PROPS.contact.pattern);
const USER_EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function isEmpty(value) {
  return value === undefined || value === null || (typeof value === 'string' && value.trim() === '');
}

function effectivePropertyOwnerId(property) {
  return isEmpty(property.ownerId) ? LEGACY_PROPERTY_OWNER_ID : String(property.ownerId).trim();
}

function readJson(filePath, fallback = []) {
  try {
    return JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch (err) {
    console.error(`Failed to read ${path.basename(filePath)}:`, err.message);
    return fallback;
  }
}

function writeJson(filePath, data) {
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf8');
}

function normalizeListing(listing) {
  const value = String(listing || '').trim().toLowerCase();
  if (value === 'sale') return 'sell';
  if (value === 'exchange') return 'buy';
  return value;
}

function normalizePropertyType(payload) {
  return String(payload.propertyType || payload.type || '').trim().toLowerCase();
}

function normalizeDistance(raw) {
  if (isEmpty(raw)) return '';
  const value = String(raw).trim().toLowerCase();
  const match = value.match(/^(\d+(?:[.,]\d+)?)\s*(m|km)?$/);
  if (!match) return null;
  return `${match[1].replace(',', '.')} ${match[2] || 'm'}`;
}

function normalizeProximity(proximity = {}) {
  const fields = PROPERTY_PROPS.proximity.required;
  const normalized = {};

  fields.forEach((field) => {
    const parsed = normalizeDistance(proximity[field]);
    normalized[field] = parsed === null ? String(proximity[field] || '').trim() : parsed;
  });

  return normalized;
}

function normalizePropertyPayload(payload, id) {
  const { type, ...safePayload } = payload;

  return {
    ...safePayload,
    id,
    ownerId: isEmpty(payload.ownerId) ? '' : String(payload.ownerId).trim(),
    propertyType: normalizePropertyType(payload),
    listing: normalizeListing(payload.listing),
    availability: String(payload.availability || '').trim().toLowerCase(),
    contact: isEmpty(payload.contact) ? '' : String(payload.contact).trim(),
    proximity: normalizeProximity(payload.proximity || {})
  };
}

function validatePropertyPayload(payload, mode = 'create') {
  const errors = [];
  const unknownKeys = Object.keys(payload).filter(
    (key) => key !== 'type' && PROPERTY_SCHEMA.additionalProperties === false && !PROPERTY_PROPS[key]
  );

  unknownKeys.forEach((key) => {
    errors.push(`Field "${key}" is not allowed.`);
  });

  PROPERTY_REQUIRED.forEach((field) => {
    if (isEmpty(payload[field])) {
      errors.push(`Field "${field}" is required.`);
    }
  });

  const p = normalizePropertyPayload(payload, mode === 'create' ? '__new__' : (payload.id || '__edit__'));

  const positiveFields = ['price', 'rooms', 'bathrooms', 'area'];
  positiveFields.forEach((field) => {
    if (!isEmpty(p[field]) && Number(p[field]) <= 0) {
      errors.push(`Field "${field}" must be greater than 0.`);
    }
  });

  if (!PROPERTY_PROPS.propertyType.enum.includes(p.propertyType)) {
    errors.push(`Field "propertyType" must be one of: ${PROPERTY_PROPS.propertyType.enum.join(', ')}.`);
  }

  if (!PROPERTY_PROPS.listing.enum.includes(p.listing)) {
    errors.push(`Field "listing" must be one of: ${PROPERTY_PROPS.listing.enum.join(', ')}.`);
  }

  if (!PROPERTY_PROPS.availability.enum.includes(p.availability)) {
    errors.push(`Field "availability" must be one of: ${PROPERTY_PROPS.availability.enum.join(', ')}.`);
  }

  if (!isEmpty(p.contact) && !PHONE_REGEX.test(p.contact)) {
    errors.push('Field "contact" has invalid format. Example: +213 555 12 34 56.');
  }

  PROPERTY_PROPS.proximity.required.forEach((field) => {
    const value = p.proximity[field];
    if (isEmpty(value)) {
      errors.push(`Field "proximity.${field}" is required.`);
    } else if (!DISTANCE_REGEX.test(value)) {
      errors.push(`Field "proximity.${field}" has invalid format. Example: 450 m or 1.2 km.`);
    }
  });

  PROPERTY_PROPS.images.required.forEach((field) => {
    const value = p.images && p.images[field];
    if (isEmpty(value)) {
      errors.push(`Field "images.${field}" is required.`);
    } else if (typeof value !== 'string') {
      errors.push(`Field "images.${field}" must be string.`);
    }
  });

  if (mode === 'update' && isEmpty(payload.id)) {
    errors.push('Field "id" is required.');
  }

  return { errors: [...new Set(errors)], normalized: p };
}

function validateUsersFile(users) {
  if (!Array.isArray(users)) return ['Users file must be an array.'];

  const errors = [];
  users.forEach((user, index) => {
    if (typeof user !== 'object' || user === null) {
      errors.push(`users[${index}] must be an object.`);
      return;
    }

    USERS_SCHEMA.items.required.forEach((field) => {
      if (isEmpty(user[field])) errors.push(`users[${index}].${field} is required.`);
    });

    if (!isEmpty(user.email) && !USER_EMAIL_REGEX.test(String(user.email))) {
      errors.push(`users[${index}].email must be a valid email.`);
    }
    if (!isEmpty(user.role) && !['admin', 'user'].includes(String(user.role))) {
      errors.push(`users[${index}].role must be admin or user.`);
    }
  });

  return errors;
}

function readUsers() {
  const users = readJson(USERS_FILE, []);
  let hasAdmin = users.some((u) => u && u.role === 'admin');
  const normalizedUsers = users.map((u) => {
    if (u && (u.role === 'admin' || u.role === 'user')) return u;
    if (!hasAdmin) {
      hasAdmin = true;
      return { ...u, role: 'admin' };
    }
    return { ...u, role: 'user' };
  });
  const errors = validateUsersFile(normalizedUsers);
  if (errors.length) console.error('users.json validation errors:', errors);
  return normalizedUsers;
}

function writeUsers(users) {
  const errors = validateUsersFile(users);
  if (errors.length) throw new Error(`users.json invalid: ${errors.join(' | ')}`);
  writeJson(USERS_FILE, users);
}

function readProperties() {
  const rawProperties = readJson(DATA_FILE, []);
  if (!Array.isArray(rawProperties)) return [];

  const normalized = rawProperties.map((property) => {
    const id = String(property.id || Date.now());
    return normalizePropertyPayload(property, id);
  });

  const fileErrors = [];
  normalized.forEach((property, index) => {
    const { errors } = validatePropertyPayload(property, 'update');
    fileErrors.push(...errors.map((e) => `properties[${index}]: ${e}`));
  });

  if (fileErrors.length) console.error('properties.json validation errors:', fileErrors);
  return normalized;
}

function writeProperties(properties) {
  const errors = [];

  properties.forEach((property, index) => {
    const { errors: entryErrors } = validatePropertyPayload(property, 'update');
    errors.push(...entryErrors.map((e) => `properties[${index}]: ${e}`));
  });

  if (errors.length) throw new Error(`properties.json invalid: ${errors.join(' | ')}`);
  writeJson(DATA_FILE, properties);
}

// GET all properties
app.get('/api/properties', (req, res) => {
  const ownerId = String(req.query.ownerId || '').trim();
  const properties = readProperties();
  if (!ownerId) return res.json(properties);
  res.json(properties.filter((p) => effectivePropertyOwnerId(p) === ownerId));
});

// GET one property
app.get('/api/properties/:id', (req, res) => {
  const ownerId = String(req.query.ownerId || req.headers['x-user-id'] || '').trim();
  const property = readProperties().find((p) => p.id === req.params.id);
  if (!property) {
    return res.status(404).json({ error: 'Property not found' });
  }
  if (ownerId && effectivePropertyOwnerId(property) !== ownerId) {
    return res.status(403).json({ error: 'Access denied for this property' });
  }
  res.json(property);
});

// POST property
app.post('/api/properties', (req, res) => {
  const ownerId = String(req.headers['x-user-id'] || '').trim();
  if (!ownerId) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  const properties = readProperties();
  const newId = Date.now().toString();
  const { errors, normalized } = validatePropertyPayload({ ...req.body, id: newId, ownerId }, 'create');

  if (errors.length) {
    return res.status(400).json({
      error: 'Missing or invalid required fields',
      details: errors
    });
  }

  properties.push(normalized);
  try {
    writeProperties(properties);
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }

  res.status(201).json(normalized);
});

// PUT property
app.put('/api/properties/:id', (req, res) => {
  const ownerId = String(req.headers['x-user-id'] || '').trim();
  if (!ownerId) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  const properties = readProperties();
  const index = properties.findIndex((p) => p.id === req.params.id);

  if (index === -1) {
    return res.status(404).json({ error: 'Property not found' });
  }
  if (effectivePropertyOwnerId(properties[index]) !== ownerId) {
    return res.status(403).json({ error: 'Access denied for this property' });
  }

  const { errors, normalized } = validatePropertyPayload({ ...req.body, id: req.params.id, ownerId }, 'update');

  if (errors.length) {
    return res.status(400).json({
      error: 'Missing or invalid required fields',
      details: errors
    });
  }

  properties[index] = normalized;
  try {
    writeProperties(properties);
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }

  res.json(normalized);
});

// DELETE property
app.delete('/api/properties/:id', (req, res) => {
  const ownerId = String(req.headers['x-user-id'] || '').trim();
  if (!ownerId) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  const properties = readProperties();
  const target = properties.find((p) => p.id === req.params.id);
  if (!target) {
    return res.status(404).json({ error: 'Property not found' });
  }
  if (effectivePropertyOwnerId(target) !== ownerId) {
    return res.status(403).json({ error: 'Access denied for this property' });
  }
  const filtered = properties.filter((p) => p.id !== req.params.id);

  try {
    writeProperties(filtered);
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }

  res.json({ message: 'Property deleted' });
});

// AUTH register
app.post('/api/auth/register', (req, res) => {
  const users = readUsers();
  const { name, email, password } = req.body;

  if (users.find((u) => u.email === email)) {
    return res.status(400).json({ error: 'Email already exists' });
  }

  const newUser = {
    id: Date.now().toString(),
    name,
    email,
    password,
    role: 'user'
  };

  users.push(newUser);
  try {
    writeUsers(users);
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }

  res.status(201).json({ message: 'User created' });
});

// AUTH login
app.post('/api/auth/login', (req, res) => {
  const users = readUsers();
  const { email, password } = req.body;

  const user = users.find((u) => u.email === email && u.password === password);
  if (!user) {
    return res.status(401).json({ error: 'Incorrect email or password' });
  }

  res.json({
    token: 'fake-jwt-token-12345',
    role: user.role || 'user',
    name: user.name,
    id: user.id,
    email: user.email
  });
});

app.listen(PORT, () => {
  console.log(`Simple Backend running on http://localhost:${PORT}`);
});
