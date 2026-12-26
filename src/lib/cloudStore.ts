import {
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User as FirebaseUser,
} from 'firebase/auth';
import {
  addDoc,
  arrayUnion,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
} from 'firebase/firestore';
import { SCHEMES as DEFAULT_SCHEMES } from '../data/schemes';
import type { Scheme, SchemeCategory } from '../types/scheme';
import {
  ApiError,
  loginAccount,
  requestPasswordReset,
  resetPassword,
  signupAccount,
  type AdminFeedbackItem,
  type AdminOverview,
  type AdminUserItem,
  type AuthUser,
  type FeedbackCategory,
  type FeedbackStatus,
} from './api';
import {
  auth,
  BOOTSTRAPPED_ADMIN_EMAILS,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from './firebase';

const VALID_FEEDBACK_CATEGORIES = new Set<FeedbackCategory>([
  'General',
  'Scheme Info',
  'Bug Report',
  'Feature Request',
]);

const VALID_FEEDBACK_STATUSES = new Set<FeedbackStatus>(['new', 'reviewed', 'resolved']);

const VALID_SCHEME_CATEGORIES = new Set<SchemeCategory>([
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

function timestampToIso(value: unknown): string {
  if (value instanceof Timestamp) {
    return value.toDate().toISOString();
  }
  if (typeof value === 'string') {
    return value;
  }
  return new Date().toISOString();
}

function sanitizeId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '-').replace(/-+/g, '-').slice(0, 120);
  return cleaned || `item-${Date.now()}`;
}

export function isFirebaseBootstrappedAdmin(fbUser: FirebaseUser | null): boolean {
  if (!fbUser || !fbUser.email || !fbUser.emailVerified) return false;
  return BOOTSTRAPPED_ADMIN_EMAILS.has(fbUser.email.toLowerCase());
}

export async function checkIsCloudAdmin(fbUser: FirebaseUser | null): Promise<boolean> {
  if (!fbUser) return false;
  if (isFirebaseBootstrappedAdmin(fbUser)) return true;
  const adminRef = doc(db, 'admins', fbUser.uid);
  try {
    const snap = await getDoc(adminRef);
    return snap.exists();
  } catch (error) {
    // Non-admins querying their own missing doc are allowed by rules, but guard unexpected failures
    console.warn('Admin check failed:', error);
    return false;
  }
}

const pendingProfiles = new Map<string, Promise<AuthUser>>();

async function loadOrCreateCloudUserProfile(
  fbUser: FirebaseUser,
  overrideName?: string,
): Promise<AuthUser> {
  const userPath = `users/${fbUser.uid}`;
  const userRef = doc(db, 'users', fbUser.uid);
  const email = (fbUser.email || '').trim().toLowerCase();
  if (!email) {
    throw new Error('Your Google account did not share an email address. Please try another account.');
  }
  const displayName = (overrideName || fbUser.displayName || email.split('@')[0] || 'User')
    .trim()
    .slice(0, 100);

  let existingData: Record<string, unknown> | null = null;
  try {
    const snap = await getDoc(userRef);
    if (snap.exists()) {
      existingData = snap.data() as Record<string, unknown>;
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, userPath);
  }

  if (!existingData) {
    const payload = {
      id: fbUser.uid,
      fullName: displayName,
      email,
      savedSchemeIds: [] as string[],
      lastProfileQuery: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    try {
      await setDoc(userRef, payload);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, userPath);
    }
    const isAdmin = await checkIsCloudAdmin(fbUser);
    return {
      id: fbUser.uid,
      fullName: displayName,
      email,
      role: isAdmin ? 'admin' : 'user',
      createdAt: new Date().toISOString(),
      savedSchemeIds: [],
      lastProfileQuery: '',
    };
  }

  const isAdmin = await checkIsCloudAdmin(fbUser);
  const saved = Array.isArray(existingData.savedSchemeIds)
    ? (existingData.savedSchemeIds as unknown[]).filter((s): s is string => typeof s === 'string')
    : [];

  return {
    id: fbUser.uid,
    fullName: typeof existingData.fullName === 'string' ? existingData.fullName : displayName,
    email: typeof existingData.email === 'string' ? existingData.email : email,
    role: isAdmin ? 'admin' : 'user',
    createdAt: timestampToIso(existingData.createdAt),
    savedSchemeIds: saved,
    lastProfileQuery:
      typeof existingData.lastProfileQuery === 'string' ? existingData.lastProfileQuery : '',
  };
}

export async function ensureCloudUserProfile(
  fbUser: FirebaseUser,
  overrideName?: string,
): Promise<AuthUser> {
  const existingPromise = pendingProfiles.get(fbUser.uid);
  if (existingPromise) {
    return existingPromise;
  }
  const promise = loadOrCreateCloudUserProfile(fbUser, overrideName).finally(() => {
    pendingProfiles.delete(fbUser.uid);
  });
  pendingProfiles.set(fbUser.uid, promise);
  return promise;
}

export function isPasswordLoginDisabledError(error: unknown): boolean {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code)
      : '';
  const msg = error instanceof Error ? error.message : String(error ?? '');
  return (
    code === 'auth/operation-not-allowed' ||
    msg.includes('PASSWORD_LOGIN_DISABLED') ||
    msg.includes('OPERATION_NOT_ALLOWED')
  );
}

