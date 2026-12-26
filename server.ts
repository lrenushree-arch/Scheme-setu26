import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import express, { type NextFunction, type Request, type Response } from 'express';
import {
  validateAge,
  validateEmail,
  validateFullName,
  validateIncome,
  validatePassword,
  validatePasswordConfirmation,
} from './src/lib/validation.ts';
import { evaluateScheme } from './src/lib/matcher.ts';
import { SCHEMES as DEFAULT_SCHEMES } from './src/data/schemes.ts';
import type { Scheme, SchemeCategory, UserProfile } from './src/types/scheme.ts';

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

const SESSION_COOKIE_NAME = 'schemesetu_session';
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days
const RESET_TOKEN_TTL_MS = 15 * 60 * 1000; // 15 minutes
const STORE_DIR = path.resolve(__dirname, 'data');
const STORE_FILE = path.join(STORE_DIR, 'store.json');

const FEEDBACK_CATEGORIES = [
  'General',
  'Scheme Info',
  'Bug Report',
  'Feature Request',
] as const;
const FEEDBACK_STATUSES = ['new', 'reviewed', 'resolved'] as const;
const VALID_SCHEME_CATEGORIES = new Set<string>([
  'Education',
  'Agriculture',
  'Business',
  'Housing',
  'Health',
  'Skill',
  'Welfare',
  'Pension',
  'Insurance',
  'Savings',
  'Maternity',
  'Banking',
]);

type UserRole = 'user' | 'admin';
type FeedbackCategory = (typeof FEEDBACK_CATEGORIES)[number];
type FeedbackStatus = (typeof FEEDBACK_STATUSES)[number];

interface StoredUser {
  id: string;
  fullName: string;
  email: string;
  role: UserRole;
  passwordHash: string; // `${saltHex}:${scryptHashHex}`
  createdAt: string;
  savedSchemeIds: string[];
  lastProfileQuery: string;
}

interface StoredSession {
  tokenHash: string;
  userId: string;
  createdAt: number;
  expiresAt: number;
}

interface StoredResetToken {
  tokenHash: string;
  userId: string;
  expiresAt: number;
  used: boolean;
}

interface StoredFeedback {
  id: string;
  userId: string | null;
  name: string;
  email: string;
  category: FeedbackCategory;
  rating: number;
  message: string;
  status: FeedbackStatus;
  adminNote: string;
  createdAt: string;
  updatedAt: string;
}

interface DataStore {
  users: StoredUser[];
  sessions: StoredSession[];
  resetTokens: StoredResetToken[];
  feedback: StoredFeedback[];
  schemes: Scheme[];
}

function cloneDefaultSchemes(): Scheme[] {
  return JSON.parse(JSON.stringify(DEFAULT_SCHEMES)) as Scheme[];
}

function emptyStore(): DataStore {
  return {
    users: [],
    sessions: [],
    resetTokens: [],
    feedback: [],
    schemes: cloneDefaultSchemes(),
  };
}

const STORE_BACKUP_FILE = path.join(STORE_DIR, 'store.backup.json');

function parseStoreFile(filePath: string): DataStore {
  const raw = fs.readFileSync(filePath, 'utf8');
  const parsed = JSON.parse(raw) as Partial<DataStore>;
  const users = Array.isArray(parsed.users)
    ? parsed.users.map((u) => ({
        ...u,
        role: u.role === 'admin' ? ('admin' as const) : ('user' as const),
        savedSchemeIds: Array.isArray(u.savedSchemeIds) ? u.savedSchemeIds : [],
        lastProfileQuery: typeof u.lastProfileQuery === 'string' ? u.lastProfileQuery : '',
      }))
    : [];
  const schemes =
    Array.isArray(parsed.schemes) && parsed.schemes.length > 0
      ? parsed.schemes
      : cloneDefaultSchemes();
  return {
    users,
    sessions: Array.isArray(parsed.sessions) ? parsed.sessions : [],
    resetTokens: Array.isArray(parsed.resetTokens) ? parsed.resetTokens : [],
    feedback: Array.isArray(parsed.feedback) ? parsed.feedback : [],
    schemes,
  };
}

