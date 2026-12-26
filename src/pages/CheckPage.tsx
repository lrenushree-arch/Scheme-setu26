import { useState, type FormEvent } from 'react';
import { ArrowLeft, ArrowRight, Check, RotateCcw } from 'lucide-react';
import {
  COURSE_OPTIONS,
  EDUCATION_LEVELS,
  INDIAN_STATES,
  INSTITUTION_TYPES,
  OCCUPATIONS,
  SOCIAL_CATEGORIES,
  SPECIAL_CATEGORIES,
  YEAR_OF_STUDY_OPTIONS,
} from '../types/scheme';
import { EDUCATION_LEVEL_GUIDANCE } from '../data/educationInfo';
import { ApiError, submitEligibilityCheckApi } from '../lib/api';
import { useI18n } from '../lib/i18n';
import { queryToProfile } from '../lib/matcher';
import {
  cgpaToPercent,
  validateAge,
  validateCgpa,
  validateIncome,
  validateMarksPercent,
} from '../lib/validation';

interface CheckPageProps {
  initialQuery?: string;
  onComplete: (query: string) => void;
}

interface FormState {
  studentName: string;
  age: string;
  gender: string;
  state: string;
  domicileState: string;
  sameAsResidence: boolean;
  income: string;
  education: string;
  occupation: string;
  course: string;
  yearOfStudy: string;
  institutionType: string;
  marksPercent: string;
  cgpa: string;
  scoreScale: 'percent' | 'cgpa';
  category: string;
  special: string[];
}

function emptyState(): FormState {
  return {
    studentName: '',
    age: '',
    gender: '',
    state: 'All states',
    domicileState: 'All states',
    sameAsResidence: true,
    income: '',
    education: '',
    occupation: '',
    course: '',
    yearOfStudy: '',
    institutionType: '',
    marksPercent: '',
    cgpa: '',
    scoreScale: 'percent',
    category: '',
    special: [],
  };
}

function buildInitialState(query?: string): FormState {
  if (query) {
    const parsed = queryToProfile(query);
    if (parsed) {
      const stateVal = parsed.state || 'All states';
      const domVal = parsed.domicileState || stateVal;
      const inferredScale: 'percent' | 'cgpa' =
        parsed.scoreScale === 'cgpa' || (parsed.marksPercent == null && parsed.cgpa != null)
          ? 'cgpa'
          : 'percent';
      return {
        studentName: parsed.studentName || '',
        age: parsed.age != null ? String(parsed.age) : '',
        gender: parsed.gender,
        state: stateVal,
        domicileState: domVal,
        sameAsResidence: domVal === stateVal,
        income: parsed.income != null ? String(parsed.income) : '',
        education: parsed.education,
        occupation: parsed.occupation,
        course: parsed.course || '',
        yearOfStudy: parsed.yearOfStudy || '',
        institutionType: parsed.institutionType || '',
        marksPercent:
          parsed.marksPercent != null && Number.isFinite(parsed.marksPercent)
            ? String(parsed.marksPercent)
            : '',
        cgpa:
          parsed.cgpa != null && Number.isFinite(parsed.cgpa) ? String(parsed.cgpa) : '',
        scoreScale: inferredScale,
        category: parsed.category,
        special: parsed.special || [],
      };
    }
  }
  return emptyState();
}

const STEP_TITLES = [
  'Personal & Domicile',
  'Family Income',
  'Academic Profile',
  'Category & Specifics',
] as const;

