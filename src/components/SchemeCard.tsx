import { ArrowUpRight, Bookmark, Check, X } from 'lucide-react';
import type { Scheme } from '../types/scheme';
import { useI18n } from '../lib/i18n';

interface SchemeCardProps {
  scheme: Scheme;
  saved: boolean;
  onToggleSave: (id: string) => void;
  onOpen: (id: string) => void;
  status?: 'eligible' | 'ineligible';
  reasons?: string[];
}

export function SchemeCard({
  scheme,
  saved,
  onToggleSave,
  onOpen,
  status,
  reasons,
}: SchemeCardProps) {
  const { t, tOption } = useI18n();

  return (
    <article className="group flex flex-col rounded-xl border border-[#E2E8E4] bg-[#FFFFFF] p-6 transition-colors hover:border-[#CBD5CE]">
      <div className="flex items-start justify-between gap-3">
        <p className="text-xs text-[#64748B] leading-relaxed">
          <span className="font-medium text-[#047857]">{tOption(scheme.category)}</span>
          <span aria-hidden="true"> · </span>
          <span>{tOption(scheme.level)}</span>
          {status === 'eligible' && (
            <>
              <span aria-hidden="true"> · </span>
              <span className="inline-flex items-center gap-1 font-medium text-[#065F46]">
                <Check className="h-3 w-3" aria-hidden="true" />
                {t('cardEligible')}
              </span>
            </>
          )}
          {status === 'ineligible' && (
            <>
              <span aria-hidden="true"> · </span>
              <span className="inline-flex items-center gap-1 font-medium text-[#64748B]">
                <X className="h-3 w-3" aria-hidden="true" />
                {t('cardNotMatched')}
              </span>
            </>
          )}
        </p>

        <button
          type="button"
          onClick={() => onToggleSave(scheme.id)}
          aria-label={
            saved
              ? t('cardRemoveSave', { name: scheme.name })
              : t('cardSave', { name: scheme.name })
          }
          aria-pressed={saved}
          className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md transition-colors cursor-pointer ${
            saved
              ? 'bg-[#ECFDF5] text-[#047857]'
              : 'text-[#64748B] hover:bg-[#EFF3F1] hover:text-[#0F172A]'
          }`}
        >
          <Bookmark className={`h-4 w-4 ${saved ? 'fill-current' : ''}`} />
        </button>
      </div>

      <h3 className="mt-2.5 font-display text-base font-semibold leading-snug text-[#0F172A]">
        <a
          href={`#/schemes/${scheme.id}`}
          onClick={(e) => {
            e.preventDefault();
            onOpen(scheme.id);
          }}
          className="hover:text-[#047857] transition-colors"
        >
          {scheme.name}
        </a>
      </h3>

      <p className="mt-1 text-xs text-[#64748B]">{scheme.ministry}</p>

      <p className="mt-3 text-sm leading-relaxed text-[#475569] flex-1">
        {scheme.summary}
      </p>

      <p className="mt-4 text-sm font-semibold text-[#0F172A] tabular-nums">
        {scheme.award}
      </p>

      {reasons && reasons.length > 0 && (
        <p className="mt-2.5 text-xs leading-relaxed text-[#9A3412] bg-[#FFF7ED] rounded-md px-3 py-2">
          {t('cardUnmetPrefix')} {reasons.join(' · ')}
        </p>
      )}

      <div className="mt-5 pt-4 border-t border-[#EFF3F1] flex items-center justify-between gap-4 text-sm">
        <a
          href={`#/schemes/${scheme.id}`}
          onClick={(e) => {
            e.preventDefault();
            onOpen(scheme.id);
          }}
          className="font-medium text-[#047857] hover:text-[#065F46] hover:underline whitespace-nowrap"
        >
          {t('cardViewDetails')}
        </a>

        <a
          href={scheme.link}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 text-[#475569] hover:text-[#0F172A] transition-colors whitespace-nowrap"
        >
          {t('cardOfficialPortal')}
          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
        </a>
      </div>
    </article>
  );
}
