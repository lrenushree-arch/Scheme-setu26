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
import { SCHEMES } from './src/data/schemes.ts';
import type { UserProfile } from './src/types/scheme.ts';

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

const SESSION_COOKIE_NAME = 'schemesetu_session';
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days
const RESET_TOKEN_TTL_MS = 15 * 60 * 1000; // 15 minutes
const STORE_DIR = path.resolve(__dirname, 'data');
const STORE_FILE = path.join(STORE_DIR, 'store.json');

interface StoredUser {
  id: string;
  fullName: string;
  email: string;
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

interface DataStore {
  users: StoredUser[];
  sessions: StoredSession[];
  resetTokens: StoredResetToken[];
}

function emptyStore(): DataStore {
  return { users: [], sessions: [], resetTokens: [] };
}

function loadStore(): DataStore {
  try {
    if (!fs.existsSync(STORE_FILE)) {
      return emptyStore();
    }
    const raw = fs.readFileSync(STORE_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Partial<DataStore>;
    return {
      users: Array.isArray(parsed.users) ? parsed.users : [],
      sessions: Array.isArray(parsed.sessions) ? parsed.sessions : [],
      resetTokens: Array.isArray(parsed.resetTokens) ? parsed.resetTokens : [],
    };
  } catch {
    return emptyStore();
  }
}

function persistStore(store: DataStore): void {
  if (!fs.existsSync(STORE_DIR)) {
    fs.mkdirSync(STORE_DIR, { recursive: true });
  }
  const now = Date.now();
  store.sessions = store.sessions.filter((s) => s.expiresAt > now);
  store.resetTokens = store.resetTokens.filter((r) => !r.used && r.expiresAt > now);
  const tmpFile = `${STORE_FILE}.${crypto.randomBytes(4).toString('hex')}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(store, null, 2), { encoding: 'utf8', mode: 0o600 });
  fs.renameSync(tmpFile, STORE_FILE);
}

const store: DataStore = loadStore();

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
    createdAt: user.createdAt,
    savedSchemeIds: user.savedSchemeIds,
    lastProfileQuery: user.lastProfileQuery,
  };
}

function verifySameOrigin(req: Request, res: Response, next: NextFunction): void {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
    next();
    return;
  }
  const origin = req.headers.origin;
  const xRequestedWith = req.headers['x-requested-with'];
  if (!origin) {
    // Allow non-browser test clients / curl when explicit header isn't needed or same-origin fetch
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

const VALID_SCHEME_IDS = new Set(SCHEMES.map((s) => s.id));

const app = express();
app.set('trust proxy', 1);
app.use(express.json({ limit: '64kb' }));
app.use('/api', verifySameOrigin);

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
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
    // Invalidate previous tokens for this user
    store.resetTokens = store.resetTokens.filter((t) => t.userId !== user.id);
    const rawCode = crypto.randomBytes(4).toString('hex').toUpperCase();
    store.resetTokens.push({
      tokenHash: sha256(rawCode),
      userId: user.id,
      expiresAt: Date.now() + RESET_TOKEN_TTL_MS,
      used: false,
    });
    persistStore(store);
    // No SMTP server is configured in the container, so expose the one-time reset code
    // only in non-production preview mode so users can complete the reset flow end-to-end.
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
  // Revoke existing sessions so user signs in fresh with the new password
  store.sessions = store.sessions.filter((s) => s.userId !== user.id);
  persistStore(store);

  res.json({ ok: true, message: 'Password updated successfully. You can now log in.' });
});

// Toggle saved scheme (protected)
app.post('/api/user/saved-schemes/toggle', requireAuth, (req: AuthedRequest, res: Response) => {
  const schemeId = String(req.body?.schemeId ?? '').trim();
  if (!VALID_SCHEME_IDS.has(schemeId)) {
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

// Backend-validated eligibility check endpoint (protected)
app.post('/api/eligibility/check', requireAuth, (req: AuthedRequest, res: Response) => {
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
  for (const scheme of SCHEMES) {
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
  const user = req.authUser!;
  user.lastProfileQuery = query;
  persistStore(store);

  res.json({
    ok: true,
    query,
    matchedCount: matchedIds.length,
    totalCount: SCHEMES.length,
    profile,
  });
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
