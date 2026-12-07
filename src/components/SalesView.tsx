import React, {useMemo, useState} from 'react';
import {
  Clock,
  MessageCircle,
  Phone,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import {ProspectItem, ProspectStage, Vertical, WhatsAppDraft} from '../types';
import {
  buildCallUrl,
  buildWhatsAppUrl,
  formatDueLabel,
  formatINR,
} from '../utils/format';

interface SalesViewProps {
  prospects: ProspectItem[];
  onUpdateStage: (id: string, stage: ProspectStage) => void;
  onSnooze: (id: string, days: number) => void;
  onDelete: (id: string) => void;
  onOpenWhatsApp: (draft: WhatsAppDraft) => void;
  onOpenAdd: () => void;
}

const STAGES: ProspectStage[] = [
  'New Lead',
  'Contacted',
  'Proposal Sent',
  'Negotiation',
  'Won',
  'Lost',
];

const VERTICALS: Array<'All' | Vertical> = ['All', 'CA & Tax', 'Legal', 'Software', 'Operations'];

export const SalesView: React.FC<SalesViewProps> = ({
  prospects,
  onUpdateStage,
  onSnooze,
  onDelete,
  onOpenWhatsApp,
  onOpenAdd,
}) => {
  const [verticalFilter, setVerticalFilter] = useState<'All' | Vertical>('All');
  const [stageFilter, setStageFilter] = useState<'Active' | 'Won' | 'Lost' | 'All'>('Active');
  const [query, setQuery] = useState('');

  const stats = useMemo(() => {
    const active = prospects.filter((p) => p.stage !== 'Won' && p.stage !== 'Lost');
    const won = prospects.filter((p) => p.stage === 'Won');
    return {
      activeCount: active.length,
      activeValue: active.reduce((s, p) => s + p.estimatedValue, 0),
      wonValue: won.reduce((s, p) => s + p.estimatedValue, 0),
    };
  }, [prospects]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return prospects
      .filter((p) => {
        if (verticalFilter !== 'All' && p.vertical !== verticalFilter) return false;
        if (stageFilter === 'Active' && (p.stage === 'Won' || p.stage === 'Lost')) return false;
        if (stageFilter === 'Won' && p.stage !== 'Won') return false;
        if (stageFilter === 'Lost' && p.stage !== 'Lost') return false;
        if (q) {
          const hay = `${p.name} ${p.company} ${p.pitchService} ${p.source} ${p.notes}`.toLowerCase();
          return hay.includes(q);
        }
        return true;
      })
      .sort((a, b) => a.nextFollowUpDate.localeCompare(b.nextFollowUpDate));
  }, [prospects, verticalFilter, stageFilter, query]);

  const getPitchMessage = (p: ProspectItem) =>
    `Namaste ${p.name}, following up regarding ${p.pitchService} for ${p.company || 'your business'}. Let me know if we can connect for a quick 10-minute call today to finalize details.`;

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">
            Sales &amp; Prospects
          </h1>
          <p className="text-xs text-slate-500 mt-0.5 font-mono tabular-nums">
            {stats.activeCount} active leads · Pipeline {formatINR(stats.activeValue)}
            {stats.wonValue > 0 ? ` · Won ${formatINR(stats.wonValue)}` : ''}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="relative flex-1 sm:w-60">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search lead, company, pitch..."
              className="w-full min-h-[42px] pl-9 pr-3 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-teal-600"
            />
          </div>
          <button
            type="button"
            onClick={onOpenAdd}
            className="inline-flex items-center justify-center gap-1.5 min-h-[42px] px-3.5 rounded-xl bg-teal-700 text-white text-xs font-semibold hover:bg-teal-800 transition whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Add Lead</span>
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {VERTICALS.map((v) => {
            const active = verticalFilter === v;
            return (
              <button
                key={v}
                type="button"
                onClick={() => setVerticalFilter(v)}
                className={`min-h-[40px] px-3.5 rounded-xl text-xs font-semibold transition whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-slate-900 text-white'
                    : 'bg-white border border-slate-200 text-slate-600 hover:text-slate-900'
                }`}
              >
                {v}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-xl self-start sm:self-auto">
          {(['Active', 'Won', 'Lost', 'All'] as const).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setStageFilter(s)}
              className={`min-h-[36px] px-3 rounded-lg text-xs font-medium transition whitespace-nowrap ${
                stageFilter === s
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      {/* Prospects Grid */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl bg-white border border-slate-200/80 p-10 text-center">
          <p className="text-sm font-semibold text-slate-800">No prospects in this view</p>
          <p className="text-xs text-slate-500 mt-1">
            Add new clients or existing CA/Legal clients you can cross-sell software or retainers to.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
          {filtered.map((lead) => {
            const due = formatDueLabel(lead.nextFollowUpDate);
            return (
              <article
                key={lead.id}
                className="rounded-2xl bg-white border border-slate-200/80 p-4 flex flex-col justify-between gap-3"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="text-sm font-semibold text-slate-900 truncate">
                        {lead.name}
                        {lead.company ? (
                          <span className="font-normal text-slate-500"> · {lead.company}</span>
                        ) : null}
                      </h3>
                      <p className="text-xs font-medium text-teal-800 mt-0.5">
                        Pitch: {lead.pitchService}
                      </p>
                    </div>
                    <p className="text-base font-bold text-slate-900 font-mono tabular-nums shrink-0">
                      {formatINR(lead.estimatedValue)}
                    </p>
                  </div>

                  <div className="mt-2 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-slate-500">
                    <span>{lead.vertical}</span>
                    <span aria-hidden="true">·</span>
                    <span
                      className={
                        lead.stage === 'Won'
                          ? 'text-teal-700 font-semibold'
                          : lead.stage === 'Lost'
                            ? 'text-slate-400'
                            : 'text-slate-800 font-medium'
                      }
                    >
                      {lead.stage}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span
                      className={`font-mono tabular-nums ${
                        due.isOverdue
                          ? 'text-red-700 font-semibold'
                          : due.isToday
                            ? 'text-amber-700 font-semibold'
                            : ''
                      }`}
                    >
                      Follow-up: {due.label}
                    </span>
                    {lead.source && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>{lead.source}</span>
                      </>
                    )}
                  </div>

                  {lead.notes && (
                    <p className="mt-2 text-xs text-slate-600 leading-relaxed">{lead.notes}</p>
                  )}
                </div>

                <div className="pt-2.5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                  <select
                    aria-label="Update prospect stage"
                    value={lead.stage}
                    onChange={(e) => onUpdateStage(lead.id, e.target.value as ProspectStage)}
                    className="min-h-[40px] rounded-xl border border-slate-200 bg-slate-50 px-2.5 text-xs font-medium text-slate-700 focus:outline-none focus:border-teal-600"
                  >
                    {STAGES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>

                  <div className="flex items-center gap-1.5">
                    {lead.phone && (
                      <>
                        <a
                          href={buildWhatsAppUrl(lead.phone, getPitchMessage(lead))}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 min-h-[40px] px-3 rounded-xl bg-emerald-700 text-white text-xs font-semibold hover:bg-emerald-800 transition whitespace-nowrap"
                        >
                          <MessageCircle className="w-3.5 h-3.5 shrink-0" />
                          <span>WhatsApp</span>
                        </a>
                        <button
                          type="button"
                          onClick={() =>
                            onOpenWhatsApp({
                              name: lead.name,
                              phone: lead.phone,
                              purpose: 'Sales',
                              subject: lead.pitchService,
                              amount: lead.estimatedValue,
                              date: lead.nextFollowUpDate,
                              initialMessage: getPitchMessage(lead),
                            })
                          }
                          className="min-h-[40px] px-2.5 rounded-xl border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
                        >
                          Edit
                        </button>
                        <a
                          href={buildCallUrl(lead.phone)}
                          aria-label={`Call ${lead.name}`}
                          className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50"
                        >
                          <Phone className="w-4 h-4" />
                        </a>
                      </>
                    )}
                    <button
                      type="button"
                      onClick={() => onSnooze(lead.id, 3)}
                      title="Push next follow-up +3 days"
                      className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50"
                    >
                      <Clock className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(lead.id)}
                      aria-label={`Delete ${lead.name}`}
                      className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-400 hover:text-red-700 hover:bg-red-50 transition"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
