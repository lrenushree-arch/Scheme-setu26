import { useCallback, useEffect, useState } from 'react';
import { Layout } from './components/Layout';
import {
  fetchCurrentUser,
  logoutAccount,
  toggleSavedSchemeApi,
  type AuthUser,
} from './lib/api';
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

const PROTECTED_PATHS = new Set(['/check', '/results']);

export default function App() {
  const { path, query, navigate } = useRouter();
  const { t } = useI18n();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [authReady, setAuthReady] = useState(false);

  useEffect(() => {
    let active = true;
    fetchCurrentUser()
      .then((current) => {
        if (active) {
          setUser(current);
          setAuthReady(true);
        }
      })
      .catch(() => {
        if (active) {
          setUser(null);
          setAuthReady(true);
        }
      });
    return () => {
      active = false;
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
    try {
      await logoutAccount();
    } catch {
      // Clear local session state even if request fails
    }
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
        const updatedIds = await toggleSavedSchemeApi(id);
        setUser((prev) => (prev ? { ...prev, savedSchemeIds: updatedIds } : prev));
      } catch {
        // Ignore transient failure
      }
    },
    [user, path, query, navigate],
  );

  const handleCompleteCheck = useCallback(
    (nextQuery: string) => {
      setUser((prev) => (prev ? { ...prev, lastProfileQuery: nextQuery } : prev));
      navigate(`/results?${nextQuery}`);
    },
    [navigate],
  );

  const savedIds = user?.savedSchemeIds ?? [];
  const lastProfileQuery = user?.lastProfileQuery ?? '';
  const schemeDetailMatch = path.match(/^\/schemes\/([^/]+)$/);

  let content = (
    <HomePage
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
        query={query}
        savedIds={savedIds}
        onToggleSave={handleToggleSave}
        onNavigate={navigate}
      />
    );
  } else if (schemeDetailMatch) {
    content = (
      <SchemeDetailPage
        schemeId={decodeURIComponent(schemeDetailMatch[1])}
        lastProfileQuery={lastProfileQuery}
        savedIds={savedIds}
        onToggleSave={handleToggleSave}
        onNavigate={navigate}
      />
    );
  } else if (path === '/how-it-works') {
    content = <HowItWorksPage onNavigate={navigate} />;
  }

  return (
    <Layout
      currentPath={path}
      user={user}
      onLogout={handleLogout}
      onNavigate={navigate}
    >
      {content}
    </Layout>
  );
}