function loadStore(): DataStore {
  if (fs.existsSync(STORE_FILE)) {
    try {
      return parseStoreFile(STORE_FILE);
    } catch (err) {
      console.error('Failed to read store.json, checking backup:', err);
    }
  }
  if (fs.existsSync(STORE_BACKUP_FILE)) {
    try {
      return parseStoreFile(STORE_BACKUP_FILE);
    } catch (err) {
      console.error('Failed to read store.backup.json:', err);
    }
  }
  return emptyStore();
}

function persistStore(store: DataStore): void {
  if (!fs.existsSync(STORE_DIR)) {
    fs.mkdirSync(STORE_DIR, { recursive: true });
  }
  const now = Date.now();
  store.sessions = store.sessions.filter((s) => s.expiresAt > now);
  store.resetTokens = store.resetTokens.filter((r) => !r.used && r.expiresAt > now);
  const serialized = JSON.stringify(store, null, 2);
  if (fs.existsSync(STORE_FILE)) {
    try {
      // Keep the last known-good store.json intact before replacing it
      const currentRaw = fs.readFileSync(STORE_FILE, 'utf8');
      JSON.parse(currentRaw);
      const backupTmp = `${STORE_BACKUP_FILE}.${crypto.randomBytes(4).toString('hex')}.tmp`;
      fs.writeFileSync(backupTmp, currentRaw, { encoding: 'utf8', mode: 0o600 });
      fs.renameSync(backupTmp, STORE_BACKUP_FILE);
    } catch {
      // Do not overwrite an existing good backup with corrupt data
    }
  }
  const tmpFile = `${STORE_FILE}.${crypto.randomBytes(4).toString('hex')}.tmp`;
  fs.writeFileSync(tmpFile, serialized, { encoding: 'utf8', mode: 0o600 });
  fs.renameSync(tmpFile, STORE_FILE);
}

const store: DataStore = loadStore();

function getEnvAdminPassword(): string {
  return String(process.env.ADMIN_PASSWORD ?? '').trim();
}

function getEnvAdminEmail(): string {
  return String(process.env.ADMIN_EMAIL ?? '').trim().toLowerCase() || 'admin@schemesetu.local';
}

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  if (!salt || !keyHex) return false;
  const keyBuf = Buffer.from(keyHex, 'hex');
  const derivedBuf = crypto.scryptSync(password, salt, keyBuf.length);
  if (keyBuf.length !== derivedBuf.length) return false;
  return crypto.timingSafeEqual(keyBuf, derivedBuf);
}

function safeEqualStrings(a: string, b: string): boolean {
  const aHash = crypto.createHash('sha256').update(a).digest();
  const bHash = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(aHash, bHash);
}

function sha256(input: string): string {
  return crypto.createHash('sha256').update(input).digest('hex');
}

function parseCookies(header: string | undefined): Record<string, string> {
  const cookies: Record<string, string> = {};
  if (!header) return cookies;
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    try {
      cookies[key] = decodeURIComponent(val);
    } catch {
      cookies[key] = val;
    }
  }
  return cookies;
}

function isSecureRequest(req: Request): boolean {
  const proto = String(req.headers['x-forwarded-proto'] || '').split(',')[0].trim();
  return req.secure || proto === 'https';
}

function setSessionCookie(req: Request, res: Response, token: string): void {
  const maxAgeSec = Math.floor(SESSION_TTL_MS / 1000);
  const attrs = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    `Max-Age=${maxAgeSec}`,
  ];
  if (isSecureRequest(req)) {
    attrs.push('Secure', 'SameSite=None', 'Partitioned');
  } else {
    attrs.push('SameSite=Lax');
  }
  res.setHeader('Set-Cookie', attrs.join('; '));
}

function clearSessionCookie(req: Request, res: Response): void {
  const attrs = [
    `${SESSION_COOKIE_NAME}=`,
    'Path=/',
    'HttpOnly',
    'Max-Age=0',
  ];
  if (isSecureRequest(req)) {
    attrs.push('Secure', 'SameSite=None', 'Partitioned');
  } else {
    attrs.push('SameSite=Lax');
  }
  res.setHeader('Set-Cookie', attrs.join('; '));
}

function publicUser(user: StoredUser) {
  return {
    id: user.id,
    fullName: user.fullName,
    email: user.email,
    role: user.role,
    createdAt: user.createdAt,
    savedSchemeIds: user.savedSchemeIds,
    lastProfileQuery: user.lastProfileQuery,
  };
}

