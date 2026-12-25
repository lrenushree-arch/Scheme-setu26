export interface AuthUser {
  id: string;
  fullName: string;
  email: string;
  createdAt: string;
  savedSchemeIds: string[];
  lastProfileQuery: string;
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
