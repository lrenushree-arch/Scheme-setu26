import { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Layout } from './components/Layout';
import {
  fetchCurrentUser,
  logoutAccount,
  toggleSavedSchemeApi,
  type AuthUser,
} from './lib/api';
import { auth } from './lib/firebase';
import {
  ensureCloudUserProfile,
  fetchCloudSchemes,
  logoutCloud,
  saveCloudLastProfileQuery,
  toggleCloudSavedScheme,
} from './lib/cloudStore';
import { SCHEMES as DEFAULT_SCHEMES } from './data/schemes';
import type { Scheme } from './types/scheme';
import { useRouter } from './lib/router';
import { useI18n } from './lib/i18n';
import { HomePage } from './pages/HomePage';
import { CheckPage } from './pages/CheckPage';
import { ResultsPage } from './pages/ResultsPage';
import { BrowsePage } from './pages/BrowsePage';
import { SchemeDetailPage } from './pages/SchemeDetailPage';
import { HowItWorksPage } from './pages/HowItWorksPage';
import { LoginPage } from './pages/LoginPage';
import { SignupPage } from './pages/SignupPage';
import { FeedbackPage } from './pages/FeedbackPage';
import { AdminPage } from './pages/AdminPage';

const PROTECTED_PATHS = new Set(['/check', '/results']);