function sanitizeText(raw: unknown, maxLen: number): string {
  return String(raw ?? '')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .trim()
    .slice(0, maxLen);
}

function isSafeHttpUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function verifySameOrigin(req: Request, res: Response, next: NextFunction): void {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
    next();
    return;
  }
  const origin = req.headers.origin;
  const xRequestedWith = req.headers['x-requested-with'];
  if (!origin) {
    next();
    return;
  }
  const host = String(req.headers['x-forwarded-host'] || req.headers.host || '')
    .split(',')[0]
    .trim();
  try {
    const parsedOrigin = new URL(origin);
    if (host && parsedOrigin.host === host) {
      next();
      return;
    }
    if (xRequestedWith === 'SchemeSetu') {
      next();
      return;
    }
  } catch {
    // Invalid origin header
  }
  res.status(403).json({ error: 'Cross-origin request rejected.' });
}

interface AuthedRequest extends Request {
  authUser?: StoredUser;
  authTokenHash?: string;
}

function resolveSession(req: AuthedRequest): StoredUser | null {
  const cookies = parseCookies(req.headers.cookie);
  const cookieToken = cookies[SESSION_COOKIE_NAME];
  const authHeader = req.headers.authorization;
  const bearerToken =
    authHeader && authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  const rawToken = cookieToken || bearerToken;
  if (!rawToken) return null;

  const tokenHash = sha256(rawToken);
  const now = Date.now();
  const session = store.sessions.find((s) => s.tokenHash === tokenHash && s.expiresAt > now);
  if (!session) return null;

  const user = store.users.find((u) => u.id === session.userId);
  if (!user) return null;

  req.authUser = user;
  req.authTokenHash = tokenHash;
  return user;
}

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction): void {
  const user = resolveSession(req);
  if (!user) {
    res.status(401).json({ error: 'Authentication required. Please log in.' });
    return;
  }
  next();
}

function requireAdmin(req: AuthedRequest, res: Response, next: NextFunction): void {
  const user = resolveSession(req);
  if (!user) {
    res.status(401).json({ error: 'Admin authentication required.' });
    return;
  }
  if (user.role !== 'admin') {
    res.status(403).json({ error: 'Admin access required.' });
    return;
  }
  next();
}

function issueSession(user: StoredUser, req: Request, res: Response): void {
  const rawToken = crypto.randomBytes(32).toString('hex');
  const now = Date.now();
  store.sessions.push({
    tokenHash: sha256(rawToken),
    userId: user.id,
    createdAt: now,
    expiresAt: now + SESSION_TTL_MS,
  });
  persistStore(store);
  setSessionCookie(req, res, rawToken);
}

const app = express();
app.set('trust proxy', 1);
app.use(express.json({ limit: '128kb' }));
app.use('/api', verifySameOrigin);

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

// Public schemes catalog (includes newly added verified default schemes without overwriting saved store)
app.get('/api/schemes', (_req, res) => {
  const existingIds = new Set(store.schemes.map((s) => s.id));
  const merged = [
    ...store.schemes,
    ...DEFAULT_SCHEMES.filter((s) => !existingIds.has(s.id)),
  ];
  res.json({ schemes: merged });
});

// Public / authenticated feedback submission
app.post('/api/feedback', (req: AuthedRequest, res: Response) => {
  const sessionUser = resolveSession(req);

  const rawRating = Number(req.body?.rating);
  const category = String(req.body?.category ?? '').trim();
  const message = sanitizeText(req.body?.message, 1500);
  const rawName = sanitizeText(req.body?.name, 100);
  const rawEmail = sanitizeText(req.body?.email, 254);

  const fieldErrors: Record<string, string> = {};

  if (!Number.isInteger(rawRating) || rawRating < 1 || rawRating > 5) {
    fieldErrors.rating = 'Please select a rating between 1 and 5.';
  }

  if (!(FEEDBACK_CATEGORIES as readonly string[]).includes(category)) {
    fieldErrors.category = 'Please choose a feedback category.';
  }

  if (message.length < 10) {
    fieldErrors.message = 'Please enter at least 10 characters in your message.';
  }

  let emailValue = sessionUser?.email ?? '';
  if (rawEmail) {
    const emailCheck = validateEmail(rawEmail);
    if (!emailCheck.valid) {
      fieldErrors.email = emailCheck.error!;
    } else {
      emailValue = emailCheck.value!;
    }
  }

  if (Object.keys(fieldErrors).length > 0) {
    res.status(400).json({
      error: Object.values(fieldErrors)[0],
      fieldErrors,
    });
    return;
  }

  const now = new Date().toISOString();
  const entry: StoredFeedback = {
    id: crypto.randomUUID(),
    userId: sessionUser?.id ?? null,
    name: rawName || sessionUser?.fullName || 'Anonymous',
    email: emailValue,
    category: category as FeedbackCategory,
    rating: rawRating,
    message,
    status: 'new',
    adminNote: '',
    createdAt: now,
    updatedAt: now,
  };

  store.feedback.unshift(entry);
  persistStore(store);

  res.status(201).json({
    ok: true,
    feedback: {
      id: entry.id,
      category: entry.category,
      rating: entry.rating,
      createdAt: entry.createdAt,
    },
  });
});

