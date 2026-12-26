import { useEffect, useState, type FormEvent } from 'react';
import { CheckCircle2, Star } from 'lucide-react';
import { submitFeedbackApi, type AuthUser, type FeedbackCategory } from '../lib/api';
import { submitCloudFeedback } from '../lib/cloudStore';
import { useI18n } from '../lib/i18n';
import { validateEmail } from '../lib/validation';

interface FeedbackPageProps {
  user: AuthUser | null;
  onNavigate: (to: string) => void;
}

const FEEDBACK_CATEGORIES: Array<{ value: FeedbackCategory; labelKey: 'fbCatGeneral' | 'fbCatSchemeInfo' | 'fbCatBugReport' | 'fbCatFeatureRequest' }> = [
  { value: 'General', labelKey: 'fbCatGeneral' },
  { value: 'Scheme Info', labelKey: 'fbCatSchemeInfo' },
  { value: 'Bug Report', labelKey: 'fbCatBugReport' },
  { value: 'Feature Request', labelKey: 'fbCatFeatureRequest' },
];

export function FeedbackPage({ user, onNavigate }: FeedbackPageProps) {
  const { t } = useI18n();

  const [category, setCategory] = useState<FeedbackCategory>('General');
  const [rating, setRating] = useState<number>(5);
  const [name, setName] = useState(user?.fullName ?? '');
  const [email, setEmail] = useState(user?.email ?? '');
  const [message, setMessage] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (user) {
      setName((prev) => prev || user.fullName);
      setEmail((prev) => prev || user.email);
    }
  }, [user]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError('');

    const nextErrors: Record<string, string> = {};
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      nextErrors.rating = t('fbErrRating');
    }
    if (email.trim() && !validateEmail(email).valid) {
      nextErrors.email = t('errEmailInvalid');
    }
    const trimmedMsg = message.trim();
    if (trimmedMsg.length < 10) {
      nextErrors.message = t('fbErrMessageShort');
    } else if (trimmedMsg.length > 1500) {
      nextErrors.message = t('fbErrMessageLong');
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    try {
      const payload = {
        category,
        rating,
        name: name.trim(),
        email: email.trim(),
        message: trimmedMsg,
      };
      const [cloudResult, serverResult] = await Promise.allSettled([
        submitCloudFeedback(payload),
        submitFeedbackApi(payload),
      ]);
      if (cloudResult.status === 'rejected' && serverResult.status === 'rejected') {
        throw cloudResult.reason ?? serverResult.reason;
      }
      setSubmitted(true);
      setMessage('');
      setErrors({});
    } catch (err) {
      setFormError(err instanceof Error && err.message ? err.message : t('fbErrSubmit'));
    } finally {
      setSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <div className="mx-auto max-w-xl px-5 sm:px-8 py-16 sm:py-24">
        <div className="rounded-xl border border-[#E2E8E4] bg-[#FFFFFF] p-8 sm:p-10 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#ECFDF5] text-[#047857]">
            <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
          </div>
          <h1 className="mt-5 font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0F172A]">
            {t('fbSuccessTitle')}
          </h1>
          <p className="mt-2.5 text-sm sm:text-base leading-relaxed text-[#475569]">
            {t('fbSuccessBody')}
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => {
                setSubmitted(false);
                setCategory('General');
                setRating(5);
              }}
              className="inline-flex items-center justify-center rounded-lg bg-[#047857] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#065F46] cursor-pointer"
            >
              {t('fbAnotherBtn')}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/')}
              className="inline-flex items-center justify-center rounded-lg border border-[#CBD5CE] bg-[#FFFFFF] px-5 py-2.5 text-sm font-medium text-[#0F172A] transition-colors hover:bg-[#EFF3F1] cursor-pointer"
            >
              {t('fbBackHomeBtn')}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-5 sm:px-8 py-10 sm:py-14">
      <div className="grid lg:grid-cols-12 gap-10 lg:gap-12 items-start">
        <div className="lg:col-span-5">
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#0F172A]">
            {t('fbTitle')}
          </h1>
          <p className="mt-3 text-sm sm:text-base leading-relaxed text-[#475569]">
            {t('fbSubtitle')}
          </p>

          <div className="mt-8 pt-6 border-t border-[#E2E8E4]">
            <h2 className="font-display text-sm font-semibold text-[#0F172A]">
              {t('fbNoteTitle')}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#475569]">{t('fbNoteBody')}</p>
          </div>
        </div>

        <div className="lg:col-span-7">
          <form
            noValidate
            onSubmit={handleSubmit}
            className="rounded-xl border border-[#E2E8E4] bg-[#FFFFFF] p-6 sm:p-8 space-y-6"
          >
            {formError && (
              <div
                role="alert"
                className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-sm text-[#B91C1C]"
              >
                {formError}
              </div>
            )}

            {/* Category */}
            <div>
              <label className="block text-sm font-medium text-[#0F172A]">
                {t('fbCategoryLabel')}
              </label>
              <div className="mt-2.5 flex flex-wrap gap-2" role="group" aria-label={t('fbCategoryLabel')}>
                {FEEDBACK_CATEGORIES.map((item) => {
                  const selected = category === item.value;
                  return (
                    <button
                      key={item.value}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => setCategory(item.value)}
                      className={`rounded-lg border px-3.5 py-2 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                        selected
                          ? 'border-[#047857] bg-[#ECFDF5] text-[#065F46]'
                          : 'border-[#CBD5CE] bg-[#FFFFFF] text-[#334155] hover:bg-[#EFF3F1]'
                      }`}
                    >
                      {t(item.labelKey)}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Rating */}
            <div>
              <label className="block text-sm font-medium text-[#0F172A]">
                {t('fbRatingLabel')}
              </label>
              <div
                className="mt-2.5 flex items-center gap-2"
                role="group"
                aria-label={t('fbRatingLabel')}
              >
                {[1, 2, 3, 4, 5].map((score) => {
                  const active = score <= rating;
                  return (
                    <button
                      key={score}
                      type="button"
                      aria-label={t('fbRatingAria', { score })}
                      aria-pressed={rating === score}
                      onClick={() => {
                        setRating(score);
                        setErrors((prev) => ({ ...prev, rating: '' }));
                      }}
                      className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#E2E8E4] bg-[#FFFFFF] hover:bg-[#F7F9F8] transition-colors cursor-pointer"
                    >
                      <Star
                        className={`h-5 w-5 ${
                          active ? 'fill-[#D97706] text-[#D97706]' : 'text-[#94A3B8]'
                        }`}
                        aria-hidden="true"
                      />
                    </button>
                  );
                })}
                <span className="ml-2 text-sm font-medium text-[#475569] tabular-nums">
                  {rating} / 5
                </span>
              </div>
              {errors.rating && (
                <p role="alert" className="mt-1.5 text-xs font-medium text-[#B91C1C]">
                  {errors.rating}
                </p>
              )}
            </div>

            {/* Name & Email */}
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="fb-name" className="block text-sm font-medium text-[#0F172A]">
                  {t('fbNameLabel')}
                </label>
                <input
                  id="fb-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={t('fbNamePlaceholder')}
                  maxLength={120}
                  className="mt-1.5 w-full rounded-lg border border-[#CBD5CE] bg-[#FFFFFF] px-3.5 py-2.5 text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#047857] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="fb-email" className="block text-sm font-medium text-[#0F172A]">
                  {t('fbEmailLabel')}
                </label>
                <input
                  id="fb-email"
                  type="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (errors.email) setErrors((prev) => ({ ...prev, email: '' }));
                  }}
                  placeholder={t('fbEmailPlaceholder')}
                  aria-invalid={Boolean(errors.email)}
                  className={`mt-1.5 w-full rounded-lg border bg-[#FFFFFF] px-3.5 py-2.5 text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none ${
                    errors.email
                      ? 'border-[#DC2626] focus:border-[#DC2626]'
                      : 'border-[#CBD5CE] focus:border-[#047857]'
                  }`}
                />
                {errors.email ? (
                  <p role="alert" className="mt-1.5 text-xs font-medium text-[#B91C1C]">
                    {errors.email}
                  </p>
                ) : (
                  <p className="mt-1.5 text-xs text-[#64748B]">{t('fbEmailHint')}</p>
                )}
              </div>
            </div>

            {/* Message */}
            <div>
              <div className="flex items-baseline justify-between gap-2">
                <label htmlFor="fb-message" className="block text-sm font-medium text-[#0F172A]">
                  {t('fbMessageLabel')}
                </label>
                <span className="text-xs text-[#64748B] tabular-nums">
                  {t('fbCharCount', { count: message.length })}
                </span>
              </div>
              <textarea
                id="fb-message"
                rows={5}
                value={message}
                maxLength={1500}
                onChange={(e) => {
                  setMessage(e.target.value);
                  if (errors.message) setErrors((prev) => ({ ...prev, message: '' }));
                }}
                placeholder={t('fbMessagePlaceholder')}
                aria-invalid={Boolean(errors.message)}
                className={`mt-1.5 w-full rounded-lg border bg-[#FFFFFF] px-3.5 py-2.5 text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none resize-y ${
                  errors.message
                    ? 'border-[#DC2626] focus:border-[#DC2626]'
                    : 'border-[#CBD5CE] focus:border-[#047857]'
                }`}
              />
              {errors.message && (
                <p role="alert" className="mt-1.5 text-xs font-medium text-[#B91C1C]">
                  {errors.message}
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full sm:w-auto inline-flex items-center justify-center rounded-lg bg-[#047857] px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#065F46] disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
            >
              {submitting ? t('fbSubmittingBtn') : t('fbSubmitBtn')}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