function extractFirestoreErrorMessage(rawMessage: string): string | null {
  try {
    const parsed = JSON.parse(rawMessage) as { error?: string; operationType?: string; path?: string };
    if (parsed && typeof parsed.error === 'string') {
      const detail = parsed.error.replace(/^FirebaseError:\s*/i, '').trim();
      return `Signed in with Google, but could not load your profile: ${detail}`;
    }
  } catch {
    // Not JSON
  }
  return null;
}

export function formatFirebaseAuthError(error: unknown): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code)
      : '';
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Invalid email address or password.';
    case 'auth/email-already-in-use':
      return 'An account with this email already exists.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/weak-password':
      return 'Password must be at least 8 characters.';
    case 'auth/operation-not-allowed':
      return 'This sign-in method is not enabled yet in Firebase Console. Please enable it under Authentication → Sign-in method.';
    case 'auth/popup-closed-by-user':
      return 'Sign-in window was closed before completing. Click Continue with Google to try again.';
    case 'auth/cancelled-popup-request':
      return 'A previous sign-in window was cancelled. Click Continue with Google once to try again.';
    case 'auth/popup-blocked':
      return 'Pop-up was blocked by your browser. Allow pop-ups for this site or open the app in a new tab to sign in with Google.';
    case 'auth/unauthorized-domain': {
      const host = typeof window !== 'undefined' ? window.location.hostname : 'this domain';
      return `This domain (${host}) is not authorized in Firebase Authentication. Add it under Authentication → Settings → Authorized domains.`;
    }
    case 'auth/account-exists-with-different-credential':
      return 'An account with this email already exists using a different sign-in method.';
    case 'auth/network-request-failed':
      return 'Network error while contacting Google. Please check your internet connection and try again.';
    case 'auth/user-disabled':
      return 'This account has been disabled. Please contact the administrator.';
    case 'auth/web-storage-unsupported':
    case 'auth/operation-not-supported-in-this-environment':
      return 'Your browser blocked sign-in storage inside this preview window. Open the app in a new tab to sign in with Google.';
    case 'auth/internal-error':
      return 'Google Sign-In hit a temporary error. Disable pop-up blockers or open the app in a new tab and try again.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a moment and try again.';
    default: {
      if (error instanceof Error) {
        const fsMessage = extractFirestoreErrorMessage(error.message);
        if (fsMessage) return fsMessage;
        return error.message;
      }
      return 'Something went wrong. Please try again.';
    }
  }
}

export async function signInWithGoogleCloud(): Promise<AuthUser> {
  try {
    const credential = await signInWithPopup(auth, googleProvider);
    return await ensureCloudUserProfile(credential.user);
  } catch (error) {
    const code =
      typeof error === 'object' && error !== null && 'code' in error
        ? String((error as { code?: unknown }).code)
        : 'unknown';
    if (
      code !== 'auth/popup-blocked' &&
      code !== 'auth/popup-closed-by-user' &&
      code !== 'auth/cancelled-popup-request'
    ) {
      console.error('Google Sign-In error:', code, error);
    }
    throw error;
  }
}

export async function loginWithEmailCloud(email: string, password: string): Promise<AuthUser> {
  const normalized = email.trim().toLowerCase();
  try {
    const credential = await signInWithEmailAndPassword(auth, normalized, password);
    return await ensureCloudUserProfile(credential.user);
  } catch (err) {
    if (isPasswordLoginDisabledError(err)) {
      return loginAccount({ email: normalized, password });
    }
    throw err;
  }
}