// Get active session
app.get('/api/auth/me', (req: AuthedRequest, res) => {
  const user = resolveSession(req);
  if (!user) {
    res.status(401).json({ authenticated: false, user: null });
    return;
  }
  res.json({ authenticated: true, user: publicUser(user) });
});

// Signup
app.post('/api/auth/signup', (req: Request, res: Response) => {
  const nameCheck = validateFullName(req.body?.fullName);
  const emailCheck = validateEmail(req.body?.email);
  const passwordCheck = validatePassword(req.body?.password);
  const confirmCheck = validatePasswordConfirmation(
    String(req.body?.password ?? ''),
    String(req.body?.confirmPassword ?? ''),
  );

  const fieldErrors: Record<string, string> = {};
  if (!nameCheck.valid) fieldErrors.fullName = nameCheck.error!;
  if (!emailCheck.valid) fieldErrors.email = emailCheck.error!;
  if (!passwordCheck.valid) fieldErrors.password = passwordCheck.error!;
  if (!confirmCheck.valid) fieldErrors.confirmPassword = confirmCheck.error!;

  if (Object.keys(fieldErrors).length > 0) {
    res.status(400).json({
      error: Object.values(fieldErrors)[0],
      fieldErrors,
    });
    return;
  }

  const email = emailCheck.value!;
  const existing = store.users.find((u) => u.email === email);
  if (existing) {
    res.status(409).json({
      error: 'An account with this email already exists. Please log in instead.',
      fieldErrors: {
        email: 'An account with this email already exists.',
      },
    });
    return;
  }

  const user: StoredUser = {
    id: crypto.randomUUID(),
    fullName: nameCheck.value!,
    email,
    role: 'user',
    passwordHash: hashPassword(passwordCheck.value!),
    createdAt: new Date().toISOString(),
    savedSchemeIds: [],
    lastProfileQuery: '',
  };

  store.users.push(user);
  issueSession(user, req, res);
  res.status(201).json({ user: publicUser(user) });
});

// Login
app.post('/api/auth/login', (req: Request, res: Response) => {
  const emailCheck = validateEmail(req.body?.email);
  const password = String(req.body?.password ?? '');

  const fieldErrors: Record<string, string> = {};
  if (!emailCheck.valid) fieldErrors.email = emailCheck.error!;
  if (!password) fieldErrors.password = 'Please enter your password.';

  if (Object.keys(fieldErrors).length > 0) {
    res.status(400).json({
      error: Object.values(fieldErrors)[0],
      fieldErrors,
    });
    return;
  }

  const user = store.users.find((u) => u.email === emailCheck.value!);
  if (!user || !verifyPassword(password, user.passwordHash)) {
    res.status(401).json({ error: 'Invalid email address or password.' });
    return;
  }

  issueSession(user, req, res);
  res.json({ user: publicUser(user) });
});

// Logout
app.post('/api/auth/logout', (req: AuthedRequest, res: Response) => {
  const cookies = parseCookies(req.headers.cookie);
  const cookieToken = cookies[SESSION_COOKIE_NAME];
  if (cookieToken) {
    const tokenHash = sha256(cookieToken);
    store.sessions = store.sessions.filter((s) => s.tokenHash !== tokenHash);
    persistStore(store);
  }
  clearSessionCookie(req, res);
  res.json({ ok: true });
});

