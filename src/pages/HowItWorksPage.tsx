import { useState } from 'react';
import { ArrowRight, ChevronDown } from 'lucide-react';

interface HowItWorksPageProps {
  onNavigate: (to: string) => void;
}

const PROCESS = [
  {
    number: '01',
    title: 'Answer seven simple questions',
    body: 'Share your age, gender, social category, education level, primary occupation, approximate annual family income, and state.',
  },
  {
    number: '02',
    title: 'Validated eligibility matching',
    body: 'Your details are verified on both the frontend and backend against eligibility rules for every central and state programme listed.',
  },
  {
    number: '03',
    title: 'Review matches, gaps, and documents',
    body: 'See the programmes you appear eligible for, inspect unmet rules on others, save a shortlist to your account, and visit official portals.',
  },
];

const FAQS = [
  {
    q: 'Is SchemeSetu free to use?',
    a: 'Yes. Creating an account, checking eligibility, browsing schemes, and saving a shortlist are completely free.',
  },
  {
    q: 'How is my account protected?',
    a: 'Passwords are never stored in plain text — they are salted and hashed securely on the server using scrypt. Sessions use HTTP-only cookies and stay active until you log out or they expire.',
  },
  {
    q: 'Is this an official government website?',
    a: 'No. SchemeSetu is an independent guidance helper. Every scheme detail page links directly to the corresponding official .gov.in or .nic.in portal where applications are submitted.',
  },
  {
    q: 'How accurate are the eligibility matches?',
    a: 'Criteria reflect common public rules for central and state programmes, including age bounds, income ceilings, category eligibility, and occupation. Always confirm final terms and current deadlines on the official portal.',
  },
  {
    q: 'Can I save schemes to revisit later?',
    a: 'Yes. Once logged in, bookmark any scheme to build your personal shortlist and access your most recent eligibility results anytime.',
  },
];

export function HowItWorksPage({ onNavigate }: HowItWorksPageProps) {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <div className="mx-auto max-w-3xl px-5 sm:px-8 py-10 sm:py-16">
      <div>
        <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#0F172A]">
          How SchemeSetu works
        </h1>
        <p className="mt-3 text-base text-[#475569]">
          Straightforward eligibility matching without sign-up walls or hidden data tracking.
        </p>
      </div>

      <div className="mt-10 divide-y divide-[#E2E8E4] border-y border-[#E2E8E4]">
        {PROCESS.map((item) => (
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
            Guidance only
          </h3>
          <p className="mt-2 text-sm leading-relaxed text-[#475569]">
            Results help you shortlist quickly. Final eligibility and disbursal decisions are
            always made by the respective government authority.
          </p>
        </div>

        <div className="rounded-xl border border-[#E2E8E4] bg-[#FFFFFF] p-6">
          <h3 className="font-display text-base font-semibold text-[#0F172A]">
            Private by design
          </h3>
          <p className="mt-2 text-sm leading-relaxed text-[#475569]">
            No logins, no tracking pixels, and no server storage. Closing or clearing your
            browser removes saved preferences immediately.
          </p>
        </div>
      </div>

      <section className="mt-12">
        <h2 className="font-display text-2xl font-bold text-[#0F172A] mb-5">
          Frequently asked questions
        </h2>

        <div className="rounded-xl border border-[#E2E8E4] bg-[#FFFFFF] divide-y divide-[#EFF3F1]">
          {FAQS.map((faq, idx) => {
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
          Ready to check your eligibility?
        </h2>
        <p className="mt-2 text-sm text-[#475569]">
          It takes less than two minutes to see programmes tailored to your profile.
        </p>
        <button
          type="button"
          onClick={() => onNavigate('/check')}
          className="mt-5 inline-flex items-center gap-2 rounded-lg bg-[#047857] px-6 py-3 text-sm font-semibold text-white hover:bg-[#065F46] transition-colors cursor-pointer"
        >
          Check my eligibility
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
