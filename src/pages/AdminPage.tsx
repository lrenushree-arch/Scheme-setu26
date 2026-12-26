import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  Download,
  Eye,
  EyeOff,
  Plus,
  RefreshCw,
  Search,
  Star,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  createSchemeApi,
  deleteFeedbackApi,
  deleteSchemeApi,
  fetchAdminOverview,
  updateFeedbackStatusApi,
  updateUserRoleApi,
  type AdminFeedbackItem,
  type AdminOverview,
  type AuthUser,
  type FeedbackStatus,
} from '../lib/api';
import {
  createCloudScheme,
  deleteCloudFeedback,
  deleteCloudScheme,
  exportCloudBackup,
  fetchCloudAdminOverview,
  formatAuthError,
  importCloudBackup,
  loginWithEmailCloud,
  setCloudUserAdminRole,
  signInWithGoogleCloud,
  updateCloudFeedback,
} from '../lib/cloudStore';
import { auth } from '../lib/firebase';
import { useI18n } from '../lib/i18n';
import { SCHEME_CATEGORIES } from '../types/scheme';

interface AdminPageProps {
  currentUser: AuthUser | null;
  onAuthenticated: (user: AuthUser) => void;
  onSchemesChanged: () => void;
  onNavigate: (to: string) => void;
}

type AdminTab = 'overview' | 'feedback' | 'users' | 'schemes';

const SCHEME_CATEGORY_OPTIONS = SCHEME_CATEGORIES.filter((c) => c !== 'All');

function formatShortDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString(undefined, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function isValidHttpUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function AdminPage({
  currentUser,
  onAuthenticated,
  onSchemesChanged,
  onNavigate,
}: AdminPageProps) {
  const { t, tOption } = useI18n();

  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [overviewLoading, setOverviewLoading] = useState(false);
  const [globalError, setGlobalError] = useState('');
  const [backupNotice, setBackupNotice] = useState('');
  const [backupBusy, setBackupBusy] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [tab, setTab] = useState<AdminTab>('overview');

  // Admin login form state
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginShowPw, setLoginShowPw] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [loginSubmitting, setLoginSubmitting] = useState(false);

  // Feedback management state
  const [fbFilter, setFbFilter] = useState<'all' | FeedbackStatus>('all');
  const [fbSearch, setFbSearch] = useState('');
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});
  const [savingNoteId, setSavingNoteId] = useState<string | null>(null);
  const [savedNoteId, setSavedNoteId] = useState<string | null>(null);
  const [confirmDeleteFbId, setConfirmDeleteFbId] = useState<string | null>(null);

  // Users management state
  const [roleBusyId, setRoleBusyId] = useState<string | null>(null);

  // Schemes management state
  const [showAddScheme, setShowAddScheme] = useState(false);
  const [schemeName, setSchemeName] = useState('');
  const [schemeMinistry, setSchemeMinistry] = useState('');
  const [schemeCategory, setSchemeCategory] = useState<string>('Education');
  const [schemeLevel, setSchemeLevel] = useState<'Central' | 'State'>('Central');
  const [schemeAward, setSchemeAward] = useState('');
  const [schemeSummary, setSchemeSummary] = useState('');
  const [schemeLink, setSchemeLink] = useState('');
  const [schemeMaxIncome, setSchemeMaxIncome] = useState('');
  const [schemeMinAge, setSchemeMinAge] = useState('');
  const [schemeErrors, setSchemeErrors] = useState<Record<string, string>>({});
  const [schemeNotice, setSchemeNotice] = useState('');
  const [schemeSubmitting, setSchemeSubmitting] = useState(false);
  const [confirmDeleteSchemeId, setConfirmDeleteSchemeId] = useState<string | null>(null);

  const isAdmin = currentUser?.role === 'admin';

  const loadOverview = useCallback(async () => {
    setOverviewLoading(true);
    setGlobalError('');
    try {
      let data: AdminOverview;
      if (auth.currentUser) {
        const cloudData = await fetchCloudAdminOverview();
        // Best-effort merge of local server records if an Express admin session is also active
        let localData: AdminOverview | null = null;
        try {
          localData = await fetchAdminOverview();
        } catch {
          localData = null;
        }
        if (localData) {
          const seenEmails = new Set(cloudData.users.map((u) => (u.email || '').toLowerCase()));
          const extraUsers = localData.users.filter(
            (u) => !seenEmails.has((u.email || '').toLowerCase()),
          );
          const seenFb = new Set(
            cloudData.feedback.map(
              (f) => `${(f.email || '').toLowerCase()}|${(f.message || '').trim()}`,
            ),
          );
          const extraFeedback = localData.feedback.filter(
            (f) => !seenFb.has(`${(f.email || '').toLowerCase()}|${(f.message || '').trim()}`),
          );
          const users = [...cloudData.users, ...extraUsers];
          const feedback = [...cloudData.feedback, ...extraFeedback].sort(
            (a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt),
          );
          const totalFeedback = feedback.length;
          const openFeedback = feedback.filter((item) => item.status !== 'resolved').length;
          const avgRating =
            totalFeedback > 0
              ? Math.round(
                  (feedback.reduce((sum, item) => sum + item.rating, 0) / totalFeedback) * 10,
                ) / 10
              : 0;
          data = {
            stats: {
              totalUsers: users.length,
              totalSchemes: cloudData.schemes.length,
              totalFeedback,
              openFeedback,
              avgRating,
            },
            users,
            feedback,
            schemes: cloudData.schemes,
          };
        } else {
          data = cloudData;
        }
      } else {
        data = await fetchAdminOverview();
      }
      setOverview(data);
      const nextDrafts: Record<string, string> = {};
      for (const item of data.feedback) {
        nextDrafts[item.id] = item.adminNote || '';
      }
      setNoteDrafts(nextDrafts);
    } catch (err) {
      setGlobalError(err instanceof Error ? err.message : t('adminErrLoad'));
    } finally {
      setOverviewLoading(false);
    }
  }, [t]);

  useEffect(() => {
    if (isAdmin) {
      void loadOverview();
    }
  }, [isAdmin, loadOverview]);

  const handleGoogleAdminLogin = async () => {
    setLoginError('');
    setGlobalError('');
    setLoginSubmitting(true);
    try {
      const nextUser = await signInWithGoogleCloud();
      onAuthenticated(nextUser);
      if (nextUser.role !== 'admin') {
        setLoginError(t('adminNonAdminNotice', { email: nextUser.email }));
      } else {
        await loadOverview();
      }
    } catch (err) {
      const msg = formatAuthError(err);
      if (isAdmin) {
        setGlobalError(msg);
      } else {
        setLoginError(msg);
      }
    } finally {
      setLoginSubmitting(false);
    }
  };

  const handleLoginSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLoginError('');
    if (!loginPassword) {
      setLoginError(t('errPasswordRequired'));
      return;
    }
    setLoginSubmitting(true);
    try {
      const nextUser = await loginWithEmailCloud(loginEmail.trim(), loginPassword);
      onAuthenticated(nextUser);
      setLoginPassword('');
      if (nextUser.role !== 'admin') {
        setLoginError(t('adminNonAdminNotice', { email: nextUser.email }));
      }
    } catch (err) {
      setLoginError(formatAuthError(err));
    } finally {
      setLoginSubmitting(false);
    }
  };

  const handleExportBackup = async () => {
    setBackupBusy(true);
    setGlobalError('');
    setBackupNotice('');
    try {
      let data: {
        exportedAt: string;
        users: AdminOverview['users'];
        feedback: AdminOverview['feedback'];
        schemes: AdminOverview['schemes'];
      };
      if (auth.currentUser) {
        const cloudBackup = await exportCloudBackup();
        let localData: AdminOverview | null = null;
        try {
          localData = await fetchAdminOverview();
        } catch {
          localData = null;
        }
        if (localData) {
          const seenEmails = new Set(cloudBackup.users.map((u) => (u.email || '').toLowerCase()));
          const extraUsers = localData.users.filter(
            (u) => !seenEmails.has((u.email || '').toLowerCase()),
          );
          const seenFb = new Set(
            cloudBackup.feedback.map(
              (f) => `${(f.email || '').toLowerCase()}|${(f.message || '').trim()}`,
            ),
          );
          const extraFeedback = localData.feedback.filter(
            (f) => !seenFb.has(`${(f.email || '').toLowerCase()}|${(f.message || '').trim()}`),
          );
          data = {
            exportedAt: cloudBackup.exportedAt,
            users: [...cloudBackup.users, ...extraUsers],
            feedback: [...cloudBackup.feedback, ...extraFeedback],
            schemes: cloudBackup.schemes,
          };
        } else {
          data = cloudBackup;
        }
      } else {
        data = {
          exportedAt: new Date().toISOString(),
          ...(await fetchAdminOverview()),
        };
      }
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `schemesetu-backup-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      setBackupNotice(
        `Exported ${data.users.length} users, ${data.feedback.length} feedback entries, and ${data.schemes.length} schemes.`,
      );
    } catch (err) {
      setGlobalError(err instanceof Error ? err.message : t('adminErrAction'));
    } finally {
      setBackupBusy(false);
    }
  };

  const handleImportFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (!auth.currentUser) {
      setGlobalError('Please sign in with Google to import backups into Cloud Firestore.');
      return;
    }

    setBackupBusy(true);
    setGlobalError('');
    setBackupNotice('');
    try {
      const text = await file.text();
      const result = await importCloudBackup(text);
      setBackupNotice(
        `Imported ${result.importedFeedback} feedback entries and ${result.importedSchemes} custom schemes${
          result.skippedFeedback > 0 ? ` (${result.skippedFeedback} duplicate or short entries skipped)` : ''
        }.`,
      );
      await loadOverview();
      onSchemesChanged();
    } catch (err) {
      setGlobalError(
        err instanceof Error
          ? `Import failed: ${err.message}`
          : 'Could not parse backup JSON file.',
      );
    } finally {
      setBackupBusy(false);
    }
  };

  const handleFeedbackStatusChange = async (id: string, nextStatus: FeedbackStatus) => {
    setGlobalError('');
    try {
      const updated = auth.currentUser
        ? await updateCloudFeedback(id, { status: nextStatus })
        : await updateFeedbackStatusApi(id, { status: nextStatus });
      setOverview((prev) => {
        if (!prev) return prev;
        const feedback = prev.feedback.map((item) => (item.id === id ? updated : item));
        const openFeedback = feedback.filter((item) => item.status !== 'resolved').length;
        return {
          ...prev,
          feedback,
          stats: { ...prev.stats, openFeedback },
        };
      });
    } catch (err) {
      setGlobalError(err instanceof Error ? err.message : t('adminErrAction'));
    }
  };

  const handleSaveNote = async (id: string) => {
    setSavingNoteId(id);
    setGlobalError('');
    try {
      const noteValue = noteDrafts[id] ?? '';
      const updated = auth.currentUser
        ? await updateCloudFeedback(id, { adminNote: noteValue })
        : await updateFeedbackStatusApi(id, { adminNote: noteValue });
      setOverview((prev) =>
        prev
          ? {
              ...prev,
              feedback: prev.feedback.map((item) => (item.id === id ? updated : item)),
            }
          : prev,
      );
      setSavedNoteId(id);
      window.setTimeout(() => {
        setSavedNoteId((curr) => (curr === id ? null : curr));
      }, 1800);
    } catch (err) {
      setGlobalError(err instanceof Error ? err.message : t('adminErrAction'));
    } finally {
      setSavingNoteId(null);
    }
  };

  const handleDeleteFeedback = async (id: string) => {
    setGlobalError('');
    try {
      if (auth.currentUser) {
        await deleteCloudFeedback(id);
      } else {
        await deleteFeedbackApi(id);
      }
      setConfirmDeleteFbId(null);
      setOverview((prev) => {
        if (!prev) return prev;
        const feedback = prev.feedback.filter((item) => item.id !== id);
        const totalFeedback = feedback.length;
        const openFeedback = feedback.filter((item) => item.status !== 'resolved').length;
        const avgRating =
          totalFeedback > 0
            ? Math.round(
                (feedback.reduce((sum, item) => sum + item.rating, 0) / totalFeedback) * 10,
              ) / 10
            : 0;
        return {
          ...prev,
          feedback,
          stats: { ...prev.stats, totalFeedback, openFeedback, avgRating },
        };
      });
    } catch (err) {
      setGlobalError(err instanceof Error ? err.message : t('adminErrAction'));
    }
  };

  const handleToggleRole = async (userId: string, currentRole: 'user' | 'admin') => {
    const target = overview?.users.find((u) => u.id === userId);
    if (!target) return;
    const nextRole = currentRole === 'admin' ? 'user' : 'admin';
    setRoleBusyId(userId);
    setGlobalError('');
    try {
      const updatedRole = auth.currentUser
        ? await setCloudUserAdminRole(target, nextRole)
        : (await updateUserRoleApi(userId, nextRole)).role;
      setOverview((prev) =>
        prev
          ? {
              ...prev,
              users: prev.users.map((u) =>
                u.id === userId ? { ...u, role: updatedRole } : u,
              ),
            }
          : prev,
      );
      if (currentUser && currentUser.id === userId) {
        onAuthenticated({ ...currentUser, role: updatedRole });
      }
    } catch (err) {
      setGlobalError(err instanceof Error ? err.message : t('adminErrAction'));
    } finally {
      setRoleBusyId(null);
    }
  };

  const handleCreateScheme = async (e: FormEvent) => {
    e.preventDefault();
    setGlobalError('');
    setSchemeNotice('');
    const errs: Record<string, string> = {};
    if (!schemeName.trim()) errs.name = 'Required';
    if (!schemeMinistry.trim()) errs.ministry = 'Required';
    if (!schemeAward.trim()) errs.award = 'Required';
    if (!schemeSummary.trim()) errs.summary = 'Required';
    if (!isValidHttpUrl(schemeLink.trim())) {
      errs.link = 'Enter a valid http:// or https:// URL.';
    }
    if (schemeMaxIncome.trim()) {
      const inc = Number(schemeMaxIncome);
      if (!Number.isFinite(inc) || inc < 0) errs.max_income = t('errIncomeNegative');
    }
    if (schemeMinAge.trim()) {
      const ageNum = Number(schemeMinAge);
      if (!Number.isInteger(ageNum) || ageNum <= 0) errs.min_age = t('errAgeInvalid');
    }
    setSchemeErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setSchemeSubmitting(true);
    try {
      const payload = {
        name: schemeName.trim(),
        ministry: schemeMinistry.trim(),
        category: schemeCategory,
        level: schemeLevel,
        award: schemeAward.trim(),
        summary: schemeSummary.trim(),
        link: schemeLink.trim(),
        max_income: schemeMaxIncome.trim() || undefined,
        min_age: schemeMinAge.trim() || undefined,
      };
      const created = auth.currentUser
        ? await createCloudScheme(payload)
        : await createSchemeApi(payload);
      setOverview((prev) =>
        prev
          ? {
              ...prev,
              schemes: [created, ...prev.schemes],
              stats: { ...prev.stats, totalSchemes: prev.stats.totalSchemes + 1 },
            }
          : prev,
      );
      setSchemeName('');
      setSchemeMinistry('');
      setSchemeAward('');
      setSchemeSummary('');
      setSchemeLink('');
      setSchemeMaxIncome('');
      setSchemeMinAge('');
      setSchemeErrors({});
      setSchemeNotice(t('adminSchemeCreated'));
      setShowAddScheme(false);
      onSchemesChanged();
    } catch (err) {
      setGlobalError(err instanceof Error ? err.message : t('adminErrAction'));
    } finally {
      setSchemeSubmitting(false);
    }
  };

  const handleDeleteScheme = async (id: string) => {
    setGlobalError('');
    try {
      if (auth.currentUser) {
        await deleteCloudScheme(id);
      } else {
        await deleteSchemeApi(id);
      }
      setConfirmDeleteSchemeId(null);
      setOverview((prev) =>
        prev
          ? {
              ...prev,
              schemes: prev.schemes.filter((s) => s.id !== id),
              stats: { ...prev.stats, totalSchemes: Math.max(0, prev.stats.totalSchemes - 1) },
            }
          : prev,
      );
      onSchemesChanged();
    } catch (err) {
      setGlobalError(err instanceof Error ? err.message : t('adminErrAction'));
    }
  };

  const filteredFeedback = useMemo(() => {
    const items: AdminFeedbackItem[] = overview?.feedback ?? [];
    const q = fbSearch.trim().toLowerCase();
    return items.filter((item) => {
      if (fbFilter !== 'all' && item.status !== fbFilter) return false;
      if (!q) return true;
      return (
        (item.message || '').toLowerCase().includes(q) ||
        (item.name || '').toLowerCase().includes(q) ||
        (item.email || '').toLowerCase().includes(q) ||
        (item.category || '').toLowerCase().includes(q)
      );
    });
  }, [overview?.feedback, fbFilter, fbSearch]);

  // Admin sign-in gate
  if (!isAdmin) {
    return (
      <div className="mx-auto max-w-md px-5 sm:px-8 py-14 sm:py-20">
        <div className="rounded-xl border border-[#E2E8E4] bg-[#FFFFFF] p-6 sm:p-8">
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#0F172A]">
            {t('adminLoginTitle')}
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-[#475569]">
            {t('adminLoginSubtitle')}
          </p>

          {currentUser && currentUser.role !== 'admin' && (
            <div className="mt-4 rounded-lg border border-[#E2E8E4] bg-[#F7F9F8] px-3.5 py-2.5 text-xs text-[#475569]">
              {t('adminNonAdminNotice', { email: currentUser.email })}
            </div>
          )}

          <div className="mt-6">
            <button
              type="button"
              disabled={loginSubmitting}
              onClick={() => void handleGoogleAdminLogin()}
              className="w-full inline-flex items-center justify-center gap-2.5 rounded-lg border border-[#CBD5CE] bg-[#FFFFFF] px-4 py-2.5 text-sm font-semibold text-[#0F172A] hover:bg-[#EFF3F1] disabled:opacity-60 transition-colors cursor-pointer"
            >
              <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                />
              </svg>
              {loginSubmitting ? 'Connecting…' : 'Sign in with Google'}
            </button>
            <div className="my-5 flex items-center gap-3 text-xs text-[#64748B]">
              <span className="h-px flex-1 bg-[#E2E8E4]" />
              <span>or</span>
              <span className="h-px flex-1 bg-[#E2E8E4]" />
            </div>
          </div>

          <form noValidate onSubmit={handleLoginSubmit} className="space-y-4">
            {loginError && (
              <div
                role="alert"
                className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-2.5 text-xs font-medium text-[#B91C1C] space-y-1.5"
              >
                <p>{loginError}</p>
                {(loginError.includes('new tab') ||
                  loginError.includes('Pop-up') ||
                  loginError.includes('pop-up')) && (
                  <a
                    href={typeof window !== 'undefined' ? window.location.href : '#/admin'}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-block font-semibold underline text-[#991B1B]"
                  >
                    Open app in a new tab
                  </a>
                )}
              </div>
            )}

            <div>
              <label htmlFor="admin-login-email" className="block text-sm font-medium text-[#0F172A]">
                {t('labelEmail')}
              </label>
              <input
                id="admin-login-email"
                type="email"
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                placeholder={t('placeholderEmail')}
                className="mt-1.5 w-full rounded-lg border border-[#CBD5CE] bg-[#FFFFFF] px-3.5 py-2.5 text-sm text-[#0F172A] focus:border-[#047857] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="admin-login-password"
                className="block text-sm font-medium text-[#0F172A]"
              >
                {t('labelPassword')}
              </label>
              <div className="relative mt-1.5">
                <input
                  id="admin-login-password"
                  type={loginShowPw ? 'text' : 'password'}
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder={t('placeholderPassword')}
                  className="w-full rounded-lg border border-[#CBD5CE] bg-[#FFFFFF] pl-3.5 pr-10 py-2.5 text-sm text-[#0F172A] focus:border-[#047857] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setLoginShowPw((prev) => !prev)}
                  aria-label={loginShowPw ? t('hidePassword') : t('showPassword')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-[#64748B] hover:text-[#0F172A] cursor-pointer"
                >
                  {loginShowPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loginSubmitting}
              className="mt-2 w-full rounded-lg bg-[#047857] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#065F46] disabled:opacity-60 cursor-pointer"
            >
              {loginSubmitting ? t('btnLoggingIn') : t('adminLoginBtn')}
            </button>
          </form>
        </div>
      </div>
    );
  }

  const tabs: Array<{ id: AdminTab; label: string; count?: number }> = [
    { id: 'overview', label: t('adminTabOverview') },
    { id: 'feedback', label: t('adminTabFeedback'), count: overview?.stats.totalFeedback },
    { id: 'users', label: t('adminTabUsers'), count: overview?.stats.totalUsers },
    { id: 'schemes', label: t('adminTabSchemes'), count: overview?.stats.totalSchemes },
  ];

  const statusLabel = (s: FeedbackStatus) => {
    if (s === 'reviewed') return t('adminStatusReviewed');
    if (s === 'resolved') return t('adminStatusResolved');
    return t('adminStatusNew');
  };

  return (
    <div className="mx-auto max-w-6xl px-5 sm:px-8 py-10 sm:py-12">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#0F172A]">
            {t('adminTitle')}
          </h1>
          <p className="mt-1.5 text-sm sm:text-base text-[#475569]">{t('adminSubtitle')}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2 self-start md:self-auto">
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={(e) => void handleImportFile(e)}
            className="hidden"
          />
          <button
            type="button"
            disabled={backupBusy}
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#CBD5CE] bg-[#FFFFFF] px-3.5 py-2 text-xs font-semibold text-[#0F172A] hover:bg-[#EFF3F1] disabled:opacity-60 cursor-pointer whitespace-nowrap"
          >
            <Upload className="h-3.5 w-3.5" aria-hidden="true" />
            Import JSON
          </button>
          <button
            type="button"
            disabled={backupBusy}
            onClick={() => void handleExportBackup()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#CBD5CE] bg-[#FFFFFF] px-3.5 py-2 text-xs font-semibold text-[#0F172A] hover:bg-[#EFF3F1] disabled:opacity-60 cursor-pointer whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Export JSON
          </button>
          <button
            type="button"
            onClick={() => void loadOverview()}
            disabled={overviewLoading}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#CBD5CE] bg-[#FFFFFF] px-3.5 py-2 text-xs font-semibold text-[#0F172A] hover:bg-[#EFF3F1] disabled:opacity-60 cursor-pointer whitespace-nowrap"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${overviewLoading ? 'animate-spin' : ''}`} aria-hidden="true" />
            {t('adminRefresh')}
          </button>
        </div>
      </div>

      {globalError && (
        <div
          role="alert"
          className="mt-6 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-sm text-[#B91C1C]"
        >
          {globalError}
        </div>
      )}

      {backupNotice && (
        <div
          role="status"
          className="mt-6 rounded-lg border border-[#A7F3D0] bg-[#ECFDF5] px-4 py-3 text-xs font-medium text-[#065F46]"
        >
          {backupNotice}
        </div>
      )}

      {/* Tabs */}
      <div className="mt-8 border-b border-[#E2E8E4] flex items-center gap-6 overflow-x-auto">
        {tabs.map((item) => {
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`relative pb-3 text-sm whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                active
                  ? 'text-[#0F172A] font-semibold after:absolute after:bottom-0 after:left-0 after:right-0 after:h-[2px] after:bg-[#047857]'
                  : 'text-[#475569] hover:text-[#0F172A] font-medium'
              }`}
            >
              {item.label}
              {item.count != null && (
                <span className="ml-1.5 text-xs text-[#64748B] tabular-nums">{item.count}</span>
              )}
            </button>
          );
        })}
      </div>

      {/* Overview Tab */}
      {tab === 'overview' && overview && (
        <div className="mt-8 space-y-10">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 border-b border-[#E2E8E4] pb-8">
            <div>
              <p className="text-xs font-medium text-[#64748B]">{t('adminStatUsers')}</p>
              <p className="mt-1.5 font-display text-3xl font-bold text-[#0F172A] tabular-nums">
                {overview.stats.totalUsers}
              </p>
            </div>
            <div>
              <p className="text-xs font-medium text-[#64748B]">{t('adminStatSchemes')}</p>
              <p className="mt-1.5 font-display text-3xl font-bold text-[#0F172A] tabular-nums">
                {overview.stats.totalSchemes}
              </p>
            </div>
            <div>
              <p className="text-xs font-medium text-[#64748B]">{t('adminStatFeedback')}</p>
              <p className="mt-1.5 font-display text-3xl font-bold text-[#0F172A] tabular-nums">
                {overview.stats.totalFeedback}
              </p>
              <p className="mt-1 text-xs text-[#64748B] tabular-nums">
                {t('adminAvgRating')}: {overview.stats.avgRating} {t('adminOutOfFive')}
              </p>
            </div>
            <div>
              <p className="text-xs font-medium text-[#64748B]">{t('adminStatOpen')}</p>
              <p className="mt-1.5 font-display text-3xl font-bold text-[#0F172A] tabular-nums">
                {overview.stats.openFeedback}
              </p>
            </div>
          </div>

          <div className="grid lg:grid-cols-2 gap-8">
            <section>
              <div className="flex items-baseline justify-between mb-4">
                <h2 className="font-display text-lg font-bold text-[#0F172A]">
                  {t('adminRecentFeedback')}
                </h2>
                <button
                  type="button"
                  onClick={() => setTab('feedback')}
                  className="text-xs font-semibold text-[#047857] hover:underline cursor-pointer"
                >
                  {t('adminTabFeedback')} →
                </button>
              </div>
              {overview.feedback.length === 0 ? (
                <p className="rounded-xl border border-dashed border-[#CBD5CE] bg-[#FFFFFF] p-6 text-sm text-[#64748B]">
                  {t('adminNoFeedback')}
                </p>
              ) : (
                <div className="rounded-xl border border-[#E2E8E4] bg-[#FFFFFF] divide-y divide-[#EFF3F1]">
                  {overview.feedback.slice(0, 5).map((item) => (
                    <div key={item.id} className="p-4 space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#64748B]">
                        <div className="min-w-0">
                          <span className="font-semibold text-[#0F172A]">
                            {item.name || t('adminAnonymous')}
                          </span>
                          {item.email && (
                            <span className="ml-1.5 text-[#64748B]">{item.email}</span>
                          )}
                        </div>
                        <span className="inline-flex items-center gap-1 tabular-nums shrink-0 font-medium text-[#0F172A]">
                          <Star className="h-3 w-3 fill-[#D97706] text-[#D97706]" aria-hidden="true" />
                          {item.rating} / 5 · {statusLabel(item.status)}
                        </span>
                      </div>
                      <p className="rounded-lg border border-[#E2E8E4] bg-[#F7F9F8] px-3 py-2 text-sm leading-relaxed text-[#0F172A] whitespace-pre-line">
                        {item.message?.trim() ? item.message : 'No feedback message text recorded.'}
                      </p>
                      <p className="text-xs text-[#64748B] tabular-nums">
                        {item.category} · {formatShortDate(item.createdAt)}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section>
              <div className="flex items-baseline justify-between mb-4">
                <h2 className="font-display text-lg font-bold text-[#0F172A]">
                  {t('adminRecentUsers')}
                </h2>
                <button
                  type="button"
                  onClick={() => setTab('users')}
                  className="text-xs font-semibold text-[#047857] hover:underline cursor-pointer"
                >
                  {t('adminTabUsers')} →
                </button>
              </div>
              {overview.users.length === 0 ? (
                <p className="rounded-xl border border-dashed border-[#CBD5CE] bg-[#FFFFFF] p-6 text-sm text-[#64748B]">
                  {t('adminNoUsers')}
                </p>
              ) : (
                <div className="rounded-xl border border-[#E2E8E4] bg-[#FFFFFF] divide-y divide-[#EFF3F1]">
                  {overview.users.slice(0, 5).map((u) => (
                    <div key={u.id} className="flex items-center justify-between gap-4 p-4">
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-[#0F172A] truncate">{u.fullName}</p>
                        <p className="text-xs text-[#64748B] truncate">{u.email}</p>
                      </div>
                      <span className="text-xs text-[#64748B] tabular-nums whitespace-nowrap shrink-0">
                        {u.role === 'admin' ? t('adminRoleAdmin') : t('adminRoleUser')} ·{' '}
                        {formatShortDate(u.createdAt)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        </div>
      )}

      {/* Feedback Tab */}
      {tab === 'feedback' && overview && (
        <div className="mt-6 space-y-5">
          {!auth.currentUser && (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-lg border border-[#FDE68A] bg-[#FFFBEB] px-4 py-3 text-xs text-[#92400E]">
              <span>
                Showing feedback saved on the local server. Connect Google to also load cloud-synced feedback submitted to Firebase.
              </span>
              <button
                type="button"
                disabled={loginSubmitting}
                onClick={() => void handleGoogleAdminLogin()}
                className="self-start sm:self-auto shrink-0 rounded-md bg-[#92400E] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#78350F] disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap"
              >
                {loginSubmitting ? 'Connecting…' : 'Connect Google'}
              </button>
            </div>
          )}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              {(['all', 'new', 'reviewed', 'resolved'] as const).map((statusKey) => {
                const active = fbFilter === statusKey;
                const label =
                  statusKey === 'all' ? t('adminFilterAll') : statusLabel(statusKey);
                return (
                  <button
                    key={statusKey}
                    type="button"
                    onClick={() => setFbFilter(statusKey)}
                    className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-[#047857] text-white'
                        : 'bg-[#EFF3F1] text-[#334155] hover:bg-[#E2E8E4]'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>

            <div className="relative sm:w-64">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#64748B]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={fbSearch}
                onChange={(e) => setFbSearch(e.target.value)}
                placeholder={t('adminSearchFeedback')}
                className="w-full rounded-lg border border-[#CBD5CE] bg-[#FFFFFF] pl-9 pr-8 py-2 text-xs text-[#0F172A] focus:border-[#047857] focus:outline-none"
              />
              {fbSearch && (
                <button
                  type="button"
                  onClick={() => setFbSearch('')}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-[#64748B] hover:text-[#0F172A] cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>

          {filteredFeedback.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#CBD5CE] bg-[#FFFFFF] p-10 text-center text-sm text-[#64748B]">
              {t('adminNoFeedback')}
            </div>
          ) : (
            <div className="space-y-4">
              {filteredFeedback.map((item) => (
                <article
                  key={item.id}
                  className="rounded-xl border border-[#E2E8E4] bg-[#FFFFFF] p-5 space-y-4"
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div>
                      <p className="text-xs text-[#64748B]">
                        <span className="font-semibold text-[#0F172A]">
                          {item.name || t('adminAnonymous')}
                        </span>
                        {item.email && (
                          <>
                            <span aria-hidden="true"> · </span>
                            <span>{item.email}</span>
                          </>
                        )}
                        <span aria-hidden="true"> · </span>
                        <span>{item.category}</span>
                        <span aria-hidden="true"> · </span>
                        <span className="tabular-nums">{formatShortDate(item.createdAt)}</span>
                      </p>
                      <div className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-[#0F172A] tabular-nums">
                        <Star className="h-3.5 w-3.5 fill-[#D97706] text-[#D97706]" aria-hidden="true" />
                        {item.rating} / 5
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <select
                        value={item.status}
                        onChange={(e) =>
                          void handleFeedbackStatusChange(item.id, e.target.value as FeedbackStatus)
                        }
                        aria-label={`Status for feedback from ${item.name || 'Anonymous'}`}
                        className="rounded-lg border border-[#CBD5CE] bg-[#FFFFFF] px-3 py-1.5 text-xs font-medium text-[#0F172A] focus:border-[#047857] focus:outline-none cursor-pointer"
                      >
                        <option value="new">{t('adminStatusNew')}</option>
                        <option value="reviewed">{t('adminStatusReviewed')}</option>
                        <option value="resolved">{t('adminStatusResolved')}</option>
                      </select>

                      {confirmDeleteFbId === item.id ? (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => void handleDeleteFeedback(item.id)}
                            className="rounded-lg bg-[#B91C1C] px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-[#991B1B] cursor-pointer whitespace-nowrap"
                          >
                            {t('adminConfirmDelete')}
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteFbId(null)}
                            className="rounded-lg border border-[#CBD5CE] px-2.5 py-1.5 text-xs font-medium text-[#334155] hover:bg-[#EFF3F1] cursor-pointer"
                          >
                            {t('adminCancel')}
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteFbId(item.id)}
                          aria-label={t('adminDelete')}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E2E8E4] text-[#64748B] hover:border-[#FECACA] hover:bg-[#FEF2F2] hover:text-[#B91C1C] cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="rounded-lg border border-[#E2E8E4] bg-[#F7F9F8] p-4 space-y-1.5">
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-[#64748B]">
                      Feedback message
                    </p>
                    <p className="text-sm leading-relaxed text-[#0F172A] whitespace-pre-line break-words">
                      {item.message?.trim()
                        ? item.message
                        : 'No feedback message text recorded.'}
                    </p>
                  </div>
                  {item.adminNote && (
                    <p className="text-xs text-[#475569]">
                      <span className="font-semibold text-[#0F172A]">Saved admin note:</span>{' '}
                      {item.adminNote}
                    </p>
                  )}

                  <div className="pt-3 border-t border-[#EFF3F1] flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      value={noteDrafts[item.id] ?? ''}
                      onChange={(e) =>
                        setNoteDrafts((prev) => ({ ...prev, [item.id]: e.target.value }))
                      }
                      maxLength={500}
                      placeholder={t('adminNotePlaceholder')}
                      className="flex-1 rounded-lg border border-[#CBD5CE] bg-[#F7F9F8] px-3 py-1.5 text-xs text-[#0F172A] focus:border-[#047857] focus:bg-[#FFFFFF] focus:outline-none"
                    />
                    <button
                      type="button"
                      disabled={savingNoteId === item.id}
                      onClick={() => void handleSaveNote(item.id)}
                      className="rounded-lg border border-[#CBD5CE] bg-[#FFFFFF] px-3.5 py-1.5 text-xs font-semibold text-[#0F172A] hover:bg-[#EFF3F1] disabled:opacity-60 cursor-pointer whitespace-nowrap"
                    >
                      {savingNoteId === item.id
                        ? t('adminSaving')
                        : savedNoteId === item.id
                          ? t('adminSaved')
                          : t('adminSaveNote')}
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Users Tab */}
      {tab === 'users' && overview && (
        <div className="mt-6 rounded-xl border border-[#E2E8E4] bg-[#FFFFFF] overflow-x-auto">
          {overview.users.length === 0 ? (
            <p className="p-10 text-center text-sm text-[#64748B]">{t('adminNoUsers')}</p>
          ) : (
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[#E2E8E4] bg-[#F7F9F8] text-xs font-semibold text-[#475569]">
                  <th className="py-3 px-4">{t('adminColName')}</th>
                  <th className="py-3 px-4">{t('adminColEmail')}</th>
                  <th className="py-3 px-4">{t('adminColRole')}</th>
                  <th className="py-3 px-4 text-right">{t('adminColSaved')}</th>
                  <th className="py-3 px-4">{t('adminColJoined')}</th>
                  <th className="py-3 px-4 text-right">{t('adminColActions')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFF3F1]">
                {overview.users.map((u) => (
                  <tr key={u.id} className="hover:bg-[#F7F9F8]/60">
                    <td className="py-3 px-4 font-medium text-[#0F172A] whitespace-nowrap">
                      {u.fullName}
                    </td>
                    <td className="py-3 px-4 text-[#475569] whitespace-nowrap">{u.email}</td>
                    <td className="py-3 px-4 text-xs font-semibold whitespace-nowrap">
                      <span className={u.role === 'admin' ? 'text-[#047857]' : 'text-[#475569]'}>
                        {u.role === 'admin' ? t('adminRoleAdmin') : t('adminRoleUser')}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right tabular-nums text-[#334155]">
                      {u.savedCount}
                    </td>
                    <td className="py-3 px-4 text-xs text-[#64748B] tabular-nums whitespace-nowrap">
                      {formatShortDate(u.createdAt)}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <button
                        type="button"
                        disabled={roleBusyId === u.id}
                        onClick={() => void handleToggleRole(u.id, u.role)}
                        className="rounded-lg border border-[#CBD5CE] bg-[#FFFFFF] px-3 py-1 text-xs font-medium text-[#0F172A] hover:bg-[#EFF3F1] disabled:opacity-50 cursor-pointer"
                      >
                        {u.role === 'admin' ? t('adminRemoveAdmin') : t('adminMakeAdmin')}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* Schemes Tab */}
      {tab === 'schemes' && overview && (
        <div className="mt-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-[#475569] tabular-nums">
              {t('browseShowing', {
                count: overview.schemes.length,
                noun:
                  overview.schemes.length === 1 ? t('schemeSingular') : t('schemePlural'),
              })}
            </p>
            <button
              type="button"
              onClick={() => {
                setShowAddScheme((prev) => !prev);
                setSchemeNotice('');
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#047857] px-4 py-2 text-xs font-semibold text-white hover:bg-[#065F46] cursor-pointer whitespace-nowrap"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              {showAddScheme ? t('adminHideForm') : t('adminAddScheme')}
            </button>
          </div>

          {schemeNotice && (
            <div className="rounded-lg border border-[#A7F3D0] bg-[#ECFDF5] px-4 py-3 text-xs font-medium text-[#065F46]">
              {schemeNotice}
            </div>
          )}

          {showAddScheme && (
            <form
              noValidate
              onSubmit={handleCreateScheme}
              className="rounded-xl border border-[#E2E8E4] bg-[#FFFFFF] p-6 space-y-4"
            >
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="sch-name" className="block text-xs font-medium text-[#0F172A]">
                    {t('adminSchemeName')}
                  </label>
                  <input
                    id="sch-name"
                    type="text"
                    value={schemeName}
                    onChange={(e) => setSchemeName(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#CBD5CE] px-3 py-2 text-sm text-[#0F172A] focus:border-[#047857] focus:outline-none"
                  />
                  {schemeErrors.name && (
                    <p className="mt-1 text-xs text-[#B91C1C]">{schemeErrors.name}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="sch-ministry" className="block text-xs font-medium text-[#0F172A]">
                    {t('adminSchemeMinistry')}
                  </label>
                  <input
                    id="sch-ministry"
                    type="text"
                    value={schemeMinistry}
                    onChange={(e) => setSchemeMinistry(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#CBD5CE] px-3 py-2 text-sm text-[#0F172A] focus:border-[#047857] focus:outline-none"
                  />
                  {schemeErrors.ministry && (
                    <p className="mt-1 text-xs text-[#B91C1C]">{schemeErrors.ministry}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="sch-cat" className="block text-xs font-medium text-[#0F172A]">
                    {t('adminSchemeCategory')}
                  </label>
                  <select
                    id="sch-cat"
                    value={schemeCategory}
                    onChange={(e) => setSchemeCategory(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#CBD5CE] bg-[#FFFFFF] px-3 py-2 text-sm text-[#0F172A] focus:border-[#047857] focus:outline-none"
                  >
                    {SCHEME_CATEGORY_OPTIONS.map((cat) => (
                      <option key={cat} value={cat}>
                        {tOption(cat)}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="sch-level" className="block text-xs font-medium text-[#0F172A]">
                    {t('adminSchemeLevel')}
                  </label>
                  <select
                    id="sch-level"
                    value={schemeLevel}
                    onChange={(e) => setSchemeLevel(e.target.value as 'Central' | 'State')}
                    className="mt-1 w-full rounded-lg border border-[#CBD5CE] bg-[#FFFFFF] px-3 py-2 text-sm text-[#0F172A] focus:border-[#047857] focus:outline-none"
                  >
                    <option value="Central">{tOption('Central')}</option>
                    <option value="State">{tOption('State')}</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="sch-award" className="block text-xs font-medium text-[#0F172A]">
                    {t('adminSchemeAward')}
                  </label>
                  <input
                    id="sch-award"
                    type="text"
                    value={schemeAward}
                    onChange={(e) => setSchemeAward(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#CBD5CE] px-3 py-2 text-sm text-[#0F172A] focus:border-[#047857] focus:outline-none"
                  />
                  {schemeErrors.award && (
                    <p className="mt-1 text-xs text-[#B91C1C]">{schemeErrors.award}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="sch-link" className="block text-xs font-medium text-[#0F172A]">
                    {t('adminSchemeLink')}
                  </label>
                  <input
                    id="sch-link"
                    type="url"
                    value={schemeLink}
                    onChange={(e) => setSchemeLink(e.target.value)}
                    placeholder="https://example.gov.in"
                    className="mt-1 w-full rounded-lg border border-[#CBD5CE] px-3 py-2 text-sm text-[#0F172A] focus:border-[#047857] focus:outline-none"
                  />
                  {schemeErrors.link && (
                    <p className="mt-1 text-xs text-[#B91C1C]">{schemeErrors.link}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="sch-income" className="block text-xs font-medium text-[#0F172A]">
                    {t('adminSchemeMaxIncome')}
                  </label>
                  <input
                    id="sch-income"
                    type="number"
                    min="0"
                    step="any"
                    value={schemeMaxIncome}
                    onChange={(e) => setSchemeMaxIncome(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#CBD5CE] px-3 py-2 text-sm text-[#0F172A] focus:border-[#047857] focus:outline-none"
                  />
                  {schemeErrors.max_income && (
                    <p className="mt-1 text-xs text-[#B91C1C]">{schemeErrors.max_income}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="sch-age" className="block text-xs font-medium text-[#0F172A]">
                    {t('adminSchemeMinAge')}
                  </label>
                  <input
                    id="sch-age"
                    type="number"
                    min="1"
                    step="1"
                    value={schemeMinAge}
                    onChange={(e) => setSchemeMinAge(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#CBD5CE] px-3 py-2 text-sm text-[#0F172A] focus:border-[#047857] focus:outline-none"
                  />
                  {schemeErrors.min_age && (
                    <p className="mt-1 text-xs text-[#B91C1C]">{schemeErrors.min_age}</p>
                  )}
                </div>
              </div>

              <div>
                <label htmlFor="sch-summary" className="block text-xs font-medium text-[#0F172A]">
                  {t('adminSchemeSummary')}
                </label>
                <textarea
                  id="sch-summary"
                  rows={3}
                  value={schemeSummary}
                  onChange={(e) => setSchemeSummary(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#CBD5CE] px-3 py-2 text-sm text-[#0F172A] focus:border-[#047857] focus:outline-none"
                />
                {schemeErrors.summary && (
                  <p className="mt-1 text-xs text-[#B91C1C]">{schemeErrors.summary}</p>
                )}
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="submit"
                  disabled={schemeSubmitting}
                  className="rounded-lg bg-[#047857] px-5 py-2 text-xs font-semibold text-white hover:bg-[#065F46] disabled:opacity-60 cursor-pointer"
                >
                  {schemeSubmitting ? t('adminSchemeCreating') : t('adminSchemeCreateBtn')}
                </button>
                <button
                  type="button"
                  onClick={() => setShowAddScheme(false)}
                  className="rounded-lg border border-[#CBD5CE] px-4 py-2 text-xs font-medium text-[#334155] hover:bg-[#EFF3F1] cursor-pointer"
                >
                  {t('adminCancel')}
                </button>
              </div>
            </form>
          )}

          <div className="rounded-xl border border-[#E2E8E4] bg-[#FFFFFF] divide-y divide-[#EFF3F1]">
            {overview.schemes.map((scheme) => (
              <div
                key={scheme.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4"
              >
                <div className="min-w-0">
                  <button
                    type="button"
                    onClick={() => onNavigate(`/schemes/${scheme.id}`)}
                    className="text-left text-sm font-semibold text-[#0F172A] hover:text-[#047857] cursor-pointer"
                  >
                    {scheme.name}
                  </button>
                  <p className="mt-0.5 text-xs text-[#64748B]">
                    {tOption(scheme.category)} · {tOption(scheme.level)} · {scheme.award}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {confirmDeleteSchemeId === scheme.id ? (
                    <>
                      <button
                        type="button"
                        onClick={() => void handleDeleteScheme(scheme.id)}
                        className="rounded-lg bg-[#B91C1C] px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-[#991B1B] cursor-pointer whitespace-nowrap"
                      >
                        {t('adminConfirmDelete')}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteSchemeId(null)}
                        className="rounded-lg border border-[#CBD5CE] px-2.5 py-1.5 text-xs font-medium text-[#334155] hover:bg-[#EFF3F1] cursor-pointer"
                      >
                        {t('adminCancel')}
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      title={t('adminSchemeDeleteTitle')}
                      aria-label={`${t('adminSchemeDeleteTitle')}: ${scheme.name}`}
                      onClick={() => setConfirmDeleteSchemeId(scheme.id)}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E2E8E4] text-[#64748B] hover:border-[#FECACA] hover:bg-[#FEF2F2] hover:text-[#B91C1C] cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