// Forgot password: issue a single-use short-lived reset code
app.post('/api/auth/forgot-password', (req: Request, res: Response) => {
  const emailCheck = validateEmail(req.body?.email);
  if (!emailCheck.valid) {
    res.status(400).json({
      error: emailCheck.error,
      fieldErrors: { email: emailCheck.error! },
    });
    return;
  }

  const user = store.users.find((u) => u.email === emailCheck.value!);
  let previewResetToken: string | undefined;

  if (user) {
    store.resetTokens = store.resetTokens.filter((t) => t.userId !== user.id);
    const rawCode = crypto.randomBytes(4).toString('hex').toUpperCase();
    store.resetTokens.push({
      tokenHash: sha256(rawCode),
      userId: user.id,
      expiresAt: Date.now() + RESET_TOKEN_TTL_MS,
      used: false,
    });
    persistStore(store);
    if (!isProduction) {
      previewResetToken = rawCode;
    }
  }

  res.json({
    ok: true,
    message:
      'If an account exists for that email address, a password reset code has been generated.',
    ...(previewResetToken ? { resetCode: previewResetToken } : {}),
  });
});

// Reset password using single-use reset code
app.post('/api/auth/reset-password', (req: Request, res: Response) => {
  const emailCheck = validateEmail(req.body?.email);
  const code = String(req.body?.code ?? '').trim().toUpperCase();
  const passwordCheck = validatePassword(req.body?.password);
  const confirmCheck = validatePasswordConfirmation(
    String(req.body?.password ?? ''),
    String(req.body?.confirmPassword ?? ''),
  );

  const fieldErrors: Record<string, string> = {};
  if (!emailCheck.valid) fieldErrors.email = emailCheck.error!;
  if (!code) fieldErrors.code = 'Please enter the reset code.';
  if (!passwordCheck.valid) fieldErrors.password = passwordCheck.error!;
  if (!confirmCheck.valid) fieldErrors.confirmPassword = confirmCheck.error!;

  if (Object.keys(fieldErrors).length > 0) {
    res.status(400).json({
      error: Object.values(fieldErrors)[0],
      fieldErrors,
    });
    return;
  }

  const user = store.users.find((u) => u.email === emailCheck.value!);
  const tokenHash = sha256(code);
  const now = Date.now();
  const resetEntry = user
    ? store.resetTokens.find(
        (t) =>
          t.userId === user.id &&
          !t.used &&
          t.expiresAt > now &&
          crypto.timingSafeEqual(Buffer.from(t.tokenHash, 'hex'), Buffer.from(tokenHash, 'hex')),
      )
    : undefined;

  if (!user || !resetEntry) {
    res.status(400).json({ error: 'Invalid or expired reset code.' });
    return;
  }

  resetEntry.used = true;
  user.passwordHash = hashPassword(passwordCheck.value!);
  store.sessions = store.sessions.filter((s) => s.userId !== user.id);
  persistStore(store);

  res.json({ ok: true, message: 'Password updated successfully. You can now log in.' });
});

// Toggle saved scheme (protected)
app.post('/api/user/saved-schemes/toggle', requireAuth, (req: AuthedRequest, res: Response) => {
  const schemeId = String(req.body?.schemeId ?? '').trim();
  const exists = store.schemes.some((s) => s.id === schemeId);
  if (!exists) {
    res.status(400).json({ error: 'Invalid scheme identifier.' });
    return;
  }

  const user = req.authUser!;
  if (user.savedSchemeIds.includes(schemeId)) {
    user.savedSchemeIds = user.savedSchemeIds.filter((id) => id !== schemeId);
  } else {
    user.savedSchemeIds = [...user.savedSchemeIds, schemeId];
  }
  persistStore(store);

  res.json({ savedSchemeIds: user.savedSchemeIds });
});