export async function signupWithEmailCloud(
  fullName: string,
  email: string,
  password: string,
  confirmPassword?: string,
): Promise<AuthUser> {
  const normalized = email.trim().toLowerCase();
  try {
    const credential = await createUserWithEmailAndPassword(auth, normalized, password);
    try {
      await updateProfile(credential.user, { displayName: fullName.trim().slice(0, 100) });
    } catch {
      // Non-fatal; Firestore profile stores fullName explicitly
    }
    return await ensureCloudUserProfile(credential.user, fullName.trim());
  } catch (err) {
    if (isPasswordLoginDisabledError(err)) {
      return signupAccount({
        fullName: fullName.trim(),
        email: normalized,
        password,
        confirmPassword: confirmPassword ?? password,
      });
    }
    throw err;
  }
}

export async function sendResetEmailCloud(email: string): Promise<{
  mode: 'firebase' | 'code';
  message: string;
  resetCode?: string;
}> {
  const normalized = email.trim().toLowerCase();
  try {
    await sendPasswordResetEmail(auth, normalized);
    return {
      mode: 'firebase',
      message:
        'If an account exists for that email, a password reset link has been sent to your inbox.',
    };
  } catch (err) {
    if (isPasswordLoginDisabledError(err)) {
      const res = await requestPasswordReset(normalized);
      return {
        mode: 'code',
        message: res.message,
        resetCode: res.resetCode,
      };
    }
    throw err;
  }
}

export async function confirmResetPasswordCloud(payload: {
  email: string;
  code: string;
  password: string;
  confirmPassword: string;
}): Promise<{ ok: boolean; message: string }> {
  return resetPassword({
    email: payload.email.trim().toLowerCase(),
    code: payload.code.trim(),
    password: payload.password,
    confirmPassword: payload.confirmPassword,
  });
}

export function formatAuthError(error: unknown): string {
  if (error instanceof ApiError) {
    return error.message;
  }
  return formatFirebaseAuthError(error);
}

export async function logoutCloud(): Promise<void> {
  await signOut(auth);
}

export async function toggleCloudSavedScheme(
  uid: string,
  currentIds: string[],
  schemeId: string,
): Promise<string[]> {
  const userPath = `users/${uid}`;
  const exists = currentIds.includes(schemeId);
  const nextIds = (exists ? currentIds.filter((id) => id !== schemeId) : [...currentIds, schemeId]).slice(
    0,
    100,
  );
  try {
    await updateDoc(doc(db, 'users', uid), {
      savedSchemeIds: nextIds,
      updatedAt: serverTimestamp(),
    });
    return nextIds;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, userPath);
  }
}

export async function saveCloudLastProfileQuery(uid: string, profileQuery: string): Promise<void> {
  const userPath = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      lastProfileQuery: profileQuery.slice(0, 500),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, userPath);
  }
}

