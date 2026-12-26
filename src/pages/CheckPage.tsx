import { useState, type FormEvent } from 'react';
import { ArrowLeft, ArrowRight, Check } from 'lucide-react';
import {
  EDUCATION_LEVELS,
  INDIAN_STATES,
  OCCUPATIONS,
  SOCIAL_CATEGORIES,
  SPECIAL_CATEGORIES,
} from '../types/scheme';
import { ApiError, submitEligibilityCheckApi } from '../lib/api';
import { useI18n } from '../lib/i18n';
import { queryToProfile } from '../lib/matcher';
import { validateAge, validateIncome } from '../lib/validation';

interface CheckPageProps {
  initialQuery?: string;
  onComplete: (query: string) => void;
}

interface FormState {
  age: string;
  gender: string;
  state: string;
  category: string;
  education: string;
  occupation: string;
  income: string;
  special: string[];
}

function buildInitialState(query?: string): FormState {
  if (query) {
    const parsed = queryToProfile(query);
    if (parsed) {
      return {
        age: parsed.age != null ? String(parsed.age) : '',
        gender: parsed.gender,
        state: parsed.state || 'All states',
        category: parsed.category,
        education: parsed.education,
        occupation: parsed.occupation,
        income: parsed.income != null ? String(parsed.income) : '',
        special: parsed.special || [],
      };
    }
  }
  return {
    age: '',
    gender: '',
    state: 'All states',
    category: '',
    education: '',
    occupation: '',
    income: '',
    special: [],
  };
}