// Backend-validated eligibility check endpoint (works with Firebase Auth client persistence)
app.post('/api/eligibility/check', (req: AuthedRequest, res: Response) => {
  const ageCheck = validateAge(req.body?.age);
  const incomeCheck = validateIncome(req.body?.income);

  const fieldErrors: Record<string, string> = {};
  if (!ageCheck.valid) fieldErrors.age = ageCheck.error!;
  if (!incomeCheck.valid) fieldErrors.income = incomeCheck.error!;

  const gender = String(req.body?.gender ?? '').trim();
  const category = String(req.body?.category ?? '').trim();
  const education = String(req.body?.education ?? '').trim();
  const occupation = String(req.body?.occupation ?? '').trim();
  const state = String(req.body?.state ?? 'All states').trim() || 'All states';
  const special = Array.isArray(req.body?.special)
    ? req.body.special.filter((item: unknown): item is string => typeof item === 'string')
    : [];

  if (!gender) fieldErrors.gender = 'Please select a gender option to continue.';
  if (!category) fieldErrors.category = 'Please choose a social category.';
  if (!education) {
    fieldErrors.education = 'Please select your highest completed or current education level.';
  }
  if (!occupation) fieldErrors.occupation = 'Please choose your primary occupation.';

  if (Object.keys(fieldErrors).length > 0) {
    res.status(400).json({
      error: Object.values(fieldErrors)[0],
      fieldErrors,
    });
    return;
  }

  const profile: UserProfile = {
    age: ageCheck.value!,
    income: incomeCheck.value!,
    gender,
    category,
    education,
    occupation,
    state,
    special,
  };

  const matchedIds: string[] = [];
  for (const scheme of store.schemes) {
    if (evaluateScheme(scheme, profile).matched) {
      matchedIds.push(scheme.id);
    }
  }

  const params = new URLSearchParams({
    age: String(profile.age),
    gender: profile.gender,
    category: profile.category,
    income: String(profile.income),
    education: profile.education,
    occupation: profile.occupation,
    state: profile.state,
  });
  if (profile.special.length > 0) {
    params.set('special', profile.special.join(','));
  }

  const query = params.toString();
  const legacyUser = resolveSession(req);
  if (legacyUser) {
    legacyUser.lastProfileQuery = query;
    persistStore(store);
  }

  res.json({
    ok: true,
    query,
    matchedCount: matchedIds.length,
    totalCount: store.schemes.length,
    profile,
  });
});

// ========================
// ADMIN ROUTES
// ========================

app.get('/api/admin/status', (req: AuthedRequest, res: Response) => {
  const user = resolveSession(req);
  const envConfigured = Boolean(getEnvAdminPassword());
  const hasDbAdmin = store.users.some((u) => u.role === 'admin');
  const needsBootstrap = !envConfigured && !hasDbAdmin;

  res.json({
    envConfigured,
    needsBootstrap,
    isAdmin: user?.role === 'admin',
    user: user ? publicUser(user) : null,
  });
});

// One-time admin bootstrap when ADMIN_PASSWORD env is unset and no admin exists yet
app.post('/api/admin/bootstrap', (req: AuthedRequest, res: Response) => {
  const envPassword = getEnvAdminPassword();
  const hasDbAdmin = store.users.some((u) => u.role === 'admin');
  if (envPassword || hasDbAdmin) {
    res.status(403).json({ error: 'Admin account is already configured.' });
    return;
  }

  const nameCheck = validateFullName(req.body?.fullName);
  const emailCheck = validateEmail(req.body?.email);
  const passwordCheck = validatePassword(req.body?.password);
  const confirmCheck = validatePasswordConfirmation(
    String(req.body?.password ?? ''),
    String(req.body?.confirmPassword ?? ''),
  );

  const fieldErrors: Record<string, string> = {};
  if (!nameCheck.valid) fieldErrors.fullName = nameCheck.error!;
  if (!emailCheck.valid) fieldErrors.email = emailCheck.error!;
  if (!passwordCheck.valid) fieldErrors.password = passwordCheck.error!;
  if (!confirmCheck.valid) fieldErrors.confirmPassword = confirmCheck.error!;

  if (Object.keys(fieldErrors).length > 0) {
    res.status(400).json({ error: Object.values(fieldErrors)[0], fieldErrors });
    return;
  }

  const email = emailCheck.value!;
  let user = store.users.find((u) => u.email === email);
  if (user) {
    user.fullName = nameCheck.value!;
    user.passwordHash = hashPassword(passwordCheck.value!);
    user.role = 'admin';
  } else {
    user = {
      id: crypto.randomUUID(),
      fullName: nameCheck.value!,
      email,
      role: 'admin',
      passwordHash: hashPassword(passwordCheck.value!),
      createdAt: new Date().toISOString(),
      savedSchemeIds: [],
      lastProfileQuery: '',
    };
    store.users.push(user);
  }

  issueSession(user, req, res);
  res.status(201).json({ ok: true, user: publicUser(user) });
});

