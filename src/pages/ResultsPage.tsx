import { useMemo, useState } from 'react';
import { ArrowRight, Check, Copy, Edit3 } from 'lucide-react';
import { SCHEMES } from '../data/schemes';
import type { Scheme } from '../types/scheme';
import { useI18n } from '../lib/i18n';
import { evaluateScheme, queryToProfile } from '../lib/matcher';
import { SchemeCard } from '../components/SchemeCard';

interface ResultsPageProps {
  schemes?: Scheme[];
  query: string;
  savedIds: string[];
  onToggleSave: (id: string) => void;
  onNavigate: (to: string) => void;
}

type SortOption = 'best' | 'category' | 'name';

export function ResultsPage({
  schemes = SCHEMES,
  query,
  savedIds,
  onToggleSave,
  onNavigate,
}: ResultsPageProps) {
  const { t, tOption } = useI18n();
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [sortBy, setSortBy] = useState<SortOption>('best');
  const [copied, setCopied] = useState(false);

  const profile = useMemo(() => queryToProfile(query), [query]);

  const evaluated = useMemo(() => {
    if (!profile) return { matched: [], ineligible: [] };

    const matched: Scheme[] = [];
    const ineligible: Array<{
      scheme: Scheme;
      reasons: string[];
      gapCount: number;
    }> = [];

    for (const scheme of schemes) {
      const res = evaluateScheme(scheme, profile);
      if (res.matched) {
        matched.push(scheme);
      } else {
        ineligible.push({ scheme, reasons: res.reasons, gapCount: res.gapCount });
      }
    }

    return { matched, ineligible };
  }, [schemes, profile]);

  const availableCategories = useMemo(() => {
    const cats = new Set<string>(evaluated.matched.map((s) => s.category));
    return ['All', ...Array.from(cats).sort()];
  }, [evaluated.matched]);

  const filteredMatched = useMemo(() => {
    const base =
      selectedCategory === 'All'
        ? [...evaluated.matched]
        : evaluated.matched.filter((s) => s.category === selectedCategory);

    if (sortBy === 'category') {
      base.sort((a, b) => a.category.localeCompare(b.category) || a.name.localeCompare(b.name));
    } else if (sortBy === 'name') {
      base.sort((a, b) => a.name.localeCompare(b.name));
    }
    return base;
  }, [evaluated.matched, selectedCategory, sortBy]);

  const sortedIneligible = useMemo(() => {
    const list = [...evaluated.ineligible];
    list.sort((a, b) => a.gapCount - b.gapCount || a.scheme.name.localeCompare(b.scheme.name));
    return list;
  }, [evaluated.ineligible]);

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  if (!profile) {
    return (
      <div className="mx-auto max-w-2xl px-5 sm:px-8 py-20 text-center">
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0F172A]">
          {t('resultsEmptyTitle')}
        </h1>
        <p className="mt-3 text-sm sm:text-base text-[#475569]">
          {t('resultsEmptySubtitle')}
        </p>
        <button
          type="button"
          onClick={() => onNavigate('/check')}
          className="mt-6 inline-flex items-center gap-2 rounded-lg bg-[#047857] px-6 py-3 text-sm font-semibold text-white hover:bg-[#065F46] transition-colors cursor-pointer"
        >
          {t('resultsStartBtn')}
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-5 sm:px-8 py-10 sm:py-14">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#0F172A]">
            {t('resultsTitle')}
          </h1>
          <p className="mt-2 text-sm sm:text-base text-[#475569] tabular-nums">
            {t('resultsCountSummary', {
              eligible: evaluated.matched.length,
              total: schemes.length,
            })}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleCopyLink}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#CBD5CE] bg-[#FFFFFF] px-4 py-2.5 text-sm font-medium text-[#0F172A] hover:bg-[#EFF3F1] transition-colors cursor-pointer whitespace-nowrap"
          >
            {copied ? (
              <>
                <Check className="h-4 w-4 text-[#047857]" aria-hidden="true" />
                {t('resultsLinkCopied')}
              </>
            ) : (
              <>
                <Copy className="h-4 w-4" aria-hidden="true" />
                {t('resultsCopyLink')}
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => onNavigate(`/check?${query}`)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F172A] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#1E293B] transition-colors cursor-pointer whitespace-nowrap"
          >
            <Edit3 className="h-4 w-4" aria-hidden="true" />
            {t('resultsEditAnswers')}
          </button>
        </div>
      </div>

      {/* Active profile summary strip */}
      <dl className="mt-8 grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-4 border-y border-[#E2E8E4] py-4 text-sm">
        <div>
          <dt className="text-xs text-[#64748B]">{t('labelAge')}</dt>
          <dd className="mt-0.5 font-medium text-[#0F172A] tabular-nums">
            {profile.age ?? '—'}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-[#64748B]">{t('labelGender')}</dt>
          <dd className="mt-0.5 font-medium text-[#0F172A]">
            {profile.gender ? tOption(profile.gender) : '—'}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-[#64748B]">{t('labelSocialCategory')}</dt>
          <dd className="mt-0.5 font-medium text-[#0F172A]">
            {profile.category ? tOption(profile.category) : '—'}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-[#64748B]">{t('labelIncome')}</dt>
          <dd className="mt-0.5 font-medium text-[#0F172A] tabular-nums">
            {profile.income != null ? `₹${profile.income}L` : '—'}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-[#64748B]">{t('labelEducation')}</dt>
          <dd className="mt-0.5 font-medium text-[#0F172A] truncate">
            {profile.education ? tOption(profile.education) : '—'}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-[#64748B]">{t('labelOccupation')}</dt>
          <dd className="mt-0.5 font-medium text-[#0F172A] truncate">
            {profile.occupation ? tOption(profile.occupation) : '—'}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-[#64748B]">{t('labelState')}</dt>
          <dd className="mt-0.5 font-medium text-[#0F172A] truncate">
            {tOption(profile.state)}
          </dd>
        </div>
        {(profile.studentName ||
          (profile.domicileState && profile.domicileState !== profile.state) ||
          profile.course ||
          profile.yearOfStudy ||
          profile.institutionType ||
          profile.marksPercent != null ||
          profile.cgpa != null) && (
          <div className="col-span-2 sm:col-span-4 lg:col-span-7 pt-3 border-t border-[#EFF3F1]">
            <dt className="text-xs text-[#64748B]">Academic profile details</dt>
            <dd className="mt-0.5 font-medium text-[#0F172A] tabular-nums">
              {[
                profile.studentName ? `Applicant: ${profile.studentName}` : '',
                profile.domicileState && profile.domicileState !== profile.state
                  ? `Domicile: ${tOption(profile.domicileState)}`
                  : '',
                profile.course,
                profile.yearOfStudy,
                profile.institutionType,
                profile.scoreScale === 'cgpa' && profile.cgpa != null
                  ? `${profile.cgpa} CGPA (≈${Math.min(100, Number((profile.cgpa * 9.5).toFixed(2)))}%)`
                  : profile.marksPercent != null
                    ? `${profile.marksPercent}% marks`
                    : profile.cgpa != null
                      ? `${profile.cgpa} CGPA (≈${Math.min(100, Number((profile.cgpa * 9.5).toFixed(2)))}%)`
                      : '',
              ]
                .filter(Boolean)
                .join(' · ')}
            </dd>
          </div>
        )}
      </dl>

      {/* Matched section */}
      <section className="mt-10">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <h2 className="font-display text-xl sm:text-2xl font-bold text-[#0F172A]">
            {t('resultsEligibleHeading', { count: filteredMatched.length })}
          </h2>

          {evaluated.matched.length > 1 && (
            <div className="flex items-center gap-2 text-sm">
              <label htmlFor="results-sort" className="text-[#64748B]">
                {t('resultsSortLabel')}
              </label>
              <select
                id="results-sort"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                className="rounded-lg border border-[#CBD5CE] bg-[#FFFFFF] px-3 py-1.5 text-sm text-[#0F172A] focus:border-[#047857] focus:outline-none"
              >
                <option value="best">{t('sortBest')}</option>
                <option value="category">{t('sortCategory')}</option>
                <option value="name">{t('sortName')}</option>
              </select>
            </div>
          )}
        </div>

        {availableCategories.length > 2 && (
          <div className="mb-6 flex flex-wrap gap-2">
            {availableCategories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  selectedCategory === cat
                    ? 'bg-[#047857] text-white'
                    : 'bg-[#EFF3F1] text-[#334155] hover:bg-[#E2E8E4]'
                }`}
              >
                {tOption(cat)}
              </button>
            ))}
          </div>
        )}

        {filteredMatched.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#CBD5CE] bg-[#FFFFFF] p-10 text-center">
            <p className="text-sm text-[#475569]">{t('resultsNoMatches')}</p>
            <button
              type="button"
              onClick={() => onNavigate(`/check?${query}`)}
              className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-[#047857] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#065F46] cursor-pointer"
            >
              {t('resultsAdjustBtn')}
            </button>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredMatched.map((scheme) => (
              <SchemeCard
                key={scheme.id}
                scheme={scheme}
                status="eligible"
                saved={savedIds.includes(scheme.id)}
                onToggleSave={onToggleSave}
                onOpen={(id) => onNavigate(`/schemes/${id}`)}
              />
            ))}
          </div>
        )}
      </section>

      {/* Near misses & other schemes */}
      {sortedIneligible.length > 0 && (
        <section className="mt-14 pt-10 border-t border-[#E2E8E4]">
          <h2 className="font-display text-xl sm:text-2xl font-bold text-[#0F172A]">
            {t('resultsOtherHeading', { count: sortedIneligible.length })}
          </h2>
          <p className="mt-1.5 text-sm text-[#475569]">{t('resultsOtherSubtitle')}</p>

          <div className="mt-6 grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {sortedIneligible.map(({ scheme, reasons }) => (
              <SchemeCard
                key={scheme.id}
                scheme={scheme}
                status="ineligible"
                reasons={reasons}
                saved={savedIds.includes(scheme.id)}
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
