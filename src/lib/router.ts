import { useCallback, useEffect, useState } from 'react';

export interface RouteState {
  path: string;
  query: string;
}

function parseHash(): RouteState {
  const raw = window.location.hash.replace(/^#/, '');
  if (!raw || raw === '/') {
    return { path: '/', query: '' };
  }
  const qIndex = raw.indexOf('?');
  if (qIndex === -1) {
    return { path: raw.startsWith('/') ? raw : `/${raw}`, query: '' };
  }
  const pathPart = raw.slice(0, qIndex);
  const queryPart = raw.slice(qIndex + 1);
  return {
    path: pathPart.startsWith('/') ? pathPart : `/${pathPart}`,
    query: queryPart,
  };
}

export function navigate(to: string): void {
  const target = to.startsWith('/') ? `#${to}` : `#/${to}`;
  if (window.location.hash !== target) {
    window.location.hash = target;
  } else {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
}

export function useRouter() {
  const [route, setRoute] = useState<RouteState>(() => parseHash());

  useEffect(() => {
    const onHashChange = () => {
      setRoute(parseHash());
      window.scrollTo({ top: 0, behavior: 'instant' });
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const go = useCallback((to: string) => navigate(to), []);

  return {
    path: route.path,
    query: route.query,
    navigate: go,
  };
}