// Admin login supporting ADMIN_PASSWORD env override or database admin account
app.post('/api/admin/login', (req: Request, res: Response) => {
  const emailCheck = validateEmail(req.body?.email);
  const password = String(req.body?.password ?? '');

  if (!password) {
    res.status(400).json({ error: 'Please enter the admin password.' });
    return;
  }

  const envPassword = getEnvAdminPassword();
  const envEmail = getEnvAdminEmail();

  if (envPassword && safeEqualStrings(password, envPassword)) {
    const targetEmail = emailCheck.valid ? emailCheck.value! : envEmail;
    let adminUser = store.users.find((u) => u.email === targetEmail);
    if (!adminUser) {
      adminUser = {
        id: crypto.randomUUID(),
        fullName: 'Administrator',
        email: targetEmail,
        role: 'admin',
        passwordHash: hashPassword(envPassword),
        createdAt: new Date().toISOString(),
        savedSchemeIds: [],
        lastProfileQuery: '',
      };
      store.users.push(adminUser);
    } else if (adminUser.role !== 'admin') {
      adminUser.role = 'admin';
    }
    issueSession(adminUser, req, res);
    res.json({ ok: true, user: publicUser(adminUser) });
    return;
  }

  if (!emailCheck.valid) {
    res.status(400).json({ error: emailCheck.error });
    return;
  }

  const user = store.users.find((u) => u.email === emailCheck.value!);
  if (!user || user.role !== 'admin' || !verifyPassword(password, user.passwordHash)) {
    res.status(401).json({ error: 'Invalid admin credentials.' });
    return;
  }

  issueSession(user, req, res);
  res.json({ ok: true, user: publicUser(user) });
});

app.get('/api/admin/overview', requireAdmin, (_req: AuthedRequest, res: Response) => {
  const totalFeedback = store.feedback.length;
  const openFeedback = store.feedback.filter((f) => f.status !== 'resolved').length;
  const avgRating =
    totalFeedback > 0
      ? Number(
          (
            store.feedback.reduce((sum, item) => sum + item.rating, 0) / totalFeedback
          ).toFixed(1),
        )
      : 0;

  res.json({
    stats: {
      totalUsers: store.users.length,
      totalSchemes: store.schemes.length,
      totalFeedback,
      openFeedback,
      avgRating,
    },
    users: store.users.map((u) => ({
      id: u.id,
      fullName: u.fullName,
      email: u.email,
      role: u.role,
      createdAt: u.createdAt,
      savedCount: u.savedSchemeIds.length,
    })),
    feedback: store.feedback,
    schemes: store.schemes,
  });
});

app.patch('/api/admin/feedback/:id', requireAdmin, (req: AuthedRequest, res: Response) => {
  const id = String(req.params.id ?? '');
  const entry = store.feedback.find((f) => f.id === id);
  if (!entry) {
    res.status(404).json({ error: 'Feedback entry not found.' });
    return;
  }

  if (req.body?.status !== undefined) {
    const nextStatus = String(req.body.status);
    if (!(FEEDBACK_STATUSES as readonly string[]).includes(nextStatus)) {
      res.status(400).json({ error: 'Invalid feedback status.' });
      return;
    }
    entry.status = nextStatus as FeedbackStatus;
  }

  if (req.body?.adminNote !== undefined) {
    entry.adminNote = sanitizeText(req.body.adminNote, 500);
  }

  entry.updatedAt = new Date().toISOString();
  persistStore(store);

  res.json({ ok: true, feedback: entry });
});

app.delete('/api/admin/feedback/:id', requireAdmin, (req: AuthedRequest, res: Response) => {
  const id = String(req.params.id ?? '');
  const before = store.feedback.length;
  store.feedback = store.feedback.filter((f) => f.id !== id);
  if (store.feedback.length === before) {
    res.status(404).json({ error: 'Feedback entry not found.' });
    return;
  }
  persistStore(store);
  res.json({ ok: true });
});

