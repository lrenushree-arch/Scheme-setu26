import type { Scheme } from '../types/scheme';

export interface AuthUser {
  id: string;
  fullName: string;
  email: string;
  role: 'user' | 'admin';
  createdAt: string;
  savedSchemeIds: string[];
  lastProfileQuery: string;
}

export type FeedbackCategory = 'General' | 'Scheme Info' | 'Bug Report' | 'Feature Request';
export type FeedbackStatus = 'new' | 'reviewed' | 'resolved';

export interface AdminFeedbackItem {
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

export interface AdminUserItem {
  id: string;
  fullName: string;
  email: string;
  role: 'user' | 'admin';
  createdAt: string;
  savedCount: number;
}

export interface AdminOverview {
  stats: {
    totalUsers: number;
    totalSchemes: number;
    totalFeedback: number;
    openFeedback: number;
    avgRating: number;
  };
  users: AdminUserItem[];
  feedback: AdminFeedbackItem[];
  schemes: Scheme[];
}

export interface AdminStatus {
  envConfigured: boolean;
  needsBootstrap: boolean;
  isAdmin: boolean;
  user: AuthUser | null;
}

export interface ApiErrorPayload {
  error?: string;
  fieldErrors?: Record<string, string>;
}

export class ApiError extends Error {
  status: number;
  fieldErrors: Record<string, string>;

  constructor(status: number, message: string, fieldErrors: Record<string, string> = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

async function request<T>(url: string, options: RequestInit = {}): Promise<T> {
  const headers: Record<string, string> = {
    'X-Requested-With': 'SchemeSetu',
    ...(options.headers as Record<string, string> | undefined),
  };

  if (options.body && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }

  const res = await fetch(url, {
    ...options,
    headers,
    credentials: 'include',
  });

  const data = (await res.json().catch(() => ({}))) as T & ApiErrorPayload;

  if (!res.ok) {
    throw new ApiError(
      res.status,
      data.error || 'Something went wrong. Please try again.',
      data.fieldErrors || {},
    );
  }

  return data;
}

export async function fetchSchemesApi(): Promise<Scheme[]> {
  const data = await request<{ schemes: Scheme[] }>('/api/schemes');
  return data.schemes;
}

export async function fetchCurrentUser(): Promise<AuthUser | null> {
  try {
    const data = await request<{ authenticated: boolean; user: AuthUser | null }>('/api/auth/me');
    return data.authenticated ? data.user : null;
  } catch (err) {
    if (err instanceof ApiError && err.status === 401) {
      return null;
    }
    throw err;
  }
}

export async function signupAccount(payload: {
  fullName: string;
  email: string;
  password: string;
  confirmPassword: string;
}): Promise<AuthUser> {
  const data = await request<{ user: AuthUser }>('/api/auth/signup', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return data.user;
}

export async function loginAccount(payload: {
  email: string;
  password: string;
}): Promise<AuthUser> {
  const data = await request<{ user: AuthUser }>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return data.user;
}

export async function logoutAccount(): Promise<void> {
  await request<{ ok: boolean }>('/api/auth/logout', {
    method: 'POST',
  });
}

export async function requestPasswordReset(email: string): Promise<{
  ok: boolean;
  message: string;
  resetCode?: string;
}> {
  return request('/api/auth/forgot-password', {
    method: 'POST',
    body: JSON.stringify({ email }),
  });
}

export async function resetPassword(payload: {
  email: string;
  code: string;
  password: string;
  confirmPassword: string;
}): Promise<{ ok: boolean; message: string }> {
  return request('/api/auth/reset-password', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function toggleSavedSchemeApi(schemeId: string): Promise<string[]> {
  const data = await request<{ savedSchemeIds: string[] }>('/api/user/saved-schemes/toggle', {
    method: 'POST',
    body: JSON.stringify({ schemeId }),
  });
  return data.savedSchemeIds;
}

export async function submitEligibilityCheckApi(payload: {
  age: string;
  gender: string;
  category: string;
  income: string;
  education: string;
  occupation: string;
  state: string;
  special: string[];
}): Promise<{
  ok: boolean;
  query: string;
  matchedCount: number;
  totalCount: number;
}> {
  return request('/api/eligibility/check', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function submitFeedbackApi(payload: {
  name: string;
  email: string;
  category: FeedbackCategory;
  rating: number;
  message: string;
}): Promise<{ ok: boolean }> {
  return request('/api/feedback', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function fetchAdminStatus(): Promise<AdminStatus> {
  return request<AdminStatus>('/api/admin/status');
}

export async function bootstrapAdminAccount(payload: {
  fullName: string;
  email: string;
  password: string;
  confirmPassword: string;
}): Promise<AuthUser> {
  const data = await request<{ user: AuthUser }>('/api/admin/bootstrap', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return data.user;
}

export async function loginAdminAccount(payload: {
  email: string;
  password: string;
}): Promise<AuthUser> {
  const data = await request<{ user: AuthUser }>('/api/admin/login', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return data.user;
}

export async function fetchAdminOverview(): Promise<AdminOverview> {
  return request<AdminOverview>('/api/admin/overview');
}

export async function updateFeedbackStatusApi(
  id: string,
  payload: { status?: FeedbackStatus; adminNote?: string },
): Promise<AdminFeedbackItem> {
  const data = await request<{ feedback: AdminFeedbackItem }>(
    `/api/admin/feedback/${encodeURIComponent(id)}`,
    {
      method: 'PATCH',
      body: JSON.stringify(payload),
    },
  );
  return data.feedback;
}

export async function deleteFeedbackApi(id: string): Promise<void> {
  await request<{ ok: boolean }>(`/api/admin/feedback/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export async function updateUserRoleApi(
  id: string,
  role: 'user' | 'admin',
): Promise<AuthUser> {
  const data = await request<{ user: AuthUser }>(
    `/api/admin/users/${encodeURIComponent(id)}/role`,
    {
      method: 'PATCH',
      body: JSON.stringify({ role }),
    },
  );
  return data.user;
}

export async function createSchemeApi(payload: {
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
  const data = await request<{ scheme: Scheme }>('/api/admin/schemes', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return data.scheme;
}

export async function deleteSchemeApi(id: string): Promise<void> {
  await request<{ ok: boolean }>(`/api/admin/schemes/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}
