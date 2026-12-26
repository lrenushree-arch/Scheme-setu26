import { useState, type FormEvent } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { ApiError, signupAccount, type AuthUser } from '../lib/api';
import { useI18n } from '../lib/i18n';
import {
  validateEmail,
  validateFullName,
  validatePassword,
  validatePasswordConfirmation,
} from '../lib/validation';

interface SignupPageProps {
  redirectTo?: string;
  onAuthenticated: (user: AuthUser, destination: string) => void;
  onNavigate: (to: string) => void;
}

export function SignupPage({ redirectTo, onAuthenticated, onNavigate }: SignupPageProps) {
  const { t, tError } = useI18n();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const destination =
    redirectTo && redirectTo.startsWith('/') && !redirectTo.startsWith('//') ? redirectTo : '/';

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const errors: Record<string, string> = {};
    const nameCheck = validateFullName(fullName);
    const emailCheck = validateEmail(email);
    const pwCheck = validatePassword(password);
    const confirmCheck = validatePasswordConfirmation(password, confirmPassword);

    if (!nameCheck.valid) errors.fullName = nameCheck.error!;
    if (!emailCheck.valid) errors.email = emailCheck.error!;
    if (!pwCheck.valid) errors.password = pwCheck.error!;
    if (!confirmCheck.valid) errors.confirmPassword = confirmCheck.error!;

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setFieldErrors({});
    setSubmitting(true);
    try {
      const user = await signupAccount({
        fullName: nameCheck.value!,
        email: emailCheck.value!,
        password,
        confirmPassword,
      });
      onAuthenticated(user, destination);
    } catch (err) {
      if (err instanceof ApiError) {
        setFieldErrors(err.fieldErrors);
        setFormError(err.message);
      } else {
        setFormError(t('errUnableSignup'));
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-5 sm:px-6 py-12 sm:py-16">
      <div className="rounded-xl border border-[#E2E8E4] bg-[#FFFFFF] p-6 sm:p-8">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#0F172A]">
            {t('signupTitle')}
          </h1>
          <p className="mt-1.5 text-sm text-[#475569]">{t('signupSubtitle')}</p>
        </div>

        <form noValidate onSubmit={handleSubmit} className="mt-6 space-y-5">
          <div>
            <label
              htmlFor="signup-name"
              className="block text-sm font-semibold text-[#0F172A] mb-1.5"
            >
              {t('labelFullName')}
            </label>
            <input
              id="signup-name"
              type="text"
              autoComplete="name"
              value={fullName}
              onChange={(e) => {
                setFullName(e.target.value);
                setFieldErrors((prev) => ({ ...prev, fullName: '' }));
                setFormError(null);
              }}
              placeholder={t('placeholderFullName')}
              className={`w-full rounded-lg border bg-[#FFFFFF] px-3.5 py-2.5 text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none ${
                fieldErrors.fullName
                  ? 'border-[#DC2626] focus:border-[#DC2626]'
                  : 'border-[#CBD5CE] focus:border-[#047857]'
              }`}
            />
            {fieldErrors.fullName && (
              <p role="alert" className="mt-1.5 text-xs font-medium text-[#B91C1C]">
                {tError(fieldErrors.fullName)}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="signup-email"
              className="block text-sm font-semibold text-[#0F172A] mb-1.5"
            >
              {t('labelEmail')}
            </label>
            <input
              id="signup-email"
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
            <label
              htmlFor="signup-password"
              className="block text-sm font-semibold text-[#0F172A] mb-1.5"
            >
              {t('labelPassword')}
            </label>
            <div className="relative">
              <input
                id="signup-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  setFieldErrors((prev) => ({ ...prev, password: '', confirmPassword: '' }));
                  setFormError(null);
                }}
                placeholder={t('placeholderNewPassword')}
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

          <div>
            <label
              htmlFor="signup-confirm-password"
              className="block text-sm font-semibold text-[#0F172A] mb-1.5"
            >
              {t('labelConfirmPassword')}
            </label>
            <input
              id="signup-confirm-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => {
                setConfirmPassword(e.target.value);
                setFieldErrors((prev) => ({ ...prev, confirmPassword: '' }));
                setFormError(null);
              }}
              placeholder={t('placeholderConfirmNewPassword')}
              className={`w-full rounded-lg border bg-[#FFFFFF] px-3.5 py-2.5 text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none ${
                fieldErrors.confirmPassword
                  ? 'border-[#DC2626] focus:border-[#DC2626]'
                  : 'border-[#CBD5CE] focus:border-[#047857]'
              }`}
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
            {submitting ? t('btnCreatingAccount') : t('btnCreateAccount')}
          </button>
        </form>

        <p className="mt-6 pt-5 border-t border-[#EFF3F1] text-center text-sm text-[#475569]">
          {t('signupHaveAccount')}{' '}
          <a
            href={`#/login${redirectTo ? `?redirect=${encodeURIComponent(redirectTo)}` : ''}`}
            onClick={(e) => {
              e.preventDefault();
              onNavigate(
                redirectTo ? `/login?redirect=${encodeURIComponent(redirectTo)}` : '/login',
              );
            }}
            className="font-semibold text-[#047857] hover:underline"
          >
            {t('btnLogin')}
          </a>
        </p>
      </div>
    </div>
  );
}
