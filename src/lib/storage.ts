const SAVED_SCHEMES_KEY = 'schemesetu_saved_ids';
const LAST_PROFILE_QUERY_KEY = 'schemesetu_last_profile';

export function loadSavedSchemeIds(): string[] {
  try {
    const raw = window.localStorage.getItem(SAVED_SCHEMES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === 'string') : [];
  } catch {
    return [];
  }
}

export function saveSchemeIds(ids: string[]): void {
  try {
    window.localStorage.setItem(SAVED_SCHEMES_KEY, JSON.stringify(ids));
  } catch {
    // Ignore storage quota / privacy mode failures
  }
}

export function loadLastProfileQuery(): string {
  try {
    return window.localStorage.getItem(LAST_PROFILE_QUERY_KEY) || '';
  } catch {
    return '';
  }
}

export function saveLastProfileQuery(query: string): void {
  try {
    if (query) {
      window.localStorage.setItem(LAST_PROFILE_QUERY_KEY, query);
    } else {
      window.localStorage.removeItem(LAST_PROFILE_QUERY_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}
