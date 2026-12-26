import { ArrowRight } from 'lucide-react';
import { SCHEMES } from '../data/schemes';
import { SCHEME_CATEGORIES, type Scheme } from '../types/scheme';
import { useI18n } from '../lib/i18n';
import { MediaImage } from '../components/MediaImage';
import { SchemeCard } from '../components/SchemeCard';

interface HomePageProps {
  schemes?: Scheme[];
  savedIds: string[];
  onToggleSave: (id: string) => void;
  onNavigate: (to: string) => void;
}

export function HomePage({ schemes = SCHEMES, savedIds, onToggleSave, onNavigate }: HomePageProps) {
  const { t } = useI18n();
  const featured = schemes.filter((s) => s.featured);
  const categoryCount = SCHEME_CATEGORIES.length - 1;
  const centralCount = schemes.filter((s) => s.level === 'Central').length;
  const stateCount = schemes.filter((s) => s.level === 'State').length;

  const steps = [
    { number: '01', title: t('homeStep1Title'), description: t('homeStep1Body') },
    { number: '02', title: t('homeStep2Title'), description: t('homeStep2Body') },
    { number: '03', title: t('homeStep3Title'), description: t('homeStep3Body') },
  ];

  return (
    <div>
      {/* Hero */}
      <section className="bg-[#FFFFFF] border-b border-[#E2E8E4]">
        <div className="mx-auto max-w-6xl px-5 sm:px-8 py-12 sm:py-16 lg:py-20">
          <div className="grid lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-xs font-medium text-[#047857]">{t('homeKicker')}</p>

              <h1 className="mt-4 font-display text-[clamp(2.25rem,4vw,3.5rem)] font-bold tracking-tight leading-[1.12] text-[#0F172A] text-balance">
                {t('homeHeroTitle')}
              </h1>

              <p className="mt-5 text-base sm:text-lg leading-relaxed text-[#475569] max-w-xl">
                {t('homeHeroSubtitle')}
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => onNavigate('/check')}
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#047857] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#065F46] whitespace-nowrap cursor-pointer"
                >
                  {t('homePrimaryCta')}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>

                <button
                  type="button"
                  onClick={() => onNavigate('/schemes')}
                  className="inline-flex items-center justify-center rounded-lg border border-[#CBD5CE] bg-[#FFFFFF] px-5 py-3 text-sm font-medium text-[#0F172A] transition-colors hover:bg-[#EFF3F1] whitespace-nowrap cursor-pointer"
                >
                  {t('homeSecondaryCta')}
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
                {schemes.length}
              </p>
              <p className="mt-1 text-sm text-[#475569]">{t('homeStatIndexed')}</p>
            </div>
            <div>
              <p className="font-display text-2xl sm:text-3xl font-bold text-[#0F172A] tabular-nums">
                {categoryCount}
              </p>
              <p className="mt-1 text-sm text-[#475569]">{t('homeStatCategories')}</p>
            </div>
            <div>
              <p className="font-display text-2xl sm:text-3xl font-bold text-[#0F172A] tabular-nums">
                {centralCount} / {stateCount}
              </p>
              <p className="mt-1 text-sm text-[#475569]">{t('homeStatLevels')}</p>
            </div>
            <div>
              <p className="font-display text-2xl sm:text-3xl font-bold text-[#0F172A] tabular-nums">
                {t('homeStatSpeedValue')}
              </p>
              <p className="mt-1 text-sm text-[#475569]">{t('homeStatSpeed')}</p>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Schemes */}
      <section className="mx-auto max-w-6xl px-5 sm:px-8 py-14 sm:py-16">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0F172A]">
              {t('homeFeaturedTitle')}
            </h2>
            <p className="mt-1.5 text-sm text-[#475569]">{t('homeFeaturedSubtitle')}</p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('/schemes')}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#047857] hover:text-[#065F46] hover:underline self-start sm:self-auto whitespace-nowrap cursor-pointer"
          >
            {t('homeViewAll', { count: schemes.length })}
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
              <p className="mt-4 text-xs font-medium text-[#047857]">{t('homeAgriKicker')}</p>
              <h3 className="mt-1.5 font-display text-xl font-semibold text-[#0F172A]">
                {t('homeAgriTitle')}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#475569]">{t('homeAgriBody')}</p>
              <button
                type="button"
                onClick={() => onNavigate('/schemes?category=Agriculture')}
                className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-[#047857] hover:text-[#065F46] hover:underline self-start cursor-pointer"
              >
                {t('homeAgriLink')}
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
              <p className="mt-4 text-xs font-medium text-[#047857]">{t('homeBizKicker')}</p>
              <h3 className="mt-1.5 font-display text-xl font-semibold text-[#0F172A]">
                {t('homeBizTitle')}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#475569]">{t('homeBizBody')}</p>
              <button
                type="button"
                onClick={() => onNavigate('/schemes?category=Business')}
                className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-[#047857] hover:text-[#065F46] hover:underline self-start cursor-pointer"
              >
                {t('homeBizLink')}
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
            {t('homeHowTitle')}
          </h2>
          <p className="mt-2 text-sm sm:text-base text-[#475569]">{t('homeHowSubtitle')}</p>
        </div>

        <div className="mt-10 grid md:grid-cols-3 gap-8 pt-8 border-t border-[#E2E8E4]">
          {steps.map((step) => (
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
              {t('homeCtaTitle')}
            </h3>
            <p className="mt-1 text-sm text-[#475569]">{t('homeCtaSubtitle')}</p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('/check')}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#047857] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#065F46] whitespace-nowrap shrink-0 cursor-pointer"
          >
            {t('homeCtaButton')}
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </section>
    </div>
  );
}
