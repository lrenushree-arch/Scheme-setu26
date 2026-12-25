import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ChevronDown, LogOut, Menu, X } from 'lucide-react';
import type { AuthUser } from '../lib/api';

interface LayoutProps {
  currentPath: string;
  user: AuthUser | null;
  onLogout: () => void;
  onNavigate: (to: string) => void;
  children: ReactNode;
}

const NAV_LINKS = [
  { label: 'Home', path: '/' },
  { label: 'Check Eligibility', path: '/check' },
  { label: 'Browse Schemes', path: '/schemes' },
  { label: 'How It Works', path: '/how-it-works' },
] as const;

export function Layout({ currentPath, user, onLogout, onNavigate, children }: LayoutProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const isActive = (linkPath: string) => {
    if (linkPath === '/') return currentPath === '/';
    return currentPath === linkPath || currentPath.startsWith(`${linkPath}/`);
  };

  const firstName = user?.fullName.split(' ')[0] || 'Account';

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F9F8] text-[#0F172A]">
      <header className="sticky top-0 z-40 bg-[#FFFFFF]/95 backdrop-blur-sm border-b border-[#E2E8E4]">
        <div className="mx-auto max-w-6xl px-5 sm:px-8">
          <div className="flex h-16 items-center justify-between gap-8">
            <a
              href="#/"
              onClick={(e) => {
                e.preventDefault();
                setMobileOpen(false);
                onNavigate('/');
              }}
              className="font-display text-lg font-bold tracking-tight text-[#0F172A] whitespace-nowrap shrink-0"
            >
              SchemeSetu
            </a>

            <nav
              aria-label="Primary navigation"
              className="hidden md:flex items-center gap-7 text-sm"
            >
              {NAV_LINKS.map((link) => {
                const active = isActive(link.path);
                return (
                  <a
                    key={link.path}
                    href={`#${link.path}`}
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigate(link.path);
                    }}
                    className={`relative py-1 whitespace-nowrap shrink-0 transition-colors ${
                      active
                        ? 'text-[#0F172A] font-semibold after:absolute after:bottom-0 after:left-0 after:right-0 after:h-[1.5px] after:bg-[#047857]'
                        : 'text-[#475569] hover:text-[#0F172A] font-medium'
                    }`}
                  >
                    {link.label}
                  </a>
                );
              })}
            </nav>

            <div className="flex items-center gap-3 shrink-0">
              {user ? (
                <div className="relative hidden sm:block" ref={menuRef}>
                  <button
                    type="button"
                    aria-expanded={menuOpen}
                    aria-haspopup="menu"
                    onClick={() => setMenuOpen((prev) => !prev)}
                    className="inline-flex items-center gap-2 rounded-lg border border-[#CBD5CE] bg-[#FFFFFF] px-3.5 py-2 text-xs font-semibold text-[#0F172A] hover:bg-[#EFF3F1] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span className="max-w-[120px] truncate">{firstName}</span>
                    <ChevronDown className="h-3.5 w-3.5 text-[#64748B]" aria-hidden="true" />
                  </button>

                  {menuOpen && (
                    <div
                      role="menu"
                      className="absolute right-0 mt-2 w-52 rounded-xl border border-[#E2E8E4] bg-[#FFFFFF] py-1.5 shadow-sm"
                    >
                      <div className="px-3.5 py-2 border-b border-[#EFF3F1]">
                        <p className="text-xs font-semibold text-[#0F172A] truncate">
                          {user.fullName}
                        </p>
                        <p className="text-[11px] text-[#64748B] truncate">{user.email}</p>
                      </div>
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setMenuOpen(false);
                          onNavigate('/check');
                        }}
                        className="w-full px-3.5 py-2 text-left text-xs font-medium text-[#334155] hover:bg-[#F7F9F8] cursor-pointer"
                      >
                        Check eligibility
                      </button>
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setMenuOpen(false);
                          onNavigate('/results');
                        }}
                        className="w-full px-3.5 py-2 text-left text-xs font-medium text-[#334155] hover:bg-[#F7F9F8] cursor-pointer"
                      >
                        My results
                      </button>
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setMenuOpen(false);
                          onLogout();
                        }}
                        className="mt-1 flex w-full items-center gap-2 border-t border-[#EFF3F1] px-3.5 py-2 text-left text-xs font-semibold text-[#B91C1C] hover:bg-[#FEF2F2] cursor-pointer"
                      >
                        <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                        Log out
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    onNavigate('/login');
                  }}
                  className="hidden sm:inline-flex items-center justify-center rounded-lg bg-[#047857] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#065F46] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Log in
                </button>
              )}

              <button
                type="button"
                aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
                aria-expanded={mobileOpen}
                onClick={() => setMobileOpen((prev) => !prev)}
                className="md:hidden inline-flex h-10 w-10 items-center justify-center rounded-lg text-[#0F172A] hover:bg-[#EFF3F1] transition-colors cursor-pointer"
              >
                {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
              </button>
            </div>
          </div>

          {mobileOpen && (
            <nav
              aria-label="Mobile navigation"
              className="md:hidden border-t border-[#E2E8E4] py-3 flex flex-col gap-1"
            >
              {NAV_LINKS.map((link) => {
                const active = isActive(link.path);
                return (
                  <a
                    key={link.path}
                    href={`#${link.path}`}
                    onClick={(e) => {
                      e.preventDefault();
                      setMobileOpen(false);
                      onNavigate(link.path);
                    }}
                    className={`rounded-lg px-3 py-2.5 text-sm transition-colors ${
                      active
                        ? 'bg-[#ECFDF5] font-semibold text-[#065F46]'
                        : 'text-[#475569] hover:bg-[#EFF3F1] hover:text-[#0F172A]'
                    }`}
                  >
                    {link.label}
                  </a>
                );
              })}

              {user ? (
                <div className="mt-2 pt-2 border-t border-[#EFF3F1] space-y-1">
                  <div className="px-3 py-1.5">
                    <p className="text-xs font-semibold text-[#0F172A] truncate">{user.fullName}</p>
                    <p className="text-[11px] text-[#64748B] truncate">{user.email}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileOpen(false);
                      onLogout();
                    }}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-sm font-semibold text-[#B91C1C] hover:bg-[#FEF2F2] cursor-pointer"
                  >
                    <LogOut className="h-4 w-4" aria-hidden="true" />
                    Log out
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    onNavigate('/login');
                  }}
                  className="mt-2 w-full rounded-lg bg-[#047857] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#065F46] transition-colors cursor-pointer"
                >
                  Log in
                </button>
              )}
            </nav>
          )}
        </div>
      </header>

      <main className="flex-1">{children}</main>

      <footer className="border-t border-[#E2E8E4] bg-[#FFFFFF]">
        <div className="mx-auto max-w-6xl px-5 sm:px-8 py-10">
          <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-8">
            <div className="max-w-md">
              <p className="font-display text-base font-bold tracking-tight text-[#0F172A]">
                SchemeSetu
              </p>
              <p className="mt-2 text-sm leading-relaxed text-[#475569]">
                An independent civic guide that helps students, farmers, families, and
                small business owners discover central and state schemes they may qualify for.
              </p>
              <p className="mt-3 text-xs text-[#64748B]">
                Guidance only — always confirm official criteria and deadlines on the
                respective government portal before applying.
              </p>
            </div>

            <div className="flex flex-wrap gap-x-8 gap-y-3 text-sm text-[#475569]">
              {NAV_LINKS.map((link) => (
                <a
                  key={link.path}
                  href={`#${link.path}`}
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate(link.path);
                  }}
                  className="hover:text-[#0F172A] transition-colors whitespace-nowrap"
                >
                  {link.label}
                </a>
              ))}
            </div>
          </div>

          <div className="mt-8 pt-6 border-t border-[#E2E8E4] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs text-[#64748B]">
            <span>SchemeSetu · Independent eligibility helper</span>
            <span>Passwords hashed securely on the server · Sessions expire automatically</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