const SAMPLE_PROFILES: Array<{ label: string; data: FormState }> = [
  {
    label: 'Karnataka UG Engg (Female, SC, ₹1.8L)',
    data: {
      studentName: 'Ananya K.',
      age: '19',
      gender: 'Female',
      state: 'Karnataka',
      domicileState: 'Karnataka',
      sameAsResidence: true,
      income: '1.8',
      education: '12th pass / appearing',
      occupation: 'Student',
      course: 'Engineering / B.E. / B.Tech',
      yearOfStudy: '1st year',
      institutionType: 'Private (AICTE / UGC recognized)',
      marksPercent: '82',
      cgpa: '',
      scoreScale: 'percent',
      category: 'SC',
      special: [],
    },
  },
  {
    label: '₹0 Income Diploma Student',
    data: {
      studentName: '',
      age: '18',
      gender: 'Male',
      state: 'Karnataka',
      domicileState: 'Karnataka',
      sameAsResidence: true,
      income: '0',
      education: '10th pass',
      occupation: 'Student',
      course: 'Diploma / Polytechnic',
      yearOfStudy: '1st year',
      institutionType: 'Government / Govt.-Aided',
      marksPercent: '74',
      cgpa: '',
      scoreScale: 'percent',
      category: 'OBC',
      special: ['BPL / Antyodaya'],
    },
  },
  {
    label: 'Class 12 Top Merit (B.Sc, 96%)',
    data: {
      studentName: '',
      age: '18',
      gender: 'Female',
      state: 'Maharashtra',
      domicileState: 'Maharashtra',
      sameAsResidence: true,
      income: '3.5',
      education: '12th pass / appearing',
      occupation: 'Student',
      course: 'Basic & Natural Science (B.Sc. / M.Sc.)',
      yearOfStudy: '1st year',
      institutionType: 'Government / Govt.-Aided',
      marksPercent: '96',
      cgpa: '',
      scoreScale: 'percent',
      category: 'General',
      special: [],
    },
  },
];