export async function submitCloudFeedback(payload: {
  name: string;
  email: string;
  category: FeedbackCategory;
  rating: number;
  message: string;
}): Promise<void> {
  const path = 'feedback';
  const uid = auth.currentUser?.uid ?? null;
  const fallbackName = auth.currentUser?.displayName || 'Anonymous';
  const fallbackEmail = auth.currentUser?.email || '';
  const docData = {
    userId: uid,
    name: payload.name.trim().slice(0, 120) || fallbackName.slice(0, 120) || 'Anonymous',
    email: (payload.email.trim() || fallbackEmail).toLowerCase().slice(0, 254),
    category: VALID_FEEDBACK_CATEGORIES.has(payload.category) ? payload.category : 'General',
    rating: Math.max(1, Math.min(5, Math.round(payload.rating))),
    message: payload.message.trim().slice(0, 1500),
    status: 'new' as FeedbackStatus,
    adminNote: '',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await addDoc(collection(db, path), docData);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

function docToScheme(id: string, data: Record<string, unknown>): Scheme {
  return {
    id,
    name: String(data.name ?? ''),
    ministry: String(data.ministry ?? ''),
    category: (VALID_SCHEME_CATEGORIES.has(data.category as SchemeCategory)
      ? data.category
      : 'Welfare') as SchemeCategory,
    level: data.level === 'State' ? 'State' : 'Central',
    award: String(data.award ?? ''),
    summary: String(data.summary ?? ''),
    link: String(data.link ?? 'https://myscheme.gov.in'),
    featured: Boolean(data.featured),
    documents: Array.isArray(data.documents)
      ? data.documents.filter((d): d is string => typeof d === 'string')
      : [],
    steps: Array.isArray(data.steps)
      ? data.steps.filter((s): s is string => typeof s === 'string')
      : [],
    eligibility:
      typeof data.eligibility === 'object' && data.eligibility !== null
        ? (data.eligibility as Scheme['eligibility'])
        : {},
  };
}

export async function fetchCloudSchemes(): Promise<Scheme[]> {
  let hiddenIds = new Set<string>();
  try {
    const cfgSnap = await getDoc(doc(db, 'app_config', 'catalog'));
    if (cfgSnap.exists()) {
      const data = cfgSnap.data();
      if (Array.isArray(data.hiddenSchemeIds)) {
        hiddenIds = new Set(
          data.hiddenSchemeIds.filter((id: unknown): id is string => typeof id === 'string'),
        );
      }
    }
  } catch (error) {
    console.warn('Could not load catalog config:', error);
  }

  let customSchemes: Scheme[] = [];
  try {
    const snap = await getDocs(query(collection(db, 'schemes'), limit(200)));
    customSchemes = snap.docs.map((d) => docToScheme(d.id, d.data() as Record<string, unknown>));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'schemes');
  }

  const customIds = new Set(customSchemes.map((s) => s.id));
  const defaults = DEFAULT_SCHEMES.filter((s) => !hiddenIds.has(s.id) && !customIds.has(s.id));
  return [...customSchemes, ...defaults];
}

function pickFirstString(data: Record<string, unknown>, keys: string[], fallback = ''): string {
  for (const key of keys) {
    const val = data[key];
    if (typeof val === 'string' && val.trim() !== '') {
      return val;
    }
  }
  return fallback;
}

function mapDocToFeedback(id: string, data: Record<string, unknown>): AdminFeedbackItem {
  const catRaw = pickFirstString(data, ['category'], 'General');
  const cat = VALID_FEEDBACK_CATEGORIES.has(catRaw as FeedbackCategory)
    ? (catRaw as FeedbackCategory)
    : 'General';
  const statusRaw = pickFirstString(data, ['status'], 'new');
  const status = VALID_FEEDBACK_STATUSES.has(statusRaw as FeedbackStatus)
    ? (statusRaw as FeedbackStatus)
    : 'new';
  const ratingNum = Number(data.rating);
  const rating = Number.isFinite(ratingNum)
    ? Math.max(1, Math.min(5, Math.round(ratingNum)))
    : 5;

  return {
    id,
    userId: typeof data.userId === 'string' ? data.userId : null,
    name: pickFirstString(data, ['name', 'fullName', 'userName', 'displayName'], 'Anonymous'),
    email: pickFirstString(data, ['email', 'userEmail'], ''),
    category: cat,
    rating,
    message: pickFirstString(data, ['message', 'feedback', 'comment', 'text', 'body'], ''),
    status,
    adminNote: typeof data.adminNote === 'string' ? data.adminNote : '',
    createdAt: timestampToIso(data.createdAt),
    updatedAt: timestampToIso(data.updatedAt),
  };
}

export async function fetchCloudAdminOverview(): Promise<AdminOverview> {
  let usersDocs: AdminUserItem[] = [];
  let adminUids = new Set<string>();
  let feedbackItems: AdminFeedbackItem[] = [];
  let schemes: Scheme[] = DEFAULT_SCHEMES;

  try {
    // Query without orderBy so older/imported documents missing createdAt are never silently excluded
    const [usersSnap, adminsSnap, feedbackSnap, loadedSchemes] = await Promise.all([
      getDocs(query(collection(db, 'users'), limit(500))),
      getDocs(query(collection(db, 'admins'), limit(100))),
      getDocs(query(collection(db, 'feedback'), limit(500))),
      fetchCloudSchemes(),
    ]);

    adminUids = new Set(adminsSnap.docs.map((d) => d.id));
    schemes = loadedSchemes;

    usersDocs = usersSnap.docs
      .map((d) => {
        const data = d.data() as Record<string, unknown>;
        const email = pickFirstString(data, ['email', 'userEmail'], '').toLowerCase();
        const isRoleAdmin =
          adminUids.has(d.id) || BOOTSTRAPPED_ADMIN_EMAILS.has(email);
        const savedList = Array.isArray(data.savedSchemeIds) ? data.savedSchemeIds : [];
        return {
          id: d.id,
          fullName: pickFirstString(data, ['fullName', 'name', 'displayName'], 'User'),
          email,
          role: (isRoleAdmin ? 'admin' : 'user') as 'admin' | 'user',
          createdAt: timestampToIso(data.createdAt),
          savedCount: savedList.length,
        };
      })
      .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));

    feedbackItems = feedbackSnap.docs
      .map((d) => mapDocToFeedback(d.id, d.data() as Record<string, unknown>))
      .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'admin_overview');
  }

  const totalFeedback = feedbackItems.length;
  const openFeedback = feedbackItems.filter((item) => item.status !== 'resolved').length;
  const avgRating =
    totalFeedback > 0
      ? Math.round(
          (feedbackItems.reduce((sum, item) => sum + item.rating, 0) / totalFeedback) * 10,
        ) / 10
      : 0;

  return {
    stats: {
      totalUsers: usersDocs.length,
      totalSchemes: schemes.length,
      totalFeedback,
      openFeedback,
      avgRating,
    },
    users: usersDocs,
    feedback: feedbackItems,
    schemes,
  };
}

