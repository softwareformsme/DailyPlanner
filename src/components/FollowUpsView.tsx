import React, {useMemo, useState} from 'react';
import {
  Check,
  Clock,
  MessageCircle,
  Phone,
  Plus,
  Trash2,
} from 'lucide-react';
import {FollowUpItem, FollowUpPurpose, WhatsAppDraft} from '../types';
import {
  buildCallUrl,
  buildWhatsAppUrl,
  formatDueLabel,
} from '../utils/format';

interface FollowUpsViewProps {
  followUps: FollowUpItem[];
  onToggleDone: (id: string) => void;
  onSnooze: (id: string, days: number) => void;
  onDelete: (id: string) => void;
  onOpenWhatsApp: (draft: WhatsAppDraft) => void;
  onOpenAdd: () => void;
}

const PURPOSES: Array<'All' | FollowUpPurpose> = ['All', 'Sales', 'Operation', 'Payment'];

export const FollowUpsView: React.FC<FollowUpsViewProps> = ({
  followUps,
  onToggleDone,
  onSnooze,
  onDelete,
  onOpenWhatsApp,
  onOpenAdd,
}) => {
  const [purposeFilter, setPurposeFilter] = useState<'All' | FollowUpPurpose>('All');
  const [showDone, setShowDone] = useState(false);

  const counts = useMemo(() => {
    const pending = followUps.filter((f) => f.status === 'Pending');
    return {
      total: pending.length,
      sales: pending.filter((f) => f.purpose === 'Sales').length,
      operation: pending.filter((f) => f.purpose === 'Operation').length,
      payment: pending.filter((f) => f.purpose === 'Payment').length,
    };
  }, [followUps]);

  const filtered = useMemo(() => {
    return followUps
      .filter((f) => (purposeFilter === 'All' ? true : f.purpose === purposeFilter))
      .filter((f) => (showDone ? true : f.status === 'Pending'))
      .sort((a, b) => {
        if (a.status === 'Done' && b.status !== 'Done') return 1;
        if (b.status === 'Done' && a.status !== 'Done') return -1;
        return a.dueDate.localeCompare(b.dueDate);
      });
  }, [followUps, purposeFilter, showDone]);

  const getMessage = (f: FollowUpItem) =>
    f.defaultMessage ||
    `Namaste ${f.contactName}, following up regarding ${f.subject}. Please update when convenient.`;

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">
            Follow-up Queue
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            {counts.sales} sales · {counts.operation} operations · {counts.payment} payment
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenAdd}
          className="inline-flex items-center justify-center gap-1.5 min-h-[42px] px-3.5 rounded-xl bg-teal-700 text-white text-xs font-semibold hover:bg-teal-800 transition whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Add Follow-up</span>
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-xl overflow-x-auto no-scrollbar">
          {PURPOSES.map((p) => {
            const active = purposeFilter === p;
            const c =
              p === 'All'
                ? counts.total
                : p === 'Sales'
                  ? counts.sales
                  : p === 'Operation'
                    ? counts.operation
                    : counts.payment;
            return (
              <button
                key={p}
                type="button"
                onClick={() => setPurposeFilter(p)}
                className={`flex-1 sm:flex-none min-h-[38px] px-3.5 rounded-lg text-xs font-semibold transition whitespace-nowrap ${
                  active
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {p} ({c})
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => setShowDone((v) => !v)}
          className={`self-start sm:self-auto min-h-[40px] px-3 rounded-xl border text-xs font-medium transition whitespace-nowrap ${
            showDone
              ? 'border-teal-600 bg-teal-50 text-teal-900'
              : 'border-slate-200 bg-white text-slate-600 hover:text-slate-900'
          }`}
        >
          {showDone ? 'Showing Completed' : 'Show Completed'}
        </button>
      </div>

      {/* Follow-up Cards */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl bg-white border border-slate-200/80 p-10 text-center">
          <p className="text-sm font-semibold text-slate-800">No pending follow-ups here</p>
          <p className="text-xs text-slate-500 mt-1">
            Add a sales, operations, or payment reminder with pre-filled WhatsApp text.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
          {filtered.map((item) => {
            const due = formatDueLabel(item.dueDate);
            const isDone = item.status === 'Done';
            return (
              <article
                key={item.id}
                className="rounded-2xl bg-white border border-slate-200/80 p-4 flex flex-col justify-between gap-3"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3
                        className={`text-sm font-semibold truncate ${
                          isDone ? 'line-through text-slate-400' : 'text-slate-900'
                        }`}
                      >
                        {item.contactName}
                        {item.company ? (
                          <span className="font-normal text-slate-500"> · {item.company}</span>
                        ) : null}
                      </h3>
                      <p className="text-xs text-slate-700 mt-1 leading-relaxed">
                        {item.subject}
                      </p>
                    </div>
                  </div>

                  <div className="mt-2 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-slate-500">
                    <span
                      className={
                        item.purpose === 'Payment'
                          ? 'text-red-700 font-semibold'
                          : item.purpose === 'Sales'
                            ? 'text-teal-700 font-semibold'
                            : 'text-slate-800 font-medium'
                      }
                    >
                      {item.purpose}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{item.vertical}</span>
                    <span aria-hidden="true">·</span>
                    <span
                      className={`font-mono tabular-nums ${
                        isDone
                          ? 'text-teal-700'
                          : due.isOverdue
                            ? 'text-red-700 font-semibold'
                            : due.isToday
                              ? 'text-amber-700 font-semibold'
                              : ''
                      }`}
                    >
                      {isDone ? 'Completed' : due.label}
                    </span>
                  </div>

                  {item.defaultMessage && (
                    <p className="mt-2.5 text-xs text-slate-500 bg-slate-50 rounded-xl p-2.5 leading-relaxed">
                      “{item.defaultMessage}”
                    </p>
                  )}

                  {item.notes && (
                    <p className="mt-1.5 text-xs text-slate-500">Note: {item.notes}</p>
                  )}
                </div>

                <div className="pt-2.5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 flex-1 sm:flex-none">
                    <a
                      href={buildWhatsAppUrl(item.phone, getMessage(item))}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3.5 rounded-xl bg-emerald-700 text-white text-xs font-semibold hover:bg-emerald-800 transition whitespace-nowrap"
                    >
                      <MessageCircle className="w-4 h-4 shrink-0" />
                      <span>WhatsApp</span>
                    </a>
                    <button
                      type="button"
                      onClick={() =>
                        onOpenWhatsApp({
                          name: item.contactName,
                          phone: item.phone,
                          purpose: item.purpose,
                          subject: item.subject,
                          date: item.dueDate,
                          initialMessage: getMessage(item),
                        })
                      }
                      className="min-h-[40px] px-2.5 rounded-xl border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
                    >
                      Templates
                    </button>
                    {item.phone && (
                      <a
                        href={buildCallUrl(item.phone)}
                        aria-label={`Call ${item.contactName}`}
                        className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50"
                      >
                        <Phone className="w-4 h-4" />
                      </a>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5">
                    {!isDone && (
                      <button
                        type="button"
                        onClick={() => onSnooze(item.id, 1)}
                        title="Snooze +1 day"
                        className="inline-flex items-center gap-1 min-h-[40px] px-2.5 rounded-xl border border-slate-200 text-xs font-medium text-slate-600 hover:bg-slate-50 whitespace-nowrap"
                      >
                        <Clock className="w-3.5 h-3.5" />
                        <span>+1d</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onToggleDone(item.id)}
                      className={`inline-flex items-center gap-1 min-h-[40px] px-3 rounded-xl text-xs font-semibold transition whitespace-nowrap ${
                        isDone
                          ? 'border border-slate-200 text-slate-600 hover:bg-slate-50'
                          : 'bg-slate-900 text-white hover:bg-slate-800'
                      }`}
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>{isDone ? 'Reopen' : 'Done'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(item.id)}
                      aria-label={`Delete follow-up for ${item.contactName}`}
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
