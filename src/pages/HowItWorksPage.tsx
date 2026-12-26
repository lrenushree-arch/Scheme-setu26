import { useState } from 'react';
import { ArrowRight, ChevronDown } from 'lucide-react';
import { useI18n } from '../lib/i18n';

interface HowItWorksPageProps {
  onNavigate: (to: string) => void;
}

export function HowItWorksPage({ onNavigate }: HowItWorksPageProps) {
  const { t } = useI18n();
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  const process = [
    { number: '01', title: t('howProcess1Title'), body: t('howProcess1Body') },
    { number: '02', title: t('howProcess2Title'), body: t('howProcess2Body') },
    { number: '03', title: t('howProcess3Title'), body: t('howProcess3Body') },
  ];

  const faqs = [
    { q: t('faq1Q'), a: t('faq1A') },
    { q: t('faq2Q'), a: t('faq2A') },
    { q: t('faq3Q'), a: t('faq3A') },
    { q: t('faq4Q'), a: t('faq4A') },
    { q: t('faq5Q'), a: t('faq5A') },
  ];

  return (
    <div className="mx-auto max-w-3xl px-5 sm:px-8 py-10 sm:py-16">
      <div>
        <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#0F172A]">
          {t('howTitle')}
        </h1>
        <p className="mt-3 text-base text-[#475569]">{t('howSubtitle')}</p>
      </div>

      <div className="mt-10 divide-y divide-[#E2E8E4] border-y border-[#E2E8E4]">
        {process.map((item) => (
          <div key={item.number} className="py-6 flex gap-5">
            <span className="font-mono text-sm font-medium text-[#047857] pt-0.5 tabular-nums shrink-0">
              {item.number}
            </span>
            <div>
              <h2 className="font-display text-lg font-semibold text-[#0F172A]">
                {item.title}
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-[#475569]">
                {item.body}
              </p>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-10 grid sm:grid-cols-2 gap-6">
        <div className="rounded-xl border border-[#E2E8E4] bg-[#FFFFFF] p-6">
          <h3 className="font-display text-base font-semibold text-[#0F172A]">
            {t('howGuidanceTitle')}
          </h3>
          <p className="mt-2 text-sm leading-relaxed text-[#475569]">
            {t('howGuidanceBody')}
          </p>
        </div>

        <div className="rounded-xl border border-[#E2E8E4] bg-[#FFFFFF] p-6">
          <h3 className="font-display text-base font-semibold text-[#0F172A]">
            {t('howPrivacyTitle')}
          </h3>
          <p className="mt-2 text-sm leading-relaxed text-[#475569]">
            {t('howPrivacyBody')}
          </p>
        </div>
      </div>

      <section className="mt-12">
        <h2 className="font-display text-2xl font-bold text-[#0F172A] mb-5">
          {t('howFaqTitle')}
        </h2>

        <div className="rounded-xl border border-[#E2E8E4] bg-[#FFFFFF] divide-y divide-[#EFF3F1]">
          {faqs.map((faq, idx) => {
            const isOpen = openIndex === idx;
            return (
              <div key={faq.q}>
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpenIndex(isOpen ? null : idx)}
                  className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-semibold text-[#0F172A] hover:bg-[#F7F9F8] transition-colors cursor-pointer"
                >
                  <span>{faq.q}</span>
                  <ChevronDown
                    className={`h-4 w-4 text-[#64748B] shrink-0 transition-transform ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                    aria-hidden="true"
                  />
                </button>
                {isOpen && (
                  <p className="px-5 pb-4 text-sm leading-relaxed text-[#475569]">
                    {faq.a}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </section>

      <div className="mt-12 rounded-xl border border-[#E2E8E4] bg-[#FFFFFF] p-8 text-center">
        <h2 className="font-display text-xl font-bold text-[#0F172A]">
          {t('howCtaTitle')}
        </h2>
        <p className="mt-2 text-sm text-[#475569]">{t('howCtaBody')}</p>
        <button
          type="button"
          onClick={() => onNavigate('/check')}
          className="mt-5 inline-flex items-center gap-2 rounded-lg bg-[#047857] px-6 py-3 text-sm font-semibold text-white hover:bg-[#065F46] transition-colors cursor-pointer"
        >
          {t('homePrimaryCta')}
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