export function CheckPage({ initialQuery, onComplete }: CheckPageProps) {
  const { t, tOption, tError } = useI18n();
  const [step, setStep] = useState(0);
  const [form, setForm] = useState<FormState>(() => buildInitialState(initialQuery));
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const update = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setFormError(null);
    setForm((prev) => {
      const next = { ...prev, [key]: value };
      if (key === 'state' && prev.sameAsResidence) {
        next.domicileState = String(value);
      }
      return next;
    });

    if (key === 'age') {
      const str = String(value).trim();
      if (str === '') {
        setFieldErrors((prev) => ({ ...prev, age: '' }));
      } else {
        const check = validateAge(str);
        setFieldErrors((prev) => ({ ...prev, age: check.valid ? '' : check.error! }));
      }
    } else if (key === 'income') {
      const str = String(value).trim();
      if (str === '') {
        setFieldErrors((prev) => ({ ...prev, income: '' }));
      } else {
        const check = validateIncome(str);
        setFieldErrors((prev) => ({ ...prev, income: check.valid ? '' : check.error! }));
      }
    } else if (key === 'marksPercent') {
      const str = String(value).trim();
      if (str === '') {
        setFieldErrors((prev) => ({ ...prev, marksPercent: '' }));
      } else {
        const check = validateMarksPercent(str);
        setFieldErrors((prev) => ({
          ...prev,
          marksPercent: check.valid ? '' : check.error!,
        }));
      }
    } else if (key === 'cgpa') {
      const str = String(value).trim();
      if (str === '') {
        setFieldErrors((prev) => ({ ...prev, cgpa: '' }));
      } else {
        const check = validateCgpa(str);
        setFieldErrors((prev) => ({
          ...prev,
          cgpa: check.valid ? '' : check.error!,
        }));
      }
    } else if (key === 'scoreScale') {
      setFieldErrors((prev) => ({ ...prev, marksPercent: '', cgpa: '' }));
    } else {
      setFieldErrors((prev) => ({ ...prev, [key]: '' }));
    }
  };

  const toggleSameAsResidence = (checked: boolean) => {
    setForm((prev) => ({
      ...prev,
      sameAsResidence: checked,
      domicileState: checked ? prev.state : prev.domicileState,
    }));
  };

  const toggleSpecial = (item: string) => {
    setForm((prev) => ({
      ...prev,
      special: prev.special.includes(item)
        ? prev.special.filter((s) => s !== item)
        : [...prev.special, item],
    }));
  };

  const applySample = (data: FormState) => {
    setForm(data);
    setFieldErrors({});
    setFormError(null);
  };

  const handleReset = () => {
    setForm(emptyState());
    setFieldErrors({});
    setFormError(null);
    setStep(0);
  };

  const validateStep = (idx: number): boolean => {
    const errors: Record<string, string> = {};
    if (idx === 0) {
      const ageCheck = validateAge(form.age);
      if (!ageCheck.valid) errors.age = ageCheck.error!;
      if (!form.gender) errors.gender = 'Please select a gender option to continue.';
    } else if (idx === 1) {
      const incomeCheck = validateIncome(form.income);
      if (!incomeCheck.valid) errors.income = incomeCheck.error!;
    } else if (idx === 2) {
      if (!form.education) {
        errors.education = 'Please select your highest completed or current education level.';
      }
      if (!form.occupation) {
        errors.occupation = 'Please select your current occupation.';
      }
      if (form.scoreScale === 'percent' && form.marksPercent.trim() !== '') {
        const check = validateMarksPercent(form.marksPercent);
        if (!check.valid) errors.marksPercent = check.error!;
      }
      if (form.scoreScale === 'cgpa' && form.cgpa.trim() !== '') {
        const check = validateCgpa(form.cgpa);
        if (!check.valid) errors.cgpa = check.error!;
      }
    } else if (idx === 3) {
      if (!form.category) errors.category = 'Please select your social category.';
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors((prev) => ({ ...prev, ...errors }));
      return false;
    }
    return true;
  };

  const goToStep = (target: number) => {
    if (target <= step) {
      setFormError(null);
      setStep(target);
      return;
    }
    for (let i = step; i < target; i++) {
      if (!validateStep(i)) {
        setStep(i);
        return;
      }
    }
    setFormError(null);
    setStep(target);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (step < 3) {
      if (validateStep(step)) {
        setStep((prev) => prev + 1);
      }
      return;
    }

    for (let i = 0; i <= 3; i++) {
      if (!validateStep(i)) {
        setStep(i);
        return;
      }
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
      const finalParams = new URLSearchParams(result.query);
      if (form.studentName.trim()) finalParams.set('name', form.studentName.trim());
      const effectiveDomicile = form.sameAsResidence ? form.state : form.domicileState;
      if (effectiveDomicile && effectiveDomicile !== 'All states') {
        finalParams.set('domicile', effectiveDomicile);
      }
      if (form.course) finalParams.set('course', form.course);
      if (form.yearOfStudy) finalParams.set('year', form.yearOfStudy);
      if (form.institutionType) finalParams.set('inst', form.institutionType);
      finalParams.set('scale', form.scoreScale);
      if (form.scoreScale === 'cgpa') {
        if (form.cgpa.trim() !== '') {
          finalParams.set('cgpa', form.cgpa.trim());
        }
      } else if (form.marksPercent.trim() !== '') {
        finalParams.set('marks', form.marksPercent.trim());
      }
      onComplete(finalParams.toString());
    } catch (err) {
      if (err instanceof ApiError) {
        setFieldErrors((prev) => ({ ...prev, ...err.fieldErrors }));
        setFormError(err.message);
        if (err.fieldErrors.age || err.fieldErrors.gender) {
          setStep(0);
        } else if (err.fieldErrors.income) {
          setStep(1);
        } else if (err.fieldErrors.education || err.fieldErrors.occupation) {
          setStep(2);
        } else if (err.fieldErrors.category) {
          setStep(3);
        }
      } else {
        setFormError(t('errUnableCheck'));
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-5 sm:px-8 py-10 sm:py-12">
      {/* Header row with Reset Form */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-6 border-b border-[#E2E8E4]">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-[#0F172A]">
            Student Eligibility Profile
          </h1>
          <p className="mt-1.5 text-sm text-[#475569]">
            Provide only the criteria required to evaluate verified scholarship rules across NSP, Karnataka SSP, AICTE, and foundation programmes.
          </p>
        </div>

        <button
          type="button"
          onClick={handleReset}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#CBD5CE] bg-[#FFFFFF] px-3.5 py-2 text-xs font-semibold text-[#334155] hover:bg-[#EFF3F1] transition-colors cursor-pointer self-start whitespace-nowrap shrink-0"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          Reset Form
        </button>
      </div>

      {/* Quick sample profiles */}
      <div className="mt-5 flex flex-wrap items-center gap-2 text-xs">
        <span className="text-[#64748B] font-medium mr-1">Quick sample profiles:</span>
        {SAMPLE_PROFILES.map((sample) => (
          <button
            key={sample.label}
            type="button"
            onClick={() => applySample(sample.data)}
            className="rounded-lg border border-[#CBE7DC] bg-[#ECFDF5] px-3 py-1.5 text-xs font-semibold text-[#065F46] hover:bg-[#D1FAE5] transition-colors cursor-pointer whitespace-nowrap"
          >
            {sample.label}
          </button>
        ))}
      </div>

      {/* 4-Step numbered bar */}
      <nav
        aria-label="Eligibility profile steps"
        className="mt-6 grid grid-cols-2 md:grid-cols-4 gap-2.5"
      >
        {STEP_TITLES.map((title, index) => {
          const active = index === step;
          const completed = index < step;
          return (
            <button
              key={title}
              type="button"
              onClick={() => goToStep(index)}
              aria-current={active ? 'step' : undefined}
              className={`flex items-center gap-2.5 rounded-lg border px-3 py-2.5 text-left transition-colors cursor-pointer ${
                active
                  ? 'border-[#047857] bg-[#FFFFFF] text-[#0F172A]'
                  : completed
                    ? 'border-[#A7F3D0] bg-[#ECFDF5]/60 text-[#065F46]'
                    : 'border-[#E2E8E4] bg-[#FFFFFF] text-[#64748B] hover:border-[#CBD5CE] hover:text-[#0F172A]'
              }`}
            >
              <span
                className={`inline-flex h-6 w-6 items-center justify-center rounded-md text-xs font-bold tabular-nums shrink-0 ${
                  active
                    ? 'bg-[#047857] text-white'
                    : completed
                      ? 'bg-[#065F46] text-white'
                      : 'bg-[#EFF3F1] text-[#475569]'
                }`}
              >
                {completed ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : index + 1}
              </span>
              <span className="text-xs font-semibold leading-tight">{title}</span>
            </button>
          );
        })}
      </nav>

      {/* Main form card */}
      <form
        noValidate
        onSubmit={handleSubmit}
        className="mt-6 rounded-xl border border-[#E2E8E4] bg-[#FFFFFF] p-6 sm:p-8 space-y-6"
      >
        {formError && (
          <div
            role="alert"
            className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-sm font-medium text-[#B91C1C]"
          >
            {tError(formError)}
          </div>
        )}

        {/* STEP 1: Personal & Domicile */}
        {step === 0 && (
          <div className="space-y-6">
            <div>
              <label
                htmlFor="student-name"
                className="block text-sm font-semibold text-[#0F172A] mb-1.5"
              >
                Student Name <span className="font-normal text-[#64748B]">(optional)</span>
              </label>
              <input
                id="student-name"
                type="text"
                value={form.studentName}
                maxLength={100}
                onChange={(e) => update('studentName', e.target.value)}
                placeholder="e.g. Ananya K."
                className="w-full rounded-lg border border-[#CBD5CE] bg-[#FFFFFF] px-3.5 py-2.5 text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#047857] focus:outline-none"
              />
            </div>

            <div className="grid sm:grid-cols-2 gap-6">
              <div>
                <label
                  htmlFor="age-input"
                  className="block text-sm font-semibold text-[#0F172A] mb-1.5"
                >
                  {t('labelAge')} <span className="text-[#B91C1C]">*</span>
                </label>
                <input
                  id="age-input"
                  name="age"
                  type="number"
                  step="1"
                  inputMode="numeric"
                  value={form.age}
                  onChange={(e) => update('age', e.target.value)}
                  placeholder="e.g. 19"
                  aria-invalid={Boolean(fieldErrors.age)}
                  aria-describedby={fieldErrors.age ? 'age-error' : undefined}
                  className={`w-full rounded-lg border bg-[#FFFFFF] px-3.5 py-2.5 text-sm text-[#0F172A] tabular-nums placeholder:text-[#94A3B8] focus:outline-none ${
                    fieldErrors.age
                      ? 'border-[#DC2626] focus:border-[#DC2626]'
                      : 'border-[#CBD5CE] focus:border-[#047857]'
                  }`}
                />
                {fieldErrors.age ? (
                  <p id="age-error" role="alert" className="mt-1.5 text-xs font-medium text-[#B91C1C]">
                    {tError(fieldErrors.age)}
                  </p>
                ) : (
                  <p className="mt-1.5 text-xs text-[#64748B]">
                    Whole number greater than 0, used to verify exact age against scholarship limits.
                  </p>
                )}
              </div>

              <div>
                <span className="block text-sm font-semibold text-[#0F172A] mb-1.5">
                  {t('labelGender')} <span className="text-[#B91C1C]">*</span>
                </span>
                <div className="flex flex-wrap gap-2">
                  {(['Female', 'Male', 'Other'] as const).map((g) => {
                    const active = form.gender === g;
                    return (
                      <button
                        key={g}
                        type="button"
                        aria-pressed={active}
                        onClick={() => update('gender', g)}
                        className={`rounded-lg border px-4 py-2 text-sm font-medium transition-colors cursor-pointer ${
                          active
                            ? 'border-[#047857] bg-[#047857] text-white'
                            : 'border-[#CBD5CE] bg-[#FFFFFF] text-[#334155] hover:bg-[#EFF3F1]'
                        }`}
                      >
                        {tOption(g)}
                      </button>
                    );
                  })}
                </div>
                {fieldErrors.gender && (
                  <p role="alert" className="mt-1.5 text-xs font-medium text-[#B91C1C]">
                    {tError(fieldErrors.gender)}
                  </p>
                )}
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-6 pt-2 border-t border-[#EFF3F1]">
              <div>
                <label
                  htmlFor="state-select"
                  className="block text-sm font-semibold text-[#0F172A] mb-1.5"
                >
                  State / UT of Residence <span className="text-[#B91C1C]">*</span>
                </label>
                <select
                  id="state-select"
                  value={form.state}
                  onChange={(e) => update('state', e.target.value)}
                  className="w-full rounded-lg border border-[#CBD5CE] bg-[#FFFFFF] px-3.5 py-2.5 text-sm text-[#0F172A] focus:border-[#047857] focus:outline-none"
                >
                  {INDIAN_STATES.map((st) => (
                    <option key={st} value={st}>
                      {tOption(st)}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <label
                    htmlFor="domicile-select"
                    className="block text-sm font-semibold text-[#0F172A]"
                  >
                    Permanent Domicile State
                  </label>
                  <label className="inline-flex items-center gap-1.5 text-xs text-[#334155] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.sameAsResidence}
                      onChange={(e) => toggleSameAsResidence(e.target.checked)}
                      className="h-3.5 w-3.5 rounded border-[#CBD5CE] text-[#047857] accent-[#047857]"
                    />
                    Same as residence
                  </label>
                </div>
                <select
                  id="domicile-select"
                  value={form.sameAsResidence ? form.state : form.domicileState}
                  disabled={form.sameAsResidence}
                  onChange={(e) => update('domicileState', e.target.value)}
                  className="w-full rounded-lg border border-[#CBD5CE] bg-[#FFFFFF] px-3.5 py-2.5 text-sm text-[#0F172A] disabled:bg-[#F7F9F8] disabled:text-[#64748B] focus:border-[#047857] focus:outline-none"
                >
                  {INDIAN_STATES.map((st) => (
                    <option key={st} value={st}>
                      {tOption(st)}
                    </option>
                  ))}
                </select>
                <p className="mt-1.5 text-xs text-[#64748B]">
                  Used to match state-domicile scholarships such as Karnataka SSP, Vidyasiri, and Ishan Uday.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* STEP 2: Family Income */}
        {step === 1 && (
          <div className="space-y-5">
            <div>
              <h2 className="font-display text-lg font-bold text-[#0F172A]">
                Annual Family Income
              </h2>
              <p className="mt-1 text-sm text-[#475569]">
                Enter total gross annual income from all family sources in <strong>₹ lakh per year</strong>. Enter <strong>0</strong> if the applicant currently has no family income.
              </p>
            </div>

            <div>
              <label
                htmlFor="income-input"
                className="block text-sm font-semibold text-[#0F172A] mb-1.5"
              >
                {t('labelIncome')} <span className="text-[#B91C1C]">*</span>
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
                className={`w-full max-w-[240px] rounded-lg border bg-[#FFFFFF] px-3.5 py-2.5 text-sm text-[#0F172A] tabular-nums placeholder:text-[#94A3B8] focus:outline-none ${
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

            <div className="rounded-lg border border-[#E2E8E4] bg-[#F7F9F8] p-4 text-xs text-[#475569] space-y-1.5">
              <p className="font-semibold text-[#0F172A]">Common scholarship income ceilings:</p>
              <p className="tabular-nums">• ≤ ₹1.0–2.5 lakh: Karnataka SSP / Vidyasiri, NSP Post-Matric, HDFC Parivartan ECSS</p>
              <p className="tabular-nums">• ≤ ₹3.5–4.5 lakh: NMMS, Central Sector College, ONGC (SC/ST), Ishan Uday, Sitaram Jindal</p>
              <p className="tabular-nums">• ≤ ₹6.0–8.0 lakh: Kotak Kanya, SBI Asha UG/PG, AICTE Pragati / Saksham / Swanath, PM Vidyalaxmi</p>
              <p className="tabular-nums">• ≤ ₹15.0 lakh: Reliance Foundation Undergraduate Scholarship</p>
            </div>
          </div>
        )}

        {/* STEP 3: Academic Profile */}
        {step === 2 && (
          <div className="space-y-6">
            <div>
              <h2 className="font-display text-lg font-bold text-[#0F172A]">Academic Profile</h2>
              <p className="mt-1 text-sm text-[#475569]">
                Specify your current education level, course stream, study year, and previous exam marks for accurate scholarship matching.
              </p>
            </div>

            <div className="grid sm:grid-cols-2 gap-6">
              <div>
                <label
                  htmlFor="education-select"
                  className="block text-sm font-semibold text-[#0F172A] mb-1.5"
                >
                  {t('labelEducation')} <span className="text-[#B91C1C]">*</span>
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
                {fieldErrors.education ? (
                  <p role="alert" className="mt-1.5 text-xs font-medium text-[#B91C1C]">
                    {tError(fieldErrors.education)}
                  </p>
                ) : (
                  form.education &&
                  EDUCATION_LEVEL_GUIDANCE[form.education] && (
                    <p className="mt-1.5 text-xs leading-relaxed text-[#475569]">
                      {EDUCATION_LEVEL_GUIDANCE[form.education]}
                    </p>
                  )
                )}
              </div>

              <div>
                <label
                  htmlFor="occupation-select"
                  className="block text-sm font-semibold text-[#0F172A] mb-1.5"
                >
                  {t('labelOccupation')} <span className="text-[#B91C1C]">*</span>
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

            <div className="rounded-xl border border-[#E2E8E4] bg-[#F7F9F8] p-4 sm:p-5 space-y-4">
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="course-select"
                    className="block text-xs font-semibold text-[#0F172A] mb-1.5"
                  >
                    Course / Stream
                  </label>
                  <select
                    id="course-select"
                    value={form.course}
                    onChange={(e) => update('course', e.target.value)}
                    className="w-full rounded-lg border border-[#CBD5CE] bg-[#FFFFFF] px-3 py-2.5 text-sm text-[#0F172A] focus:border-[#047857] focus:outline-none"
                  >
                    <option value="">Any / Not specified</option>
                    {COURSE_OPTIONS.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="year-select"
                    className="block text-xs font-semibold text-[#0F172A] mb-1.5"
                  >
                    Current year of study
                  </label>
                  <select
                    id="year-select"
                    value={form.yearOfStudy}
                    onChange={(e) => update('yearOfStudy', e.target.value)}
                    className="w-full rounded-lg border border-[#CBD5CE] bg-[#FFFFFF] px-3 py-2.5 text-sm text-[#0F172A] focus:border-[#047857] focus:outline-none"
                  >
                    <option value="">Any / Not specified</option>
                    {YEAR_OF_STUDY_OPTIONS.map((yr) => (
                      <option key={yr} value={yr}>
                        {yr}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="inst-select"
                    className="block text-xs font-semibold text-[#0F172A] mb-1.5"
                  >
                    Institution type
                  </label>
                  <select
                    id="inst-select"
                    value={form.institutionType}
                    onChange={(e) => update('institutionType', e.target.value)}
                    className="w-full rounded-lg border border-[#CBD5CE] bg-[#FFFFFF] px-3 py-2.5 text-sm text-[#0F172A] focus:border-[#047857] focus:outline-none"
                  >
                    <option value="">Any / Not specified</option>
                    {INSTITUTION_TYPES.map((inst) => (
                      <option key={inst} value={inst}>
                        {inst}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <label
                      htmlFor={form.scoreScale === 'cgpa' ? 'cgpa-input' : 'marks-input'}
                      className="block text-xs font-semibold text-[#0F172A]"
                    >
                      {form.scoreScale === 'cgpa' ? 'Previous CGPA (out of 10)' : 'Previous marks (%)'}
                    </label>
                    <div
                      role="group"
                      aria-label="Score format"
                      className="inline-flex rounded-md border border-[#CBD5CE] bg-[#FFFFFF] p-0.5 text-[11px] font-semibold"
                    >
                      <button
                        type="button"
                        aria-pressed={form.scoreScale === 'percent'}
                        onClick={() => update('scoreScale', 'percent')}
                        className={`rounded px-2 py-0.5 transition-colors cursor-pointer ${
                          form.scoreScale === 'percent'
                            ? 'bg-[#047857] text-white'
                            : 'text-[#475569] hover:text-[#0F172A]'
                        }`}
                      >
                        %
                      </button>
                      <button
                        type="button"
                        aria-pressed={form.scoreScale === 'cgpa'}
                        onClick={() => update('scoreScale', 'cgpa')}
                        className={`rounded px-2 py-0.5 transition-colors cursor-pointer ${
                          form.scoreScale === 'cgpa'
                            ? 'bg-[#047857] text-white'
                            : 'text-[#475569] hover:text-[#0F172A]'
                        }`}
                      >
                        CGPA
                      </button>
                    </div>
                  </div>
                  {form.scoreScale === 'percent' ? (
                    <>
                      <input
                        id="marks-input"
                        name="marksPercent"
                        type="number"
                        min="0"
                        max="100"
                        step="0.1"
                        inputMode="decimal"
                        value={form.marksPercent}
                        onChange={(e) => update('marksPercent', e.target.value)}
                        placeholder="e.g. 78 (max 100)"
                        aria-invalid={Boolean(fieldErrors.marksPercent)}
                        aria-describedby={fieldErrors.marksPercent ? 'marks-error' : undefined}
                        className={`w-full rounded-lg border bg-[#FFFFFF] px-3 py-2.5 text-sm text-[#0F172A] tabular-nums placeholder:text-[#94A3B8] focus:outline-none ${
                          fieldErrors.marksPercent
                            ? 'border-[#DC2626] focus:border-[#DC2626]'
                            : 'border-[#CBD5CE] focus:border-[#047857]'
                        }`}
                      />
                      {fieldErrors.marksPercent ? (
                        <p id="marks-error" role="alert" className="mt-1 text-xs font-medium text-[#B91C1C]">
                          {fieldErrors.marksPercent}
                        </p>
                      ) : (
                        <p className="mt-1 text-[11px] text-[#64748B]">
                          0–100%. Checks cutoffs (Kotak Kanya ≥75%, SBI Asha ≥75%, Reliance ≥60%, ONGC ≥60%, HDFC ≥55%).
                        </p>
                      )}
                    </>
                  ) : (
                    <>
                      <input
                        id="cgpa-input"
                        name="cgpa"
                        type="number"
                        min="0"
                        max="10"
                        step="0.01"
                        inputMode="decimal"
                        value={form.cgpa}
                        onChange={(e) => update('cgpa', e.target.value)}
                        placeholder="e.g. 8.4 (max 10)"
                        aria-invalid={Boolean(fieldErrors.cgpa)}
                        aria-describedby={fieldErrors.cgpa ? 'cgpa-error' : undefined}
                        className={`w-full rounded-lg border bg-[#FFFFFF] px-3 py-2.5 text-sm text-[#0F172A] tabular-nums placeholder:text-[#94A3B8] focus:outline-none ${
                          fieldErrors.cgpa
                            ? 'border-[#DC2626] focus:border-[#DC2626]'
                            : 'border-[#CBD5CE] focus:border-[#047857]'
                        }`}
                      />
                      {fieldErrors.cgpa ? (
                        <p id="cgpa-error" role="alert" className="mt-1 text-xs font-medium text-[#B91C1C]">
                          {fieldErrors.cgpa}
                        </p>
                      ) : (
                        <p className="mt-1 text-[11px] text-[#64748B]">
                          {form.cgpa.trim() !== '' && validateCgpa(form.cgpa).valid
                            ? `0–10 scale. Approx. ${cgpaToPercent(Number(form.cgpa))}% (using CGPA × 9.5; verify your university formula).`
                            : '0–10 scale. Converted via CGPA × 9.5 to check percentage merit cutoffs.'}
                        </p>
                      )}
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* STEP 4: Category & Specifics */}
        {step === 3 && (
          <div className="space-y-6">
            <div>
              <span className="block text-sm font-semibold text-[#0F172A] mb-2">
                {t('labelSocialCategory')} <span className="text-[#B91C1C]">*</span>
              </span>
              <div className="flex flex-wrap gap-2">
                {SOCIAL_CATEGORIES.map((cat) => {
                  const active = form.category === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      aria-pressed={active}
                      onClick={() => update('category', cat)}
                      className={`rounded-lg border px-4 py-2 text-sm font-medium transition-colors cursor-pointer ${
                        active
                          ? 'border-[#047857] bg-[#047857] text-white'
                          : 'border-[#CBD5CE] bg-[#FFFFFF] text-[#334155] hover:bg-[#EFF3F1]'
                      }`}
                    >
                      {tOption(cat)}
                    </button>
                  );
                })}
              </div>
              {fieldErrors.category && (
                <p role="alert" className="mt-1.5 text-xs font-medium text-[#B91C1C]">
                  {tError(fieldErrors.category)}
                </p>
              )}
            </div>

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
              <h2 className="text-sm font-semibold text-[#0F172A] mb-3">{t('reviewHeading')}</h2>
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
                  <dt className="text-xs text-[#64748B]">{t('labelIncome')}</dt>
                  <dd className="mt-0.5 font-medium text-[#0F172A] tabular-nums">
                    ₹{form.income === '' ? '0' : form.income} {t('reviewLakhYr')}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[#64748B]">{t('labelSocialCategory')}</dt>
                  <dd className="mt-0.5 font-medium text-[#0F172A]">
                    {form.category ? tOption(form.category) : '—'}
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
                  <dt className="text-xs text-[#64748B]">Residence / Domicile</dt>
                  <dd className="mt-0.5 font-medium text-[#0F172A]">
                    {tOption(form.state)}
                    {!form.sameAsResidence && form.domicileState !== form.state
                      ? ` (Domicile: ${tOption(form.domicileState)})`
                      : ''}
                  </dd>
                </div>
                {(form.course ||
                  form.yearOfStudy ||
                  form.institutionType ||
                  (form.scoreScale === 'cgpa' ? form.cgpa : form.marksPercent)) && (
                  <div className="col-span-2 sm:col-span-4">
                    <dt className="text-xs text-[#64748B]">Academic profile</dt>
                    <dd className="mt-0.5 font-medium text-[#0F172A] tabular-nums">
                      {[
                        form.course,
                        form.yearOfStudy,
                        form.institutionType,
                        form.scoreScale === 'cgpa' && form.cgpa
                          ? `${form.cgpa} CGPA${validateCgpa(form.cgpa).valid ? ` (≈${cgpaToPercent(Number(form.cgpa))}%)` : ''}`
                          : form.marksPercent
                            ? `${form.marksPercent}% marks`
                            : '',
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </dd>
                  </div>
                )}
              </dl>
            </div>
          </div>
        )}

        {/* Footer navigation */}
        <div className="pt-5 border-t border-[#EFF3F1] flex items-center justify-between gap-3">
          <button
            type="button"
            disabled={step === 0}
            onClick={() => {
              setFormError(null);
              setStep((prev) => Math.max(0, prev - 1));
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#CBD5CE] bg-[#FFFFFF] px-4 py-2.5 text-sm font-medium text-[#0F172A] hover:bg-[#EFF3F1] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            {t('btnBack')}
          </button>

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#047857] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#065F46] disabled:opacity-60 transition-colors cursor-pointer"
          >
            {step < 3 ? (
              <>
                {t('btnContinue')}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </>
            ) : submitting ? (
              t('btnChecking')
            ) : (
              <>
                {t('btnSeeMatches')}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