app.patch('/api/admin/users/:id/role', requireAdmin, (req: AuthedRequest, res: Response) => {
  const id = String(req.params.id ?? '');
  const nextRole = String(req.body?.role ?? '');
  if (nextRole !== 'user' && nextRole !== 'admin') {
    res.status(400).json({ error: 'Invalid role value.' });
    return;
  }

  const target = store.users.find((u) => u.id === id);
  if (!target) {
    res.status(404).json({ error: 'User not found.' });
    return;
  }

  if (target.role === 'admin' && nextRole === 'user') {
    const adminCount = store.users.filter((u) => u.role === 'admin').length;
    if (adminCount <= 1) {
      res.status(400).json({ error: 'At least one admin account must remain.' });
      return;
    }
  }

  target.role = nextRole;
  persistStore(store);
  res.json({ ok: true, user: publicUser(target) });
});

app.post('/api/admin/schemes', requireAdmin, (req: AuthedRequest, res: Response) => {
  const name = sanitizeText(req.body?.name, 160);
  const ministry = sanitizeText(req.body?.ministry, 140);
  const category = sanitizeText(req.body?.category, 40);
  const level = req.body?.level === 'State' ? 'State' : 'Central';
  const award = sanitizeText(req.body?.award, 120);
  const summary = sanitizeText(req.body?.summary, 500);
  const link = sanitizeText(req.body?.link, 300);

  const fieldErrors: Record<string, string> = {};
  if (name.length < 3) fieldErrors.name = 'Scheme name must be at least 3 characters.';
  if (ministry.length < 3) fieldErrors.ministry = 'Ministry or department name is required.';
  if (!VALID_SCHEME_CATEGORIES.has(category)) fieldErrors.category = 'Choose a valid category.';
  if (award.length < 2) fieldErrors.award = 'Benefit / award summary is required.';
  if (summary.length < 10) fieldErrors.summary = 'Summary must be at least 10 characters.';
  if (!isSafeHttpUrl(link)) {
    fieldErrors.link = 'Official portal URL must start with https:// or http://.';
  }

  if (Object.keys(fieldErrors).length > 0) {
    res.status(400).json({ error: Object.values(fieldErrors)[0], fieldErrors });
    return;
  }

  const slugBase = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 48);
  const id = `${slugBase || 'scheme'}-${crypto.randomBytes(2).toString('hex')}`;

  const rawMaxIncome = req.body?.max_income;
  const eligibility: Scheme['eligibility'] = {};
  if (rawMaxIncome !== '' && rawMaxIncome !== undefined && rawMaxIncome !== null) {
    const incCheck = validateIncome(rawMaxIncome);
    if (!incCheck.valid) {
      res.status(400).json({ error: incCheck.error, fieldErrors: { max_income: incCheck.error! } });
      return;
    }
    eligibility.max_income = incCheck.value;
  }
  const rawMinAge = req.body?.min_age;
  if (rawMinAge !== '' && rawMinAge !== undefined && rawMinAge !== null) {
    const ageCheck = validateAge(rawMinAge);
    if (!ageCheck.valid) {
      res.status(400).json({ error: ageCheck.error, fieldErrors: { min_age: ageCheck.error! } });
      return;
    }
    eligibility.min_age = ageCheck.value;
  }

  const documents = Array.isArray(req.body?.documents)
    ? req.body.documents.map((d: unknown) => sanitizeText(d, 160)).filter(Boolean)
    : ['Aadhaar card', 'Bank account details'];
  const steps = Array.isArray(req.body?.steps)
    ? req.body.steps.map((s: unknown) => sanitizeText(s, 240)).filter(Boolean)
    : ['Visit the official portal and review detailed eligibility guidelines before applying.'];

  const newScheme: Scheme = {
    id,
    name,
    ministry,
    category: category as SchemeCategory,
    level,
    award,
    summary,
    link,
    documents,
    steps,
    eligibility,
  };

  store.schemes.unshift(newScheme);
  persistStore(store);

  res.status(201).json({ ok: true, scheme: newScheme });
});

app.delete('/api/admin/schemes/:id', requireAdmin, (req: AuthedRequest, res: Response) => {
  const id = String(req.params.id ?? '');
  const before = store.schemes.length;
  store.schemes = store.schemes.filter((s) => s.id !== id);
  if (store.schemes.length === before) {
    res.status(404).json({ error: 'Scheme not found.' });
    return;
  }
  for (const user of store.users) {
    user.savedSchemeIds = user.savedSchemeIds.filter((sid) => sid !== id);
  }
  persistStore(store);
  res.json({ ok: true });
});

async function startServer() {
  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SchemeSetu server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
