import { useEffect, useMemo, useState } from 'react';
import { Bookmark, Search, X } from 'lucide-react';
import { EDUCATION_INFO_BY_SCHEME_ID } from '../data/educationInfo';
import { SCHEMES } from '../data/schemes';
import { INDIAN_STATES, SCHEME_CATEGORIES, type Scheme } from '../types/scheme';
import { useI18n } from '../lib/i18n';
import { SchemeCard } from '../components/SchemeCard';

interface BrowsePageProps {
  schemes?: Scheme[];
  query: string;
  savedIds: string[];
  onToggleSave: (id: string) => void;
  onNavigate: (to: string) => void;
}

export function BrowsePage({
  schemes = SCHEMES,
  query,
  savedIds,
  onToggleSave,
  onNavigate,
}: BrowsePageProps) {
  const { t, tOption } = useI18n();
  const initialCategory = useMemo(() => {
    const params = new URLSearchParams(query);
    const raw = params.get('category');
    if (raw && (SCHEME_CATEGORIES as readonly string[]).includes(raw)) {
      return raw;
    }
    return 'All';
  }, [query]);

  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<string>(initialCategory);
  const [stateFilter, setStateFilter] = useState<string>('All states');
  const [levelFilter, setLevelFilter] = useState<'All' | 'Central' | 'State'>('All');
  const [onlySaved, setOnlySaved] = useState(false);

  useEffect(() => {
    setCategory(initialCategory);
  }, [initialCategory]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return schemes.filter((scheme) => {
      if (onlySaved && !savedIds.includes(scheme.id)) return false;
      if (category !== 'All' && scheme.category !== category) return false;
      if (levelFilter !== 'All' && scheme.level !== levelFilter) return false;
      if (
        stateFilter !== 'All states' &&
        scheme.eligibility.states &&
        scheme.eligibility.states.length > 0 &&
        !scheme.eligibility.states.includes(stateFilter)
      ) {
        return false;
      }
      if (!q) return true;
      return (
        scheme.name.toLowerCase().includes(q) ||
        scheme.ministry.toLowerCase().includes(q) ||
        scheme.summary.toLowerCase().includes(q) ||
        scheme.category.toLowerCase().includes(q)
      );
    });
  }, [schemes, search, category, levelFilter, stateFilter, onlySaved, savedIds]);

  const resetFilters = () => {
    setSearch('');
    setCategory('All');
    setStateFilter('All states');
    setLevelFilter('All');
    setOnlySaved(false);
  };

  return (
    <div className="mx-auto max-w-6xl px-5 sm:px-8 py-10 sm:py-14">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#0F172A]">
            {t('browseTitle')}
          </h1>
          <p className="mt-2 text-sm sm:text-base text-[#475569] tabular-nums">
            {t('browseSubtitle', { count: schemes.length })}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setOnlySaved((prev) => !prev)}
          aria-pressed={onlySaved}
          className={`inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-sm font-medium transition-colors cursor-pointer self-start md:self-auto whitespace-nowrap ${
            onlySaved
              ? 'border-[#047857] bg-[#ECFDF5] text-[#065F46]'
              : 'border-[#CBD5CE] bg-[#FFFFFF] text-[#334155] hover:bg-[#EFF3F1]'
          }`}
        >
          <Bookmark className={`h-4 w-4 ${onlySaved ? 'fill-current' : ''}`} aria-hidden="true" />
          {t('browseSavedBtn', { count: savedIds.length })}
        </button>
      </div>

      {/* Controls */}
      <div className="mt-8 grid sm:grid-cols-12 gap-3">
        <div className="sm:col-span-6 relative">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#64748B]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t('browseSearchPlaceholder')}
            aria-label={t('browseSearchAria')}
            className="w-full rounded-lg border border-[#CBD5CE] bg-[#FFFFFF] pl-10 pr-9 py-2.5 text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#047857] focus:outline-none"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              aria-label={t('browseClearSearch')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-[#64748B] hover:text-[#0F172A] cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <div className="sm:col-span-3">
          <select
            value={stateFilter}
            onChange={(e) => setStateFilter(e.target.value)}
            aria-label={t('browseFilterStateAria')}
            className="w-full rounded-lg border border-[#CBD5CE] bg-[#FFFFFF] px-3.5 py-2.5 text-sm text-[#0F172A] focus:border-[#047857] focus:outline-none"
          >
            {INDIAN_STATES.map((st) => (
              <option key={st} value={st}>
                {tOption(st)}
              </option>
            ))}
          </select>
        </div>

        <div className="sm:col-span-3 flex items-center rounded-lg border border-[#CBD5CE] bg-[#FFFFFF] p-1">
          {(['All', 'Central', 'State'] as const).map((lvl) => (
            <button
              key={lvl}
              type="button"
              onClick={() => setLevelFilter(lvl)}
              className={`flex-1 rounded-md py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                levelFilter === lvl
                  ? 'bg-[#0F172A] text-white'
                  : 'text-[#475569] hover:text-[#0F172A]'
              }`}
            >
              {tOption(lvl)}
            </button>
          ))}
        </div>
      </div>

      {/* Category tabs */}
      <div
        role="group"
        aria-label="Filter by category"
        className="mt-4 flex flex-wrap gap-2"
      >
        {SCHEME_CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            aria-pressed={category === cat}
            onClick={() => setCategory(cat)}
            className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
              category === cat
                ? 'bg-[#047857] text-white'
                : 'bg-[#EFF3F1] text-[#334155] hover:bg-[#E2E8E4]'
            }`}
          >
            {tOption(cat)}
          </button>
        ))}
      </div>

      <div className="mt-6 flex items-center justify-between text-xs text-[#64748B]">
        <span className="tabular-nums">
          {t('browseShowing', {
            count: filtered.length,
            noun: filtered.length === 1 ? t('schemeSingular') : t('schemePlural'),
          })}
        </span>
        {(search ||
          category !== 'All' ||
          levelFilter !== 'All' ||
          stateFilter !== 'All states' ||
          onlySaved) && (
          <button
            type="button"
            onClick={resetFilters}
            className="font-medium text-[#047857] hover:underline cursor-pointer"
          >
            {t('browseClearFilters')}
          </button>
        )}
      </div>

      {filtered.length === 0 ? (
        <div className="mt-6 rounded-xl border border-dashed border-[#CBD5CE] bg-[#FFFFFF] p-12 text-center">
          <p className="text-sm font-medium text-[#0F172A]">
            {onlySaved && savedIds.length === 0
              ? t('browseNoSavedTitle')
              : t('browseNoResultsTitle')}
          </p>
          <p className="mt-1.5 text-xs text-[#64748B]">
            {onlySaved && savedIds.length === 0
              ? t('browseNoSavedBody')
              : t('browseNoResultsBody')}
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="mt-4 inline-flex items-center rounded-lg border border-[#CBD5CE] bg-[#FFFFFF] px-4 py-2 text-xs font-medium text-[#0F172A] hover:bg-[#EFF3F1] cursor-pointer"
          >
            {t('browseResetBtn')}
          </button>
        </div>
      ) : (
        <>
          {category === 'Education' && (
            <div className="mt-6 rounded-xl border border-[#E2E8E4] bg-[#FFFFFF] overflow-hidden">
              <div className="border-b border-[#E2E8E4] bg-[#F7F9F8] px-5 py-3">
                <h2 className="font-display text-sm font-bold text-[#0F172A]">
                  Quick Academic &amp; Scholarship Comparison
                </h2>
                <p className="text-xs text-[#64748B]">
                  Select any row to view full streams, benefit breakdown, renewal rules, and official portal details.
                </p>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-[#E2E8E4] text-[#475569] font-semibold">
                      <th className="py-2.5 px-4">Scheme</th>
                      <th className="py-2.5 px-4">Course levels</th>
                      <th className="py-2.5 px-4">Minimum marks</th>
                      <th className="py-2.5 px-4">Income cap</th>
                      <th className="py-2.5 px-4">Key benefit</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EFF3F1]">
                    {filtered
                      .filter((s) => Boolean(s.educationInfo ?? EDUCATION_INFO_BY_SCHEME_ID[s.id]))
                      .map((s) => {
                        const info = s.educationInfo ?? EDUCATION_INFO_BY_SCHEME_ID[s.id]!;
                        return (
                          <tr
                            key={s.id}
                            onClick={() => onNavigate(`/schemes/${s.id}`)}
                            className="hover:bg-[#F7F9F8] cursor-pointer transition-colors"
                          >
                            <td className="py-3 px-4 font-semibold text-[#0F172A] min-w-[200px]">
                              {s.name}
                            </td>
                            <td className="py-3 px-4 text-[#334155] min-w-[160px]">
                              {info.courseLevels[0]}
                              {info.courseLevels.length > 1
                                ? ` + ${info.courseLevels.length - 1} more`
                                : ''}
                            </td>
                            <td className="py-3 px-4 text-[#334155] min-w-[180px]">
                              {info.minAcademicScore}
                            </td>
                            <td className="py-3 px-4 text-[#334155] tabular-nums whitespace-nowrap">
                              {s.eligibility.max_income != null
                                ? `≤ ₹${s.eligibility.max_income} lakh`
                                : 'No cap'}
                            </td>
                            <td className="py-3 px-4 font-medium text-[#047857] tabular-nums min-w-[150px]">
                              {s.award}
                            </td>
                          </tr>
                        );
                      })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          <div className="mt-5 grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {filtered.map((scheme) => (
              <SchemeCard
                key={scheme.id}
                scheme={scheme}
                saved={savedIds.includes(scheme.id)}
                onToggleSave={onToggleSave}
                onOpen={(id) => onNavigate(`/schemes/${id}`)}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
