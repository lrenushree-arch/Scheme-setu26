import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ChevronDown, Globe, LogOut, Menu, X } from 'lucide-react';
import type { AuthUser } from '../lib/api';
import { LANGUAGE_OPTIONS, useI18n, type Language } from '../lib/i18n';

interface LayoutProps {
  currentPath: string;
  user: AuthUser | null;
  onLogout: () => void;
  onNavigate: (to: string) => void;
  children: ReactNode;
}

export function Layout({ currentPath, user, onLogout, onNavigate, children }: LayoutProps) {
  const { lang, setLang, t } = useI18n();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  const navLinks = [
    { label: t('navHome'), path: '/' },
    { label: t('navCheck'), path: '/check' },
    { label: t('navBrowse'), path: '/schemes' },
    { label: t('navFeedback'), path: '/feedback' },
    { label: t('navHowItWorks'), path: '/how-it-works' },
  ] as const;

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

  const firstName = user?.fullName.split(' ')[0] || t('navAccount');

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F9F8] text-[#0F172A]">
      <header className="sticky top-0 z-40 bg-[#FFFFFF]/95 backdrop-blur-sm border-b border-[#E2E8E4]">
        <div className="mx-auto max-w-6xl px-5 sm:px-8">
          <div className="flex h-16 items-center justify-between gap-6">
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
              className="hidden md:flex items-center gap-6 text-sm"
            >
              {navLinks.map((link) => {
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

            <div className="flex items-center gap-2.5 shrink-0">
              <div className="relative flex items-center">
                <Globe
                  className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-[#64748B]"
                  aria-hidden="true"
                />
                <select
                  value={lang}
                  onChange={(e) => setLang(e.target.value as Language)}
                  aria-label={t('navLanguage')}
                  className="rounded-lg border border-[#CBD5CE] bg-[#FFFFFF] pl-8 pr-6 py-2 text-xs font-medium text-[#0F172A] hover:bg-[#EFF3F1] focus:border-[#047857] focus:outline-none cursor-pointer whitespace-nowrap shrink-0"
                >
                  {LANGUAGE_OPTIONS.map((opt) => (
                    <option key={opt.code} value={opt.code}>
                      {opt.nativeLabel}
                    </option>
                  ))}
                </select>
              </div>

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
                        {t('navCheck')}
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
                        {t('navMyResults')}
                      </button>
                      {user.role === 'admin' && (
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setMenuOpen(false);
                            onNavigate('/admin');
                          }}
                          className="w-full px-3.5 py-2 text-left text-xs font-semibold text-[#047857] hover:bg-[#ECFDF5] cursor-pointer"
                        >
                          {t('navAdmin')}
                        </button>
                      )}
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
                        {t('navLogout')}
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
                  {t('navLogin')}
                </button>
              )}

              <button
                type="button"
                aria-label={mobileOpen ? t('closeMenu') : t('openMenu')}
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
              {navLinks.map((link) => {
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
                  {user.role === 'admin' && (
                    <button
                      type="button"
                      onClick={() => {
                        setMobileOpen(false);
                        onNavigate('/admin');
                      }}
                      className="flex w-full items-center rounded-lg px-3 py-2.5 text-sm font-semibold text-[#047857] hover:bg-[#ECFDF5] cursor-pointer"
                    >
                      {t('navAdmin')}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setMobileOpen(false);
                      onLogout();
                    }}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-sm font-semibold text-[#B91C1C] hover:bg-[#FEF2F2] cursor-pointer"
                  >
                    <LogOut className="h-4 w-4" aria-hidden="true" />
                    {t('navLogout')}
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
                  {t('navLogin')}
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
                {t('footerTagline')}
              </p>
              <p className="mt-3 text-xs text-[#64748B]">{t('footerDisclaimer')}</p>
            </div>

            <div className="flex flex-col gap-4 md:items-end">
              <div className="flex flex-wrap gap-x-8 gap-y-3 text-sm text-[#475569]">
                {navLinks.map((link) => (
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
                <a
                  href="#/admin"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('/admin');
                  }}
                  className="hover:text-[#0F172A] transition-colors whitespace-nowrap"
                >
                  {t('navAdmin')}
                </a>
              </div>

              <div className="flex items-center gap-2 text-xs text-[#64748B]">
                <label htmlFor="footer-lang-select">{t('navLanguage')}:</label>
                <select
                  id="footer-lang-select"
                  value={lang}
                  onChange={(e) => setLang(e.target.value as Language)}
                  className="rounded-md border border-[#CBD5CE] bg-[#FFFFFF] px-2.5 py-1 text-xs font-medium text-[#0F172A] focus:border-[#047857] focus:outline-none cursor-pointer"
                >
                  {LANGUAGE_OPTIONS.map((opt) => (
                    <option key={opt.code} value={opt.code}>
                      {opt.nativeLabel}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div className="mt-8 pt-6 border-t border-[#E2E8E4] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs text-[#64748B]">
            <span>{t('footerLeft')}</span>
            <span>{t('footerRight')}</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
