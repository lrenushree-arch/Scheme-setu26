import { useState, type FormEvent } from 'react';
import { ArrowLeft, Eye, EyeOff } from 'lucide-react';
import { ApiError, type AuthUser } from '../lib/api';
import {
  confirmResetPasswordCloud,
  formatAuthError,
  loginWithEmailCloud,
  sendResetEmailCloud,
  signInWithGoogleCloud,
} from '../lib/cloudStore';
import { useI18n } from '../lib/i18n';
import {
  validateEmail,
  validatePassword,
  validatePasswordConfirmation,
} from '../lib/validation';

interface LoginPageProps {
  redirectTo?: string;
  onAuthenticated: (user: AuthUser, destination: string) => void;
  onNavigate: (to: string) => void;
}

export function LoginPage({ redirectTo, onAuthenticated, onNavigate }: LoginPageProps) {
  const { t, tError } = useI18n();
  const [mode, setMode] = useState<'login' | 'forgot' | 'reset'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [resetCode, setResetCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [previewCode, setPreviewCode] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [googleSubmitting, setGoogleSubmitting] = useState(false);
  const [googleError, setGoogleError] = useState<string | null>(null);

  const destination =
    redirectTo && redirectTo.startsWith('/') && !redirectTo.startsWith('//') ? redirectTo : '/';

  const handleLoginSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setNotice(null);

    const errors: Record<string, string> = {};
    const emailCheck = validateEmail(email);
    if (!emailCheck.valid) errors.email = emailCheck.error!;
    if (!password) errors.password = 'Please enter your password.';

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setFieldErrors({});
    setSubmitting(true);
    try {
      const user = await loginWithEmailCloud(emailCheck.value!, password);
      onAuthenticated(user, destination);
    } catch (err) {
      if (err instanceof ApiError && Object.keys(err.fieldErrors).length > 0) {
        setFieldErrors(err.fieldErrors);
      }
      setFormError(formatAuthError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setFormError(null);
    setGoogleError(null);
    setNotice(null);
    setGoogleSubmitting(true);
    try {
      const user = await signInWithGoogleCloud();
      onAuthenticated(user, destination);
    } catch (err) {
      setGoogleError(formatAuthError(err));
    } finally {
      setGoogleSubmitting(false);
    }
  };

  const handleForgotSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setNotice(null);
    setPreviewCode(null);

    const emailCheck = validateEmail(email);
    if (!emailCheck.valid) {
      setFieldErrors({ email: emailCheck.error! });
      return;
    }

    setFieldErrors({});
    setSubmitting(true);
    try {
      const res = await sendResetEmailCloud(emailCheck.value!);
      setNotice(res.message);
      if (res.mode === 'code') {
        setPreviewCode(res.resetCode || null);
        setResetCode(res.resetCode || '');
        setMode('reset');
      } else {
        setMode('login');
      }
    } catch (err) {
      if (err instanceof ApiError && Object.keys(err.fieldErrors).length > 0) {
        setFieldErrors(err.fieldErrors);
      }
      setFormError(formatAuthError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setNotice(null);

    const errors: Record<string, string> = {};
    const emailCheck = validateEmail(email);
    const pwCheck = validatePassword(newPassword);
    const confirmCheck = validatePasswordConfirmation(newPassword, confirmNewPassword);

    if (!emailCheck.valid) errors.email = emailCheck.error!;
    if (!resetCode.trim()) errors.code = 'Please enter the reset code.';
    if (!pwCheck.valid) errors.password = pwCheck.error!;
    if (!confirmCheck.valid) errors.confirmPassword = confirmCheck.error!;

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setFieldErrors({});
    setSubmitting(true);
    try {
      const res = await confirmResetPasswordCloud({
        email: emailCheck.value!,
        code: resetCode.trim(),
        password: newPassword,
        confirmPassword: confirmNewPassword,
      });
      setMode('login');
      setPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
      setResetCode('');
      setPreviewCode(null);
      setNotice(res.message);
    } catch (err) {
      if (err instanceof ApiError && Object.keys(err.fieldErrors).length > 0) {
        setFieldErrors(err.fieldErrors);
      }
      setFormError(formatAuthError(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-5 sm:px-6 py-12 sm:py-16">
      <div className="rounded-xl border border-[#E2E8E4] bg-[#FFFFFF] p-6 sm:p-8">
        {mode === 'login' && (
          <>
            <div>
              <h1 className="font-display text-2xl font-bold tracking-tight text-[#0F172A]">
                {t('loginTitle')}
              </h1>
              <p className="mt-1.5 text-sm text-[#475569]">{t('loginSubtitle')}</p>
            </div>

            {redirectTo && (
              <p className="mt-4 rounded-lg bg-[#EFF3F1] px-3.5 py-2.5 text-xs text-[#334155]">
                {t('loginRedirectBanner')}
              </p>
            )}

            {notice && (
              <p
                role="status"
                className="mt-4 rounded-lg bg-[#ECFDF5] px-3.5 py-2.5 text-xs font-medium text-[#065F46]"
              >
                {notice}
              </p>
            )}

            <div className="mt-6">
              <button
                type="button"
                disabled={googleSubmitting}
                onClick={() => void handleGoogleSignIn()}
                className="w-full inline-flex items-center justify-center gap-2.5 rounded-lg border border-[#CBD5CE] bg-[#FFFFFF] px-4 py-2.5 text-sm font-semibold text-[#0F172A] hover:bg-[#EFF3F1] disabled:opacity-60 transition-colors cursor-pointer"
              >
                <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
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
                {googleSubmitting ? 'Connecting to Google…' : 'Continue with Google'}
              </button>
              {googleError && (
                <div
                  role="alert"
                  className="mt-3 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-3 text-xs font-medium text-[#B91C1C] space-y-2"
                >
                  <p>{googleError}</p>
                  {(googleError.includes('new tab') ||
                    googleError.includes('Pop-up') ||
                    googleError.includes('pop-up')) && (
                    <div className="flex flex-wrap items-center gap-3">
                      <a
                        href={typeof window !== 'undefined' ? window.location.href : '#/login'}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center rounded-md bg-[#B91C1C] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#991B1B] transition-colors"
                      >
                        Open in new tab
                      </a>
                      <span className="text-[11px] font-normal text-[#7F1D1D]">
                        Or sign in with email &amp; password below.
                      </span>
                    </div>
                  )}
                </div>
              )}
              <div className="my-5 flex items-center gap-3 text-xs text-[#64748B]">
                <span className="h-px flex-1 bg-[#E2E8E4]" />
                <span>or</span>
                <span className="h-px flex-1 bg-[#E2E8E4]" />
              </div>
            </div>

            <form noValidate onSubmit={handleLoginSubmit} className="space-y-5">
              <div>
                <label
                  htmlFor="login-email"
                  className="block text-sm font-semibold text-[#0F172A] mb-1.5"
                >
                  {t('labelEmail')}
                </label>
                <input
                  id="login-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    setFieldErrors((prev) => ({ ...prev, email: '' }));
                    setFormError(null);
                  }}
                  placeholder={t('placeholderEmail')}
                  className={`w-full rounded-lg border bg-[#FFFFFF] px-3.5 py-2.5 text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none ${
                    fieldErrors.email
                      ? 'border-[#DC2626] focus:border-[#DC2626]'
                      : 'border-[#CBD5CE] focus:border-[#047857]'
                  }`}
                />
                {fieldErrors.email && (
                  <p role="alert" className="mt-1.5 text-xs font-medium text-[#B91C1C]">
                    {tError(fieldErrors.email)}
                  </p>
                )}
              </div>

              <div>
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <label
                    htmlFor="login-password"
                    className="block text-sm font-semibold text-[#0F172A]"
                  >
                    {t('labelPassword')}
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setMode('forgot');
                      setFormError(null);
                      setNotice(null);
                      setFieldErrors({});
                    }}
                    className="text-xs font-medium text-[#047857] hover:underline cursor-pointer"
                  >
                    {t('forgotPasswordLink')}
                  </button>
                </div>

                <div className="relative">
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      setFieldErrors((prev) => ({ ...prev, password: '' }));
                      setFormError(null);
                    }}
                    placeholder={t('placeholderPassword')}
                    className={`w-full rounded-lg border bg-[#FFFFFF] pl-3.5 pr-11 py-2.5 text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none ${
                      fieldErrors.password
                        ? 'border-[#DC2626] focus:border-[#DC2626]'
                        : 'border-[#CBD5CE] focus:border-[#047857]'
                    }`}
                  />
                  <button
                    type="button"
                    aria-label={showPassword ? t('hidePassword') : t('showPassword')}
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1.5 text-[#64748B] hover:text-[#0F172A] cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>

                {fieldErrors.password && (
                  <p role="alert" className="mt-1.5 text-xs font-medium text-[#B91C1C]">
                    {tError(fieldErrors.password)}
                  </p>
                )}
              </div>

              {formError && (
                <p role="alert" className="text-sm font-medium text-[#B91C1C]">
                  {tError(formError)}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-lg bg-[#047857] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#065F46] disabled:opacity-60 transition-colors cursor-pointer"
              >
                {submitting ? t('btnLoggingIn') : t('btnLogin')}
              </button>
            </form>

            <p className="mt-6 pt-5 border-t border-[#EFF3F1] text-center text-sm text-[#475569]">
              {t('loginNewPrompt')}{' '}
              <a
                href={`#/signup${redirectTo ? `?redirect=${encodeURIComponent(redirectTo)}` : ''}`}
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate(
                    redirectTo
                      ? `/signup?redirect=${encodeURIComponent(redirectTo)}`
                      : '/signup',
                  );
                }}
                className="font-semibold text-[#047857] hover:underline"
              >
                {t('loginCreateAccountLink')}
              </a>
            </p>
          </>
        )}

        {mode === 'forgot' && (
          <>
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setFormError(null);
                setFieldErrors({});
              }}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#475569] hover:text-[#0F172A] cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              {t('backToLogin')}
            </button>

            <h1 className="mt-4 font-display text-2xl font-bold tracking-tight text-[#0F172A]">
              {t('resetTitle')}
            </h1>
            <p className="mt-1.5 text-sm text-[#475569]">{t('resetSubtitle')}</p>

            <form noValidate onSubmit={handleForgotSubmit} className="mt-6 space-y-5">
              <div>
                <label
                  htmlFor="forgot-email"
                  className="block text-sm font-semibold text-[#0F172A] mb-1.5"
                >
                  {t('labelEmail')}
                </label>
                <input
                  id="forgot-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    setFieldErrors({});
                    setFormError(null);
                  }}
                  placeholder={t('placeholderEmail')}
                  className={`w-full rounded-lg border bg-[#FFFFFF] px-3.5 py-2.5 text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none ${
                    fieldErrors.email
                      ? 'border-[#DC2626] focus:border-[#DC2626]'
                      : 'border-[#CBD5CE] focus:border-[#047857]'
                  }`}
                />
                {fieldErrors.email && (
                  <p role="alert" className="mt-1.5 text-xs font-medium text-[#B91C1C]">
                    {tError(fieldErrors.email)}
                  </p>
                )}
              </div>

              {formError && (
                <p role="alert" className="text-sm font-medium text-[#B91C1C]">
                  {tError(formError)}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-lg bg-[#047857] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#065F46] disabled:opacity-60 transition-colors cursor-pointer"
              >
                {submitting ? t('btnRequestingCode') : t('btnRequestCode')}
              </button>
            </form>
          </>
        )}

        {mode === 'reset' && (
          <>
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setFormError(null);
                setFieldErrors({});
              }}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#475569] hover:text-[#0F172A] cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              {t('backToLogin')}
            </button>

            <h1 className="mt-4 font-display text-2xl font-bold tracking-tight text-[#0F172A]">
              {t('setNewPasswordTitle')}
            </h1>

            {notice && (
              <p
                role="status"
                className="mt-3 rounded-lg bg-[#ECFDF5] px-3.5 py-2.5 text-xs text-[#065F46]"
              >
                {notice}
              </p>
            )}

            {previewCode && (
              <p className="mt-3 rounded-lg bg-[#EFF3F1] px-3.5 py-2.5 text-xs text-[#334155]">
                {t('previewCodeLabel')}{' '}
                <span className="font-mono font-semibold text-[#0F172A]">{previewCode}</span>
              </p>
            )}

            <form noValidate onSubmit={handleResetSubmit} className="mt-5 space-y-4">
              <div>
                <label
                  htmlFor="reset-code"
                  className="block text-sm font-semibold text-[#0F172A] mb-1.5"
                >
                  {t('labelResetCode')}
                </label>
                <input
                  id="reset-code"
                  type="text"
                  value={resetCode}
                  onChange={(e) => {
                    setResetCode(e.target.value);
                    setFieldErrors((prev) => ({ ...prev, code: '' }));
                  }}
                  placeholder={t('placeholderResetCode')}
                  className="w-full rounded-lg border border-[#CBD5CE] bg-[#FFFFFF] px-3.5 py-2.5 font-mono text-sm uppercase text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#047857] focus:outline-none"
                />
                {fieldErrors.code && (
                  <p role="alert" className="mt-1.5 text-xs font-medium text-[#B91C1C]">
                    {tError(fieldErrors.code)}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="new-password"
                  className="block text-sm font-semibold text-[#0F172A] mb-1.5"
                >
                  {t('labelNewPassword')}
                </label>
                <div className="relative">
                  <input
                    id="new-password"
                    type={showNewPassword ? 'text' : 'password'}
                    value={newPassword}
                    onChange={(e) => {
                      setNewPassword(e.target.value);
                      setFieldErrors((prev) => ({ ...prev, password: '' }));
                    }}
                    placeholder={t('placeholderNewPassword')}
                    className="w-full rounded-lg border border-[#CBD5CE] bg-[#FFFFFF] pl-3.5 pr-11 py-2.5 text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#047857] focus:outline-none"
                  />
                  <button
                    type="button"
                    aria-label={showNewPassword ? t('hidePassword') : t('showPassword')}
                    onClick={() => setShowNewPassword((prev) => !prev)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1.5 text-[#64748B] hover:text-[#0F172A] cursor-pointer"
                  >
                    {showNewPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                {fieldErrors.password && (
                  <p role="alert" className="mt-1.5 text-xs font-medium text-[#B91C1C]">
                    {tError(fieldErrors.password)}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="confirm-new-password"
                  className="block text-sm font-semibold text-[#0F172A] mb-1.5"
                >
                  {t('labelConfirmNewPassword')}
                </label>
                <input
                  id="confirm-new-password"
                  type={showNewPassword ? 'text' : 'password'}
                  value={confirmNewPassword}
                  onChange={(e) => {
                    setConfirmNewPassword(e.target.value);
                    setFieldErrors((prev) => ({ ...prev, confirmPassword: '' }));
                  }}
                  placeholder={t('placeholderConfirmNewPassword')}
                  className="w-full rounded-lg border border-[#CBD5CE] bg-[#FFFFFF] px-3.5 py-2.5 text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#047857] focus:outline-none"
                />
                {fieldErrors.confirmPassword && (
                  <p role="alert" className="mt-1.5 text-xs font-medium text-[#B91C1C]">
                    {tError(fieldErrors.confirmPassword)}
                  </p>
                )}
              </div>

              {formError && (
                <p role="alert" className="text-sm font-medium text-[#B91C1C]">
                  {tError(formError)}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-lg bg-[#047857] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#065F46] disabled:opacity-60 transition-colors cursor-pointer"
              >
                {submitting ? t('btnUpdatingPassword') : t('btnUpdatePassword')}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