export function CheckPage({ initialQuery, onComplete }: CheckPageProps) {
  const { t, tOption, tError } = useI18n();
  const [step, setStep] = useState(0);
  const [form, setForm] = useState<FormState>(() => buildInitialState(initialQuery));
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const steps = [t('stepBasics'), t('stepBackground'), t('stepReview')] as const;

  const sampleProfiles: Array<{ label: string; data: FormState }> = [
    {
      label: t('sampleStudent'),
      data: {
        age: '20',
        gender: 'Female',
        state: 'Maharashtra',
        category: 'OBC',
        education: '12th pass / appearing',
        occupation: 'Student',
        income: '3.5',
        special: [],
      },
    },
    {
      label: t('sampleFarmer'),
      data: {
        age: '44',
        gender: 'Male',
        state: 'Uttar Pradesh',
        category: 'General',
        education: '10th pass',
        occupation: 'Farmer',
        income: '1.8',
        special: ['BPL / Antyodaya'],
      },
    },
    {
      label: t('sampleEntrepreneur'),
      data: {
        age: '32',
        gender: 'Female',
        state: 'Tamil Nadu',
        category: 'SC',
        education: 'Graduate',
        occupation: 'Self-employed / Business',
        income: '4.0',
        special: [],
      },
    },
  ];

  const update = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setFormError(null);
    setForm((prev) => ({ ...prev, [key]: value }));

    if (key === 'age') {
      const str = String(value).trim();
      if (str === '') {
        setFieldErrors((prev) => ({ ...prev, age: '' }));
      } else {
        const check = validateAge(str);
        setFieldErrors((prev) => ({ ...prev, age: check.valid ? '' : check.error! }));
      }
      return;
    }

    if (key === 'income') {
      const str = String(value).trim();
      if (str === '') {
        setFieldErrors((prev) => ({ ...prev, income: '' }));
      } else {
        const check = validateIncome(str);
        setFieldErrors((prev) => ({ ...prev, income: check.valid ? '' : check.error! }));
      }
      return;
    }

    setFieldErrors((prev) => ({ ...prev, [key]: '' }));
  };

  const toggleSpecial = (item: string) => {
    setForm((prev) => ({
      ...prev,
      special: prev.special.includes(item)
        ? prev.special.filter((s) => s !== item)
        : [...prev.special, item],
    }));
  };

  const validateStep0 = (): boolean => {
    const errors: Record<string, string> = {};
    const ageCheck = validateAge(form.age);
    if (!ageCheck.valid) errors.age = ageCheck.error!;
    if (!form.gender) errors.gender = 'Please select a gender option to continue.';

    if (Object.keys(errors).length > 0) {
      setFieldErrors((prev) => ({ ...prev, ...errors }));
      setFormError(Object.values(errors)[0]);
      return false;
    }
    return true;
  };

  const validateStep1 = (): boolean => {
    const errors: Record<string, string> = {};
    if (!form.category) errors.category = 'Please choose a social category.';
    if (!form.education) {
      errors.education = 'Please select your highest completed or current education level.';
    }
    if (!form.occupation) errors.occupation = 'Please choose your primary occupation.';

    const incomeCheck = validateIncome(form.income);
    if (!incomeCheck.valid) errors.income = incomeCheck.error!;

    if (Object.keys(errors).length > 0) {
      setFieldErrors((prev) => ({ ...prev, ...errors }));
      setFormError(Object.values(errors)[0]);
      return false;
    }
    return true;
  };

  const handleNext = () => {
    setFormError(null);
    if (step === 0 && !validateStep0()) return;
    if (step === 1 && !validateStep1()) return;
    setStep((prev) => prev + 1);
  };

  const handleSubmit = async (e?: FormEvent) => {
    if (e) e.preventDefault();
    setFormError(null);

    if (step < steps.length - 1) {
      handleNext();
      return;
    }

    const ageCheck = validateAge(form.age);
    if (!ageCheck.valid) {
      setFieldErrors((prev) => ({ ...prev, age: ageCheck.error! }));
      setFormError(ageCheck.error!);
      setStep(0);
      return;
    }

    const incomeCheck = validateIncome(form.income);
    if (!incomeCheck.valid) {
      setFieldErrors((prev) => ({ ...prev, income: incomeCheck.error! }));
      setFormError(incomeCheck.error!);
      setStep(1);
      return;
    }

    if (!form.gender) {
      setStep(0);
      setFormError('Please select a gender option to continue.');
      return;
    }
    if (!form.category || !form.education || !form.occupation) {
      setStep(1);
      setFormError('Please complete all required background fields.');
      return;
    }

    setSubmitting(true);
    try {
      const result = await submitEligibilityCheckApi({
        age: form.age,
        gender: form.gender,
        category: form.category,
        income: form.income,
        education: form.education,
        occupation: form.occupation,
        state: form.state,
        special: form.special,
      });
      onComplete(result.query);
    } catch (err) {
      if (err instanceof ApiError) {
        setFieldErrors((prev) => ({ ...prev, ...err.fieldErrors }));
        setFormError(err.message);
        if (err.fieldErrors.age || err.fieldErrors.gender) {
          setStep(0);
        } else if (
          err.fieldErrors.income ||
          err.fieldErrors.category ||
          err.fieldErrors.education ||
          err.fieldErrors.occupation
        ) {
          setStep(1);
        }
      } else {
        setFormError(t('errUnableCheck'));
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl px-5 sm:px-8 py-10 sm:py-14">
      <div className="max-w-xl">
        <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#0F172A]">
          {t('checkTitle')}
        </h1>
        <p className="mt-2.5 text-sm sm:text-base text-[#475569]">{t('checkSubtitle')}</p>
      </div>

      {/* Quick sample profiles */}
      <div className="mt-6 flex flex-wrap items-center gap-2 text-xs">
        <span className="text-[#64748B] mr-1">{t('checkTryExample')}</span>
        {sampleProfiles.map((sample) => (
          <button
            key={sample.label}
            type="button"
            onClick={() => {
              setForm(sample.data);
              setFieldErrors({});
              setFormError(null);
              setStep(2);
            }}
            className="rounded-md border border-[#E2E8E4] bg-[#FFFFFF] px-3 py-1.5 font-medium text-[#334155] hover:border-[#047857] hover:text-[#047857] transition-colors cursor-pointer whitespace-nowrap"
          >
            {sample.label}
          </button>
        ))}
      </div>

      {/* Step progress */}
      <ol
        aria-label="Eligibility check steps"
        className="mt-8 flex items-center gap-3 sm:gap-5 border-b border-[#E2E8E4] pb-5"
      >
        {steps.map((label, idx) => {
          const isCurrent = idx === step;
          const isDone = idx < step;
          return (
            <li key={label} className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  if (idx <= step) {
                    setFormError(null);
                    setStep(idx);
                  }
                }}
                disabled={idx > step}
                className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-semibold tabular-nums transition-colors ${
                  isDone
                    ? 'bg-[#047857] text-white cursor-pointer'
                    : isCurrent
                      ? 'bg-[#0F172A] text-white'
                      : 'border border-[#CBD5CE] bg-[#FFFFFF] text-[#64748B]'
                }`}
                aria-current={isCurrent ? 'step' : undefined}
              >
                {isDone ? <Check className="h-3.5 w-3.5" /> : idx + 1}
              </button>
              <span
                className={`text-sm whitespace-nowrap ${
                  isCurrent
                    ? 'font-semibold text-[#0F172A]'
                    : isDone
                      ? 'font-medium text-[#047857]'
                      : 'text-[#64748B]'
                }`}
              >
                {label}
              </span>
              {idx < steps.length - 1 && (
                <span className="hidden sm:inline-block h-px w-8 bg-[#E2E8E4] ml-2" aria-hidden="true" />
              )}
            </li>
          );
        })}
      </ol>

      {/* Form surface */}
      <form
        noValidate
        onSubmit={handleSubmit}
        className="mt-8 rounded-xl border border-[#E2E8E4] bg-[#FFFFFF] p-6 sm:p-8"
      >
        {step === 0 && (
          <div className="space-y-6">
            <div>
              <label
                htmlFor="age-input"
                className="block text-sm font-semibold text-[#0F172A] mb-2"
              >
                {t('labelAge')}
              </label>
              <input
                id="age-input"
                name="age"
                type="number"
                step="1"
                inputMode="numeric"
                value={form.age}
                onChange={(e) => update('age', e.target.value)}
                placeholder={t('placeholderAge')}
                aria-invalid={Boolean(fieldErrors.age)}
                aria-describedby={fieldErrors.age ? 'age-error' : undefined}
                className={`w-full max-w-[200px] rounded-lg border bg-[#FFFFFF] px-3.5 py-2.5 text-sm text-[#0F172A] tabular-nums placeholder:text-[#94A3B8] focus:outline-none ${
                  fieldErrors.age
                    ? 'border-[#DC2626] focus:border-[#DC2626]'
                    : 'border-[#CBD5CE] focus:border-[#047857]'
                }`}
              />
              {fieldErrors.age && (
                <p id="age-error" role="alert" className="mt-1.5 text-xs font-medium text-[#B91C1C]">
                  {tError(fieldErrors.age)}
                </p>
              )}
            </div>

            <div>
              <span className="block text-sm font-semibold text-[#0F172A] mb-2">
                {t('labelGender')}
              </span>
              <div className="flex flex-wrap gap-2">
                {(['Male', 'Female', 'Other'] as const).map((option) => (
                  <button
                    key={option}
                    type="button"
                    aria-pressed={form.gender === option}
                    onClick={() => update('gender', option)}
                    className={`rounded-lg border px-4 py-2 text-sm font-medium transition-colors cursor-pointer ${
                      form.gender === option
                        ? 'border-[#047857] bg-[#047857] text-white'
                        : 'border-[#CBD5CE] bg-[#FFFFFF] text-[#334155] hover:bg-[#EFF3F1]'
                    }`}
                  >
                    {tOption(option)}
                  </button>
                ))}
              </div>
              {fieldErrors.gender && (
                <p role="alert" className="mt-1.5 text-xs font-medium text-[#B91C1C]">
                  {tError(fieldErrors.gender)}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="state-select"
                className="block text-sm font-semibold text-[#0F172A] mb-2"
              >
                {t('labelState')}
              </label>
              <select
                id="state-select"
                value={form.state}
                onChange={(e) => update('state', e.target.value)}
                className="w-full max-w-sm rounded-lg border border-[#CBD5CE] bg-[#FFFFFF] px-3.5 py-2.5 text-sm text-[#0F172A] focus:border-[#047857] focus:outline-none"
              >
                {INDIAN_STATES.map((st) => (
                  <option key={st} value={st}>
                    {tOption(st)}
                  </option>
                ))}
              </select>
              <p className="mt-1.5 text-xs text-[#64748B]">{t('hintState')}</p>
            </div>
          </div>
        )}

        {step === 1 && (
          <div className="space-y-6">
            <div>
              <span className="block text-sm font-semibold text-[#0F172A] mb-2">
                {t('labelSocialCategory')}
              </span>
              <div className="flex flex-wrap gap-2">
                {SOCIAL_CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    aria-pressed={form.category === cat}
                    onClick={() => update('category', cat)}
                    className={`rounded-lg border px-4 py-2 text-sm font-medium transition-colors cursor-pointer ${
                      form.category === cat
                        ? 'border-[#047857] bg-[#047857] text-white'
                        : 'border-[#CBD5CE] bg-[#FFFFFF] text-[#334155] hover:bg-[#EFF3F1]'
                    }`}
                  >
                    {tOption(cat)}
                  </button>
                ))}
              </div>
              {fieldErrors.category && (
                <p role="alert" className="mt-1.5 text-xs font-medium text-[#B91C1C]">
                  {tError(fieldErrors.category)}
                </p>
              )}
            </div>

            <div className="grid sm:grid-cols-2 gap-6">
              <div>
                <label
                  htmlFor="education-select"
                  className="block text-sm font-semibold text-[#0F172A] mb-2"
                >
                  {t('labelEducation')}
                </label>
                <select
                  id="education-select"
                  value={form.education}
                  onChange={(e) => update('education', e.target.value)}
                  className="w-full rounded-lg border border-[#CBD5CE] bg-[#FFFFFF] px-3.5 py-2.5 text-sm text-[#0F172A] focus:border-[#047857] focus:outline-none"
                >
                  <option value="">{t('selectEducation')}</option>
                  {EDUCATION_LEVELS.map((ed) => (
                    <option key={ed} value={ed}>
                      {tOption(ed)}
                    </option>
                  ))}
                </select>
                {fieldErrors.education && (
                  <p role="alert" className="mt-1.5 text-xs font-medium text-[#B91C1C]">
                    {tError(fieldErrors.education)}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="occupation-select"
                  className="block text-sm font-semibold text-[#0F172A] mb-2"
                >
                  {t('labelOccupation')}
                </label>
                <select
                  id="occupation-select"
                  value={form.occupation}
                  onChange={(e) => update('occupation', e.target.value)}
                  className="w-full rounded-lg border border-[#CBD5CE] bg-[#FFFFFF] px-3.5 py-2.5 text-sm text-[#0F172A] focus:border-[#047857] focus:outline-none"
                >
                  <option value="">{t('selectOccupation')}</option>
                  {OCCUPATIONS.map((occ) => (
                    <option key={occ} value={occ}>
                      {tOption(occ)}
                    </option>
                  ))}
                </select>
                {fieldErrors.occupation && (
                  <p role="alert" className="mt-1.5 text-xs font-medium text-[#B91C1C]">
                    {tError(fieldErrors.occupation)}
                  </p>
                )}
              </div>
            </div>

            <div>
              <label
                htmlFor="income-input"
                className="block text-sm font-semibold text-[#0F172A] mb-2"
              >
                {t('labelIncome')}
              </label>
              <input
                id="income-input"
                name="income"
                type="number"
                step="any"
                inputMode="decimal"
                value={form.income}
                onChange={(e) => update('income', e.target.value)}
                placeholder={t('placeholderIncome')}
                aria-invalid={Boolean(fieldErrors.income)}
                aria-describedby={fieldErrors.income ? 'income-error' : undefined}
                className={`w-full max-w-[200px] rounded-lg border bg-[#FFFFFF] px-3.5 py-2.5 text-sm text-[#0F172A] tabular-nums placeholder:text-[#94A3B8] focus:outline-none ${
                  fieldErrors.income
                    ? 'border-[#DC2626] focus:border-[#DC2626]'
                    : 'border-[#CBD5CE] focus:border-[#047857]'
                }`}
              />
              {fieldErrors.income && (
                <p
                  id="income-error"
                  role="alert"
                  className="mt-1.5 text-xs font-medium text-[#B91C1C]"
                >
                  {tError(fieldErrors.income)}
                </p>
              )}
              <p className="mt-1.5 text-xs text-[#64748B]">{t('hintIncome')}</p>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-6">
            <div>
              <span className="block text-sm font-semibold text-[#0F172A] mb-2">
                {t('labelSpecial')}
              </span>
              <div className="flex flex-wrap gap-2">
                {SPECIAL_CATEGORIES.map((item) => {
                  const active = form.special.includes(item);
                  return (
                    <button
                      key={item}
                      type="button"
                      aria-pressed={active}
                      onClick={() => toggleSpecial(item)}
                      className={`rounded-lg border px-3.5 py-2 text-sm font-medium transition-colors cursor-pointer ${
                        active
                          ? 'border-[#047857] bg-[#047857] text-white'
                          : 'border-[#CBD5CE] bg-[#FFFFFF] text-[#334155] hover:bg-[#EFF3F1]'
                      }`}
                    >
                      {tOption(item)}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="pt-5 border-t border-[#E2E8E4]">
              <h2 className="text-sm font-semibold text-[#0F172A] mb-3">
                {t('reviewHeading')}
              </h2>
              <dl className="grid grid-cols-2 sm:grid-cols-4 gap-x-6 gap-y-4 text-sm">
                <div>
                  <dt className="text-xs text-[#64748B]">{t('labelAge')}</dt>
                  <dd className="mt-0.5 font-medium text-[#0F172A] tabular-nums">
                    {form.age || '—'} {t('reviewYears')}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[#64748B]">{t('labelGender')}</dt>
                  <dd className="mt-0.5 font-medium text-[#0F172A]">
                    {form.gender ? tOption(form.gender) : '—'}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[#64748B]">{t('labelSocialCategory')}</dt>
                  <dd className="mt-0.5 font-medium text-[#0F172A]">
                    {form.category ? tOption(form.category) : '—'}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[#64748B]">{t('labelIncome')}</dt>
                  <dd className="mt-0.5 font-medium text-[#0F172A] tabular-nums">
                    ₹{form.income === '' ? '0' : form.income} {t('reviewLakhYr')}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[#64748B]">{t('labelEducation')}</dt>
                  <dd className="mt-0.5 font-medium text-[#0F172A]">
                    {form.education ? tOption(form.education) : '—'}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[#64748B]">{t('labelOccupation')}</dt>
                  <dd className="mt-0.5 font-medium text-[#0F172A]">
                    {form.occupation ? tOption(form.occupation) : '—'}
                  </dd>
                </div>
                <div className="col-span-2">
                  <dt className="text-xs text-[#64748B]">{t('labelState')}</dt>
                  <dd className="mt-0.5 font-medium text-[#0F172A]">{tOption(form.state)}</dd>
                </div>
                {form.special.length > 0 && (
                  <div className="col-span-2 sm:col-span-4">
                    <dt className="text-xs text-[#64748B]">{t('reviewPriority')}</dt>
                    <dd className="mt-0.5 font-medium text-[#0F172A]">
                      {form.special.map((s) => tOption(s)).join(', ')}
                    </dd>
                  </div>
                )}
              </dl>
            </div>
          </div>
        )}

        {formError && (
          <p role="alert" className="mt-5 text-sm font-medium text-[#B91C1C]">
            {tError(formError)}
          </p>
        )}

        <div className="mt-8 pt-6 border-t border-[#E2E8E4] flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => {
              setFormError(null);
              setStep((prev) => Math.max(0, prev - 1));
            }}
            disabled={step === 0 || submitting}
            className="inline-flex items-center gap-1.5 rounded-lg px-4 py-2.5 text-sm font-medium text-[#334155] hover:bg-[#EFF3F1] disabled:opacity-40 disabled:pointer-events-none transition-colors cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            {t('btnBack')}
          </button>

          {step < steps.length - 1 ? (
            <button
              type="button"
              onClick={handleNext}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F172A] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1E293B] transition-colors cursor-pointer"
            >
              {t('btnContinue')}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          ) : (
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#047857] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#065F46] disabled:opacity-60 transition-colors cursor-pointer"
            >
              {submitting ? t('btnChecking') : t('btnSeeMatches')}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>
      </form>
    </div>
  );
}