export async function updateCloudFeedback(
  id: string,
  payload: { status?: FeedbackStatus; adminNote?: string },
): Promise<AdminFeedbackItem> {
  const path = `feedback/${id}`;
  const ref = doc(db, 'feedback', id);
  const updates: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };
  if (payload.status && VALID_FEEDBACK_STATUSES.has(payload.status)) {
    updates.status = payload.status;
  }
  if (typeof payload.adminNote === 'string') {
    updates.adminNote = payload.adminNote.trim().slice(0, 500);
  }
  try {
    await updateDoc(ref, updates);
    const snap = await getDoc(ref);
    const data = snap.data() as Record<string, unknown>;
    return mapDocToFeedback(snap.id, data);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteCloudFeedback(id: string): Promise<void> {
  const path = `feedback/${id}`;
  try {
    await deleteDoc(doc(db, 'feedback', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function setCloudUserAdminRole(
  targetUser: AdminUserItem,
  nextRole: 'user' | 'admin',
): Promise<'user' | 'admin'> {
  const path = `admins/${targetUser.id}`;
  const ref = doc(db, 'admins', targetUser.id);

  if (nextRole === 'user' && BOOTSTRAPPED_ADMIN_EMAILS.has(targetUser.email.toLowerCase())) {
    throw new Error('This primary administrator account cannot be removed.');
  }

  try {
    if (nextRole === 'admin') {
      await setDoc(ref, {
        uid: targetUser.id,
        email: targetUser.email.toLowerCase(),
        createdAt: serverTimestamp(),
      });
    } else {
      await deleteDoc(ref);
    }
    return nextRole;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function createCloudScheme(payload: {
  name: string;
  ministry: string;
  category: string;
  level: 'Central' | 'State';
  award: string;
  summary: string;
  link: string;
  max_income?: string;
  min_age?: string;
}): Promise<Scheme> {
  const slug = sanitizeId(
    payload.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 60) +
      '-' +
      Date.now().toString(36),
  );

  const eligibility: Scheme['eligibility'] = {};
  if (payload.max_income?.trim()) {
    const val = Number(payload.max_income);
    if (Number.isFinite(val) && val >= 0) eligibility.max_income = val;
  }
  if (payload.min_age?.trim()) {
    const val = Number(payload.min_age);
    if (Number.isInteger(val) && val > 0) eligibility.min_age = val;
  }

  const category = (VALID_SCHEME_CATEGORIES.has(payload.category as SchemeCategory)
    ? payload.category
    : 'Welfare') as SchemeCategory;

  const docData = {
    id: slug,
    name: payload.name.trim().slice(0, 200),
    ministry: payload.ministry.trim().slice(0, 200),
    category,
    level: payload.level,
    award: payload.award.trim().slice(0, 200),
    summary: payload.summary.trim().slice(0, 1000),
    link: payload.link.trim().slice(0, 500),
    featured: false,
    documents: ['Aadhaar card', 'Relevant supporting certificates'],
    steps: ['Visit the official portal and complete your application.'],
    eligibility,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'schemes', slug), docData);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `schemes/${slug}`);
  }

  return docToScheme(slug, docData);
}

export async function deleteCloudScheme(id: string): Promise<void> {
  const isDefault = DEFAULT_SCHEMES.some((s) => s.id === id);
  try {
    if (isDefault) {
      const cfgRef = doc(db, 'app_config', 'catalog');
      const snap = await getDoc(cfgRef);
      if (snap.exists()) {
        await updateDoc(cfgRef, {
          hiddenSchemeIds: arrayUnion(id),
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(cfgRef, {
          hiddenSchemeIds: [id],
          updatedAt: serverTimestamp(),
        });
      }
    }
    await deleteDoc(doc(db, 'schemes', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `schemes/${id}`);
  }
}

export interface BackupPayload {
  exportedAt: string;
  users: AdminUserItem[];
  feedback: AdminFeedbackItem[];
  schemes: Scheme[];
}

export async function exportCloudBackup(): Promise<BackupPayload> {
  const overview = await fetchCloudAdminOverview();
  return {
    exportedAt: new Date().toISOString(),
    users: overview.users,
    feedback: overview.feedback,
    schemes: overview.schemes,
  };
}

export async function importCloudBackup(rawJson: string): Promise<{
  importedFeedback: number;
  importedSchemes: number;
  skippedFeedback: number;
}> {
  const parsed = JSON.parse(rawJson) as {
    feedback?: Array<Record<string, unknown>>;
    schemes?: Array<Record<string, unknown>>;
  };

  const existingFeedbackSnap = await getDocs(query(collection(db, 'feedback'), limit(500)));
  const existingKeys = new Set(
    existingFeedbackSnap.docs.map((d) => {
      const x = d.data();
      return `${String(x.email || '').toLowerCase()}|${String(x.message || '').trim()}`;
    }),
  );

  let importedFeedback = 0;
  let skippedFeedback = 0;

  if (Array.isArray(parsed.feedback)) {
    for (const item of parsed.feedback.slice(0, 200)) {
      const message = String(item.message ?? '').trim().slice(0, 1500);
      if (message.length < 10) {
        skippedFeedback += 1;
        continue;
      }
      const email = String(item.email ?? '').trim().toLowerCase().slice(0, 254);
      const dedupeKey = `${email}|${message}`;
      if (existingKeys.has(dedupeKey)) {
        skippedFeedback += 1;
        continue;
      }
      const ratingNum = Number(item.rating);
      const rating =
        Number.isFinite(ratingNum) ? Math.max(1, Math.min(5, Math.round(ratingNum))) : 5;
      const category = VALID_FEEDBACK_CATEGORIES.has(item.category as FeedbackCategory)
        ? (item.category as FeedbackCategory)
        : 'General';
      const status = VALID_FEEDBACK_STATUSES.has(item.status as FeedbackStatus)
        ? (item.status as FeedbackStatus)
        : 'new';

      const docData = {
        userId: typeof item.userId === 'string' && item.userId.length <= 128 ? item.userId : null,
        name: String(item.name ?? 'Anonymous').trim().slice(0, 120) || 'Anonymous',
        email,
        category,
        rating,
        message,
        status,
        adminNote: String(item.adminNote ?? '').trim().slice(0, 500),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      await addDoc(collection(db, 'feedback'), docData);
      existingKeys.add(dedupeKey);
      importedFeedback += 1;
    }
  }

  let importedSchemes = 0;
  const defaultIds = new Set(DEFAULT_SCHEMES.map((s) => s.id));
  if (Array.isArray(parsed.schemes)) {
    for (const item of parsed.schemes.slice(0, 100)) {
      const rawId = String(item.id ?? '');
      if (!rawId || defaultIds.has(rawId)) continue;
      const id = sanitizeId(rawId);
      const link = String(item.link ?? '').trim().slice(0, 500);
      if (!/^https?:\/\/.+/.test(link)) continue;
      const name = String(item.name ?? '').trim().slice(0, 200);
      const ministry = String(item.ministry ?? '').trim().slice(0, 200);
      const award = String(item.award ?? '').trim().slice(0, 200);
      const summary = String(item.summary ?? '').trim().slice(0, 1000);
      if (name.length < 2 || ministry.length < 2 || !award || summary.length < 2) continue;

      await setDoc(doc(db, 'schemes', id), {
        id,
        name,
        ministry,
        category: VALID_SCHEME_CATEGORIES.has(item.category as SchemeCategory)
          ? item.category
          : 'Welfare',
        level: item.level === 'State' ? 'State' : 'Central',
        award,
        summary,
        link,
        featured: Boolean(item.featured),
        documents: Array.isArray(item.documents)
          ? item.documents.filter((d): d is string => typeof d === 'string').slice(0, 20)
          : [],
        steps: Array.isArray(item.steps)
          ? item.steps.filter((s): s is string => typeof s === 'string').slice(0, 20)
          : [],
        eligibility:
          typeof item.eligibility === 'object' && item.eligibility !== null
            ? item.eligibility
            : {},
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      importedSchemes += 1;
    }
  }

  return { importedFeedback, importedSchemes, skippedFeedback };
}
