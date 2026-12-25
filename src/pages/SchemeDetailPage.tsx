import { ArrowLeft, ArrowUpRight, Bookmark, Check, X } from 'lucide-react';
import { SCHEMES } from '../data/schemes';
import { evaluateScheme, listEligibilityRules, queryToProfile } from '../lib/matcher';
import { SchemeCard } from '../components/SchemeCard';

interface SchemeDetailPageProps {
  schemeId: string;
  lastProfileQuery: string;
  savedIds: string[];
  onToggleSave: (id: string) => void;
  onNavigate: (to: string) => void;
}

export function SchemeDetailPage({
  schemeId,
  lastProfileQuery,
  savedIds,
  onToggleSave,
  onNavigate,
}: SchemeDetailPageProps) {
  const scheme = SCHEMES.find((s) => s.id === schemeId);

  if (!scheme) {
    return (
      <div className="mx-auto max-w-3xl px-5 sm:px-8 py-20 text-center">
        <h1 className="font-display text-2xl font-bold text-[#0F172A]">
          Scheme not found
        </h1>
        <p className="mt-2 text-sm text-[#475569]">
          This link may be outdated. Return to the directory to explore available schemes.
        </p>
        <button
          type="button"
          onClick={() => onNavigate('/schemes')}
          className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-[#047857] hover:underline cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to all schemes
        </button>
      </div>
    );
  }

  const saved = savedIds.includes(scheme.id);
  const rules = listEligibilityRules(scheme);
  const profile = lastProfileQuery ? queryToProfile(lastProfileQuery) : null;
  const evaluation = profile ? evaluateScheme(scheme, profile) : null;

  const related = SCHEMES.filter(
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
        All schemes
      </button>

      <div className="mt-6">
        <p className="text-xs text-[#64748B]">
          <span className="font-semibold text-[#047857]">{scheme.category}</span>
          <span aria-hidden="true"> · </span>
          <span>{scheme.level} Government</span>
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
          <p className="text-xs font-medium text-[#64748B]">Key benefit / award</p>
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
            {saved ? 'Saved' : 'Save scheme'}
          </button>

          <a
            href={scheme.link}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#047857] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#065F46] transition-colors whitespace-nowrap"
          >
            Visit official portal
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </a>
        </div>
      </div>

      {/* Eligibility check comparison */}
      <section className="mt-10">
        <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 mb-4">
          <h2 className="font-display text-xl font-bold text-[#0F172A]">
            Eligibility criteria
          </h2>
          {evaluation ? (
            <span
              className={`text-xs font-semibold ${
                evaluation.matched ? 'text-[#047857]' : 'text-[#9A3412]'
              }`}
            >
              {evaluation.matched
                ? 'Your saved profile meets all listed checks'
                : `${evaluation.gapCount} ${
                    evaluation.gapCount === 1 ? 'criterion' : 'criteria'
                  } not met by your saved profile`}
            </span>
          ) : (
            <button
              type="button"
              onClick={() => onNavigate('/check')}
              className="text-xs font-semibold text-[#047857] hover:underline cursor-pointer self-start"
            >
              Check against your profile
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
                      Met
                    </>
                  ) : (
                    <>
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                      Not met
                    </>
                  )}
                </span>
              </div>
            ))
          ) : rules.length === 0 ? (
            <p className="px-5 py-4 text-sm text-[#475569]">
              Open to all eligible citizens — verify programme-specific terms on the official
              portal.
            </p>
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

      {/* Documents & application steps */}
      <div className="mt-10 grid md:grid-cols-2 gap-8 pt-8 border-t border-[#E2E8E4]">
        <section>
          <h2 className="font-display text-lg font-bold text-[#0F172A] mb-3">
            Typical documents needed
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
            How to apply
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

      <p className="mt-8 text-xs leading-relaxed text-[#64748B]">
        Disclaimer: Eligibility rules and benefit figures are simplified summaries for quick
        guidance. Final verification and approvals are conducted strictly by the concerned
        ministry or state department on its official portal.
      </p>

      {related.length > 0 && (
        <section className="mt-12 pt-10 border-t border-[#E2E8E4]">
          <h2 className="font-display text-xl font-bold text-[#0F172A] mb-5">
            More in {scheme.category}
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
