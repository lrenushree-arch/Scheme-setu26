import { ArrowRight } from 'lucide-react';
import { SCHEMES } from '../data/schemes';
import { SCHEME_CATEGORIES } from '../types/scheme';
import { MediaImage } from '../components/MediaImage';
import { SchemeCard } from '../components/SchemeCard';

interface HomePageProps {
  savedIds: string[];
  onToggleSave: (id: string) => void;
  onNavigate: (to: string) => void;
}

const STEPS = [
  {
    number: '01',
    title: 'Share basic details',
    description:
      'Enter age, gender, social category, education, occupation, annual income, and state. Takes under two minutes.',
  },
  {
    number: '02',
    title: 'Run instant local matching',
    description:
      'Your answers are checked directly in your browser against eligibility rules for every central and state programme listed.',
  },
  {
    number: '03',
    title: 'Shortlist and apply officially',
    description:
      'Review qualifying schemes, see why others did not match, prepare documents, and go straight to the official portal.',
  },
];

export function HomePage({ savedIds, onToggleSave, onNavigate }: HomePageProps) {
  const featured = SCHEMES.filter((s) => s.featured);
  const categoryCount = SCHEME_CATEGORIES.length - 1;
  const centralCount = SCHEMES.filter((s) => s.level === 'Central').length;
  const stateCount = SCHEMES.filter((s) => s.level === 'State').length;

  return (
    <div>
      {/* Hero */}
      <section className="bg-[#FFFFFF] border-b border-[#E2E8E4]">
        <div className="mx-auto max-w-6xl px-5 sm:px-8 py-12 sm:py-16 lg:py-20">
          <div className="grid lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-xs font-medium text-[#047857]">
                Free to use · Secure account access · Central &amp; state schemes
              </p>

              <h1 className="mt-4 font-display text-[clamp(2.25rem,4vw,3.5rem)] font-bold tracking-tight leading-[1.08] text-[#0F172A] text-balance">
                Find government schemes and scholarships you qualify for.
              </h1>

              <p className="mt-5 text-base sm:text-lg leading-relaxed text-[#475569] max-w-xl">
                Answer seven straightforward questions about your background. SchemeSetu
                immediately compares your profile against verified Indian welfare programmes,
                education grants, farm support, and business credit schemes.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => onNavigate('/check')}
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#047857] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#065F46] whitespace-nowrap cursor-pointer"
                >
                  Check my eligibility
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>

                <button
                  type="button"
                  onClick={() => onNavigate('/schemes')}
                  className="inline-flex items-center justify-center rounded-lg border border-[#CBD5CE] bg-[#FFFFFF] px-5 py-3 text-sm font-medium text-[#0F172A] transition-colors hover:bg-[#EFF3F1] whitespace-nowrap cursor-pointer"
                >
                  Browse all schemes
                </button>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="h-full min-h-[280px] sm:min-h-[360px] overflow-hidden rounded-xl border border-[#E2E8E4]">
                <MediaImage
                  src="/src/assets/images/hero_civic_scholars_1798216961426.jpg"
                  alt="Indian university students collaborating over laptops and notebooks in a bright library courtyard"
                  fallbackLabel="Students researching education scholarships"
                  className="h-full w-full object-cover"
                />
              </div>
            </div>
          </div>

          {/* 4-column summary strip */}
          <div className="mt-12 pt-8 border-t border-[#E2E8E4] grid grid-cols-2 lg:grid-cols-4 gap-6">
            <div>
              <p className="font-display text-2xl sm:text-3xl font-bold text-[#0F172A] tabular-nums">
                {SCHEMES.length}
              </p>
              <p className="mt-1 text-sm text-[#475569]">Schemes indexed</p>
            </div>
            <div>
              <p className="font-display text-2xl sm:text-3xl font-bold text-[#0F172A] tabular-nums">
                {categoryCount}
              </p>
              <p className="mt-1 text-sm text-[#475569]">Support categories</p>
            </div>
            <div>
              <p className="font-display text-2xl sm:text-3xl font-bold text-[#0F172A] tabular-nums">
                {centralCount} / {stateCount}
              </p>
              <p className="mt-1 text-sm text-[#475569]">Central and state entries</p>
            </div>
            <div>
              <p className="font-display text-2xl sm:text-3xl font-bold text-[#0F172A] tabular-nums">
                2-min
              </p>
              <p className="mt-1 text-sm text-[#475569]">Eligibility check</p>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Schemes */}
      <section className="mx-auto max-w-6xl px-5 sm:px-8 py-14 sm:py-16">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0F172A]">
              Featured programmes
            </h2>
            <p className="mt-1.5 text-sm text-[#475569]">
              A starting sample across education, agriculture, healthcare, and small enterprise.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('/schemes')}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#047857] hover:text-[#065F46] hover:underline self-start sm:self-auto whitespace-nowrap cursor-pointer"
          >
            View all {SCHEMES.length} schemes
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {featured.map((scheme) => (
            <SchemeCard
              key={scheme.id}
              scheme={scheme}
              saved={savedIds.includes(scheme.id)}
              onToggleSave={onToggleSave}
              onOpen={(id) => onNavigate(`/schemes/${id}`)}
            />
          ))}
        </div>
      </section>

      {/* Domain Focus Split */}
      <section className="border-y border-[#E2E8E4] bg-[#FFFFFF]">
        <div className="mx-auto max-w-6xl px-5 sm:px-8 py-14 sm:py-16">
          <div className="grid md:grid-cols-2 gap-8">
            <div className="flex flex-col">
              <div className="aspect-[4/3] overflow-hidden rounded-xl border border-[#E2E8E4]">
                <MediaImage
                  src="/src/assets/images/category_agriculture_1798216960805.jpg"
                  alt="Indian smallholder farmer inspecting green terraced farmland at morning"
                  fallbackLabel="Agricultural support programmes"
                  className="h-full w-full object-cover"
                />
              </div>
              <p className="mt-4 text-xs font-medium text-[#047857]">Agriculture &amp; rural support</p>
              <h3 className="mt-1.5 font-display text-xl font-semibold text-[#0F172A]">
                Direct farmer support, crop cover, and low-interest credit
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#475569]">
                Compare PM-KISAN income transfers, Kisan Credit Card limits, and subsidised
                crop insurance under PM Fasal Bima Yojana.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('/schemes?category=Agriculture')}
                className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-[#047857] hover:text-[#065F46] hover:underline self-start cursor-pointer"
              >
                Explore agriculture schemes
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="flex flex-col">
              <div className="aspect-[4/3] overflow-hidden rounded-xl border border-[#E2E8E4]">
                <MediaImage
                  src="/src/assets/images/category_enterprise_1798216960072.jpg"
                  alt="Indian woman entrepreneur sketching textile designs at a sunlit workshop table"
                  fallbackLabel="Small business & artisan credit"
                  className="h-full w-full object-cover"
                />
              </div>
              <p className="mt-4 text-xs font-medium text-[#047857]">Business &amp; livelihoods</p>
              <h3 className="mt-1.5 font-display text-xl font-semibold text-[#0F172A]">
                Collateral-free loans and toolkit grants for founders and artisans
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#475569]">
                Check eligibility for Mudra loans, Stand-Up India, PM Vishwakarma artisan
                grants, and PM SVANidhi micro-credit.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('/schemes?category=Business')}
                className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-[#047857] hover:text-[#065F46] hover:underline self-start cursor-pointer"
              >
                Explore business schemes
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="mx-auto max-w-6xl px-5 sm:px-8 py-14 sm:py-20">
        <div className="max-w-2xl">
          <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0F172A]">
            How eligibility matching works
          </h2>
          <p className="mt-2 text-sm sm:text-base text-[#475569]">
            Clear rules, plain-language reasons, and no account sign-up wall.
          </p>
        </div>

        <div className="mt-10 grid md:grid-cols-3 gap-8 pt-8 border-t border-[#E2E8E4]">
          {STEPS.map((step) => (
            <div key={step.number}>
              <p className="font-mono text-sm font-medium text-[#047857] tabular-nums">
                {step.number}
              </p>
              <h3 className="mt-2.5 font-display text-lg font-semibold text-[#0F172A]">
                {step.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#475569]">
                {step.description}
              </p>
            </div>
          ))}
        </div>

        <div className="mt-12 rounded-xl border border-[#E2E8E4] bg-[#FFFFFF] px-6 py-8 sm:px-10 sm:py-10 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div>
            <h3 className="font-display text-xl font-bold text-[#0F172A]">
              Ready to see what matches your profile?
            </h3>
            <p className="mt-1 text-sm text-[#475569]">
              Complete the 3-step checker and bookmark programmes to revisit later.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('/check')}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#047857] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#065F46] whitespace-nowrap shrink-0 cursor-pointer"
          >
            Start checking now
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </section>
    </div>
  );
}
