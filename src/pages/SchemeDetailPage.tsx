import { ArrowLeft, ArrowUpRight, Bookmark, Check, GraduationCap, X } from 'lucide-react';
import { EDUCATION_INFO_BY_SCHEME_ID } from '../data/educationInfo';
import { SCHEMES } from '../data/schemes';
import type { Scheme } from '../types/scheme';
import { useI18n } from '../lib/i18n';
import { evaluateScheme, listEligibilityRules, queryToProfile } from '../lib/matcher';
import { SchemeCard } from '../components/SchemeCard';

interface SchemeDetailPageProps {
  schemes?: Scheme[];
  schemeId: string;
  lastProfileQuery: string;
  savedIds: string[];
  onToggleSave: (id: string) => void;
  onNavigate: (to: string) => void;
}

export function SchemeDetailPage({
  schemes = SCHEMES,
  schemeId,
  lastProfileQuery,
  savedIds,
  onToggleSave,
  onNavigate,
}: SchemeDetailPageProps) {
  const { t, tOption } = useI18n();
  const scheme = schemes.find((s) => s.id === schemeId);

  if (!scheme) {
    return (
      <div className="mx-auto max-w-3xl px-5 sm:px-8 py-20 text-center">
        <h1 className="font-display text-2xl font-bold text-[#0F172A]">
          {t('detailNotFoundTitle')}
        </h1>
        <p className="mt-2 text-sm text-[#475569]">{t('detailNotFoundBody')}</p>
        <button
          type="button"
          onClick={() => onNavigate('/schemes')}
          className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-[#047857] hover:underline cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          {t('detailBackToAll')}
        </button>
      </div>
    );
  }

  const saved = savedIds.includes(scheme.id);
  const rules = listEligibilityRules(scheme);
  const profile = lastProfileQuery ? queryToProfile(lastProfileQuery) : null;
  const evaluation = profile ? evaluateScheme(scheme, profile) : null;
  const educationInfo = scheme.educationInfo ?? EDUCATION_INFO_BY_SCHEME_ID[scheme.id];

  const related = schemes.filter(
    (item) => item.id !== scheme.id && item.category === scheme.category,
  ).slice(0, 3);

  return (
    <div className="mx-auto max-w-4xl px-5 sm:px-8 py-10 sm:py-14">
      <button
        type="button"
        onClick={() => onNavigate('/schemes')}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-[#475569] hover:text-[#0F172A] transition-colors cursor-pointer"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        {t('detailBackAll')}
      </button>

      <div className="mt-6">
        <p className="text-xs text-[#64748B]">
          <span className="font-semibold text-[#047857]">{tOption(scheme.category)}</span>
          <span aria-hidden="true"> · </span>
          <span>{t('detailGovSuffix', { level: tOption(scheme.level) })}</span>
          <span aria-hidden="true"> · </span>
          <span>{scheme.ministry}</span>
        </p>

        <h1 className="mt-3 font-display text-3xl sm:text-4xl font-bold tracking-tight leading-tight text-[#0F172A] text-balance">
          {scheme.name}
        </h1>

        <p className="mt-4 text-base sm:text-lg leading-relaxed text-[#475569]">
          {scheme.summary}
        </p>
      </div>

      {/* Award & primary action block */}
      <div className="mt-8 rounded-xl border border-[#E2E8E4] bg-[#FFFFFF] p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
        <div>
          <p className="text-xs font-medium text-[#64748B]">{t('detailKeyBenefit')}</p>
          <p className="mt-1 font-display text-xl sm:text-2xl font-bold text-[#0F172A] tabular-nums">
            {scheme.award}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => onToggleSave(scheme.id)}
            aria-pressed={saved}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-4 py-2.5 text-sm font-medium transition-colors cursor-pointer ${
              saved
                ? 'border-[#047857] bg-[#ECFDF5] text-[#065F46]'
                : 'border-[#CBD5CE] bg-[#FFFFFF] text-[#0F172A] hover:bg-[#EFF3F1]'
            }`}
          >
            <Bookmark className={`h-4 w-4 ${saved ? 'fill-current' : ''}`} aria-hidden="true" />
            {saved ? t('detailSaved') : t('detailSave')}
          </button>

          <a
            href={scheme.link}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#047857] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#065F46] transition-colors whitespace-nowrap"
          >
            {t('detailVisitPortal')}
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </a>
        </div>
      </div>

      {/* Eligibility check comparison */}
      <section className="mt-10">
        <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 mb-4">
          <h2 className="font-display text-xl font-bold text-[#0F172A]">
            {t('detailEligibilityHeading')}
          </h2>
          {evaluation ? (
            <span
              className={`text-xs font-semibold ${
                evaluation.matched ? 'text-[#047857]' : 'text-[#9A3412]'
              }`}
            >
              {evaluation.matched
                ? t('detailMeetsAll')
                : evaluation.gapCount === 1
                  ? t('detailNotMetCountOne')
                  : t('detailNotMetCount', { count: evaluation.gapCount })}
            </span>
          ) : (
            <button
              type="button"
              onClick={() => onNavigate('/check')}
              className="text-xs font-semibold text-[#047857] hover:underline cursor-pointer self-start"
            >
              {t('detailCheckProfileLink')}
            </button>
          )}
        </div>

        <div className="rounded-xl border border-[#E2E8E4] bg-[#FFFFFF] divide-y divide-[#EFF3F1]">
          {evaluation && evaluation.checks.length > 0 ? (
            evaluation.checks.map((check) => (
              <div
                key={check.label}
                className="flex items-center justify-between gap-4 px-5 py-3.5 text-sm"
              >
                <div>
                  <p className="font-medium text-[#0F172A]">{check.label}</p>
                  <p className="text-xs text-[#64748B]">{check.requirement}</p>
                </div>
                <span
                  className={`inline-flex items-center gap-1 text-xs font-semibold whitespace-nowrap ${
                    check.passed ? 'text-[#047857]' : 'text-[#9A3412]'
                  }`}
                >
                  {check.passed ? (
                    <>
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      {t('detailMet')}
                    </>
                  ) : (
                    <>
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                      {t('detailNotMet')}
                    </>
                  )}
                </span>
              </div>
            ))
          ) : rules.length === 0 ? (
            <p className="px-5 py-4 text-sm text-[#475569]">{t('detailOpenAll')}</p>
          ) : (
            rules.map((rule) => (
              <div key={rule} className="flex items-start gap-2.5 px-5 py-3.5 text-sm text-[#334155]">
                <Check className="h-4 w-4 text-[#047857] shrink-0 mt-0.5" aria-hidden="true" />
                <span>{rule}</span>
              </div>
            ))
          )}
        </div>
      </section>

      {/* Specific Education & Academic Details */}
      {educationInfo && (
        <section className="mt-10">
          <div className="flex items-center gap-2 mb-4">
            <GraduationCap className="h-5 w-5 text-[#047857]" aria-hidden="true" />
            <h2 className="font-display text-xl font-bold text-[#0F172A]">
              Education &amp; Academic Details
            </h2>
          </div>

          <div className="rounded-xl border border-[#E2E8E4] bg-[#FFFFFF] divide-y divide-[#EFF3F1] text-sm">
            <div className="grid sm:grid-cols-12 gap-2 px-5 py-3.5">
              <dt className="sm:col-span-4 text-xs font-semibold text-[#64748B]">
                Course levels covered
              </dt>
              <dd className="sm:col-span-8 text-[#0F172A]">
                <ul className="space-y-1">
                  {educationInfo.courseLevels.map((lvl) => (
                    <li key={lvl}>{lvl}</li>
                  ))}
                </ul>
              </dd>
            </div>

            <div className="grid sm:grid-cols-12 gap-2 px-5 py-3.5">
              <dt className="sm:col-span-4 text-xs font-semibold text-[#64748B]">
                Eligible streams / fields
              </dt>
              <dd className="sm:col-span-8 text-[#334155]">
                <ul className="space-y-1">
                  {educationInfo.eligibleStreams.map((stream) => (
                    <li key={stream}>{stream}</li>
                  ))}
                </ul>
              </dd>
            </div>

            <div className="grid sm:grid-cols-12 gap-2 px-5 py-3.5">
              <dt className="sm:col-span-4 text-xs font-semibold text-[#64748B]">
                Minimum marks / cutoff
              </dt>
              <dd className="sm:col-span-8 font-medium text-[#0F172A]">
                {educationInfo.minAcademicScore}
              </dd>
            </div>

            {educationInfo.attendanceRequirement && (
              <div className="grid sm:grid-cols-12 gap-2 px-5 py-3.5">
                <dt className="sm:col-span-4 text-xs font-semibold text-[#64748B]">
                  Attendance requirement
                </dt>
                <dd className="sm:col-span-8 text-[#334155]">
                  {educationInfo.attendanceRequirement}
                </dd>
              </div>
            )}

            <div className="grid sm:grid-cols-12 gap-2 px-5 py-3.5">
              <dt className="sm:col-span-4 text-xs font-semibold text-[#64748B]">
                Recognized institutions
              </dt>
              <dd className="sm:col-span-8 text-[#334155]">
                {educationInfo.institutionType}
              </dd>
            </div>

            <div className="grid sm:grid-cols-12 gap-2 px-5 py-3.5">
              <dt className="sm:col-span-4 text-xs font-semibold text-[#64748B]">
                Benefit breakdown
              </dt>
              <dd className="sm:col-span-8 text-[#334155]">
                <ul className="space-y-1.5">
                  {educationInfo.benefitBreakdown.map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <span
                        className="mt-2 h-1.5 w-1.5 rounded-full bg-[#047857] shrink-0"
                        aria-hidden="true"
                      />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </dd>
            </div>

            <div className="grid sm:grid-cols-12 gap-2 px-5 py-3.5">
              <dt className="sm:col-span-4 text-xs font-semibold text-[#64748B]">
                Renewal &amp; duration
              </dt>
              <dd className="sm:col-span-8 text-[#334155]">
                {educationInfo.renewalRules}
              </dd>
            </div>

            <div className="grid sm:grid-cols-12 gap-2 px-5 py-3.5">
              <dt className="sm:col-span-4 text-xs font-semibold text-[#64748B]">
                Typical application window
              </dt>
              <dd className="sm:col-span-8 text-[#334155]">
                {educationInfo.typicalWindow}
              </dd>
            </div>

            <div className="grid sm:grid-cols-12 gap-2 px-5 py-3.5">
              <dt className="sm:col-span-4 text-xs font-semibold text-[#64748B]">
                Official application portal
              </dt>
              <dd className="sm:col-span-8 font-medium text-[#047857]">
                {educationInfo.applicationPortal}
              </dd>
            </div>
          </div>
        </section>
      )}

      {/* Documents & application steps */}
      <div className="mt-10 grid md:grid-cols-2 gap-8 pt-8 border-t border-[#E2E8E4]">
        <section>
          <h2 className="font-display text-lg font-bold text-[#0F172A] mb-3">
            {t('detailDocsHeading')}
          </h2>
          <ul className="space-y-2.5 text-sm text-[#475569]">
            {scheme.documents.map((doc) => (
              <li key={doc} className="flex items-start gap-2.5">
                <span
                  className="mt-2 h-1.5 w-1.5 rounded-full bg-[#047857] shrink-0"
                  aria-hidden="true"
                />
                <span>{doc}</span>
              </li>
            ))}
          </ul>
        </section>

        <section>
          <h2 className="font-display text-lg font-bold text-[#0F172A] mb-3">
            {t('detailStepsHeading')}
          </h2>
          <ol className="space-y-3 text-sm text-[#475569]">
            {scheme.steps.map((step, index) => (
              <li key={step} className="flex items-start gap-3">
                <span className="font-mono text-xs font-medium text-[#047857] pt-0.5 tabular-nums shrink-0">
                  {String(index + 1).padStart(2, '0')}
                </span>
                <span>{step}</span>
              </li>
            ))}
          </ol>
        </section>
      </div>

      <p className="mt-8 text-xs leading-relaxed text-[#64748B]">{t('detailDisclaimer')}</p>

      {related.length > 0 && (
        <section className="mt-12 pt-10 border-t border-[#E2E8E4]">
          <h2 className="font-display text-xl font-bold text-[#0F172A] mb-5">
            {t('detailRelatedHeading', { category: tOption(scheme.category) })}
          </h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {related.map((item) => (
              <SchemeCard
                key={item.id}
                scheme={item}
                saved={savedIds.includes(item.id)}
                onToggleSave={onToggleSave}
                onOpen={(id) => onNavigate(`/schemes/${id}`)}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
