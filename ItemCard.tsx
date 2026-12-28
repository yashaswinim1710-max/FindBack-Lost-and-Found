import { ArrowUpRight, CheckCircle2, Clock, Lock, MapPin, MessageSquare } from 'lucide-react';
import { useFindBack } from '../context/FindBackContext';
import { ItemReport } from '../types/findback';
import { CategoryIcon } from './CategoryIcon';

interface ItemCardProps {
  item: ItemReport;
  onSelect: (item: ItemReport) => void;
}

export function ItemCard({ item, onSelect }: ItemCardProps) {
  const { user } = useFindBack();
  const isFound = item.type === 'found';
  const isOwner = Boolean(user && user.uid === item.reporterId);

  const statusMeta = {
    Active: {
      label: 'Active',
      icon: Clock,
      textClass: 'text-[#0F766E]',
    },
    'In Discussion': {
      label: 'In Discussion',
      icon: MessageSquare,
      textClass: 'text-[#183252]',
    },
    'Returned Safely': {
      label: 'Returned Safely',
      icon: CheckCircle2,
      textClass: 'text-slate-600',
    },
  }[item.statusLabel];

  const StatusIcon = statusMeta.icon;

  const ctaLabel = isFound
    ? isOwner
      ? item.statusLabel === 'In Discussion'
        ? 'Open Discussion'
        : 'Review Answers'
      : item.statusLabel === 'Active'
        ? 'Verify or Claim'
        : 'View Status'
    : isOwner
      ? 'Manage Report'
      : 'View Details';

  return (
    <article className="group bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between transition-colors duration-150 hover:border-[#0D9488]/60">
      <div>
        {/* Clean unboxed 1-line metadata kicker (zero pill badges) */}
        <div className="flex items-center justify-between gap-3 text-xs text-slate-500 mb-4">
          <div className="flex items-center gap-1.5 min-w-0 truncate">
            <span className="font-semibold text-[#0F2138]">
              {isFound ? 'Found Item' : 'Lost Item'}
            </span>
            <span aria-hidden="true">·</span>
            <span>{item.category}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">{item.dateEvent}</span>
          </div>
          <span
            className={`inline-flex items-center gap-1 font-medium whitespace-nowrap shrink-0 ${statusMeta.textClass}`}
          >
            <StatusIcon className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{statusMeta.label}</span>
          </span>
        </div>

        {/* Category emblem + Item Name (strictly zero photographs of belongings) */}
        <div className="flex items-start gap-3.5 mb-3">
          <div
            className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${
              isFound
                ? 'bg-[#0D9488]/10 text-[#0F766E]'
                : 'bg-[#0F2138]/8 text-[#0F2138]'
            }`}
          >
            <CategoryIcon category={item.category} className="w-5 h-5" />
          </div>
          <h3 className="text-base font-bold text-[#0F2138] leading-snug line-clamp-2 group-hover:text-[#0F766E] transition-colors">
            {item.title}
          </h3>
        </div>

        {item.description && (
          <p className="text-sm text-slate-600 leading-relaxed line-clamp-2 mb-3">
            {item.description}
          </p>
        )}

        <div className="flex items-center gap-1.5 text-xs text-slate-500 mb-3">
          <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden="true" />
          <span className="truncate">{item.location}</span>
        </div>

        {isFound && (
          <div className="flex items-center gap-1.5 text-xs text-[#0F766E] mb-1">
            <Lock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span className="truncate">
              {item.statusLabel === 'Active'
                ? 'Photo hidden · Verification question active'
                : item.statusLabel === 'In Discussion'
                  ? 'Photo hidden · In private discussion'
                  : 'Photo hidden · Returned safely'}
            </span>
          </div>
        )}
      </div>

      {/* Footer row */}
      <div className="pt-4 mt-4 border-t border-slate-100 flex items-center justify-between gap-3">
        <div className="text-xs text-slate-500 truncate">
          <span>Reported by {item.reporterName}</span>
        </div>

        <button
          type="button"
          onClick={() => onSelect(item)}
          className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-[#0F2138] hover:text-white bg-slate-100 hover:bg-[#0F2138] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9488]"
        >
          <span>{ctaLabel}</span>
          <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      </div>
    </article>
  );
}