export default function App() {
  const { path, query, navigate } = useRouter();
  const { t } = useI18n();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [schemes, setSchemes] = useState<Scheme[]>(DEFAULT_SCHEMES);

  const refreshSchemes = useCallback(async () => {
    try {
      const live = await fetchCloudSchemes();
      if (Array.isArray(live) && live.length > 0) {
        setSchemes(live);
      }
    } catch {
      // Keep current schemes list if request fails transiently
    }
  }, []);

  useEffect(() => {
    void refreshSchemes();
  }, [refreshSchemes]);

  useEffect(() => {
    let active = true;
    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      if (!active) return;
      if (!fbUser) {
        try {
          const expressUser = await fetchCurrentUser();
          if (active && !auth.currentUser) {
            setUser(expressUser);
            setAuthReady(true);
          }
        } catch {
          if (active && !auth.currentUser) {
            setUser(null);
            setAuthReady(true);
          }
        }
        return;
      }
      try {
        const profile = await ensureCloudUserProfile(fbUser);
        if (active) {
          setUser(profile);
          setAuthReady(true);
        }
      } catch (err) {
        console.warn('Could not load cloud profile:', err);
        if (active) {
          setAuthReady(true);
        }
      }
    });
    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  const redirectParam = new URLSearchParams(query).get('redirect') || '';

  // Protect user-specific pages and keep authenticated users out of /login and /signup
  useEffect(() => {
    if (!authReady) return;
    const isProtected = PROTECTED_PATHS.has(path);
    if (isProtected && !user) {
      const target = query ? `${path}?${query}` : path;
      navigate(`/login?redirect=${encodeURIComponent(target)}`);
      return;
    }
    if ((path === '/login' || path === '/signup') && user) {
      navigate('/');
    }
  }, [authReady, path, query, user, navigate]);

  const handleAuthenticated = useCallback(
    (nextUser: AuthUser, destination: string) => {
      setUser(nextUser);
      navigate(destination || '/');
    },
    [navigate],
  );

  const handleLogout = useCallback(async () => {
    await Promise.allSettled([logoutCloud(), logoutAccount()]);
    setUser(null);
    navigate('/');
  }, [navigate]);

  const handleToggleSave = useCallback(
    async (id: string) => {
      if (!user) {
        const target = query ? `${path}?${query}` : path;
        navigate(`/login?redirect=${encodeURIComponent(target)}`);
        return;
      }
      try {
        const updatedIds = auth.currentUser
          ? await toggleCloudSavedScheme(user.id, user.savedSchemeIds, id)
          : await toggleSavedSchemeApi(id);
        setUser((prev) => (prev ? { ...prev, savedSchemeIds: updatedIds } : prev));
      } catch {
        // Ignore transient failure
      }
    },
    [user, path, query, navigate],
  );

  const handleCompleteCheck = useCallback(
    (nextQuery: string) => {
      setUser((prev) => {
        if (!prev) return prev;
        if (auth.currentUser) {
          void saveCloudLastProfileQuery(prev.id, nextQuery).catch(() => {});
        }
        return { ...prev, lastProfileQuery: nextQuery };
      });
      navigate(`/results?${nextQuery}`);
    },
    [navigate],
  );

  const savedIds = user?.savedSchemeIds ?? [];
  const lastProfileQuery = user?.lastProfileQuery ?? '';
  const schemeDetailMatch = path.match(/^\/schemes\/([^/]+)$/);

  let content = (
    <HomePage
      schemes={schemes}
      savedIds={savedIds}
      onToggleSave={handleToggleSave}
      onNavigate={navigate}
    />
  );

  if (!authReady && (PROTECTED_PATHS.has(path) || path === '/login' || path === '/signup')) {
    content = (
      <div className="mx-auto max-w-md px-5 py-24 text-center text-sm text-[#475569]">
        {t('checkingSession')}
      </div>
    );
  } else if (path === '/login') {
    content = (
      <LoginPage
        redirectTo={redirectParam || undefined}
        onAuthenticated={handleAuthenticated}
        onNavigate={navigate}
      />
    );
  } else if (path === '/signup') {
    content = (
      <SignupPage
        redirectTo={redirectParam || undefined}
        onAuthenticated={handleAuthenticated}
        onNavigate={navigate}
      />
    );
  } else if (path === '/check') {
    content = user ? (
      <CheckPage
        initialQuery={query || lastProfileQuery}
        onComplete={handleCompleteCheck}
      />
    ) : (
      <LoginPage
        redirectTo={query ? `/check?${query}` : '/check'}
        onAuthenticated={handleAuthenticated}
        onNavigate={navigate}
      />
    );
  } else if (path === '/results') {
    const activeQuery = query || lastProfileQuery;
    content = user ? (
      <ResultsPage
        schemes={schemes}
        query={activeQuery}
        savedIds={savedIds}
        onToggleSave={handleToggleSave}
        onNavigate={navigate}
      />
    ) : (
      <LoginPage
        redirectTo={query ? `/results?${query}` : '/results'}
        onAuthenticated={handleAuthenticated}
        onNavigate={navigate}
      />
    );
  } else if (path === '/schemes') {
    content = (
      <BrowsePage
        schemes={schemes}
        query={query}
        savedIds={savedIds}
        onToggleSave={handleToggleSave}
        onNavigate={navigate}
      />
    );
  } else if (schemeDetailMatch) {
    content = (
      <SchemeDetailPage
        schemes={schemes}
        schemeId={decodeURIComponent(schemeDetailMatch[1])}
        lastProfileQuery={lastProfileQuery}
        savedIds={savedIds}
        onToggleSave={handleToggleSave}
        onNavigate={navigate}
      />
    );
  } else if (path === '/how-it-works') {
    content = <HowItWorksPage onNavigate={navigate} />;
  } else if (path === '/feedback') {
    content = <FeedbackPage user={user} onNavigate={navigate} />;
  } else if (path === '/admin') {
    content = (
      <AdminPage
        currentUser={user}
        onAuthenticated={(adminUser) => setUser(adminUser)}
        onSchemesChanged={() => {
          void refreshSchemes();
        }}
        onNavigate={navigate}
      />
    );
  }

  return (
    <ErrorBoundary>
      <Layout
        currentPath={path}
        user={user}
        onLogout={handleLogout}
        onNavigate={navigate}
      >
        {content}
      </Layout>
    </ErrorBoundary>
  );
}
