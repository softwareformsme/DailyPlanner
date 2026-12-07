import React from 'react';
import {
  ArrowRight,
  CalendarClock,
  Check,
  CheckCircle2,
  Clock,
  MessageCircle,
  Phone,
  Plus,
} from 'lucide-react';
import {
  AppData,
  FollowUpItem,
  PaymentItem,
  TabId,
  TaskItem,
  Vertical,
  WhatsAppDraft,
} from '../types';
import {
  buildCallUrl,
  buildWhatsAppUrl,
  formatDueLabel,
  formatINR,
  getDaysDiff,
} from '../utils/format';

interface TodayViewProps {
  data: AppData;
  onNavigate: (tab: TabId) => void;
  onCycleTask: (id: string) => void;
  onMarkPaid: (id: string) => void;
  onToggleFollowUp: (id: string) => void;
  onSnoozeFollowUp: (id: string, days: number) => void;
  onOpenWhatsApp: (draft: WhatsAppDraft) => void;
  onQuickAddPreset: (preset: {
    title: string;
    vertical: Vertical;
    serviceType: string;
    priority: 'Urgent' | 'High' | 'Normal';
  }) => void;
  onOpenAdd: (kind: 'task' | 'payment' | 'prospect' | 'followup') => void;
}

const STATUTORY_PRESETS: Array<{
  label: string;
  title: string;
  vertical: Vertical;
  serviceType: string;
  priority: 'Urgent' | 'High' | 'Normal';
}> = [
  {
    label: 'GSTR-1 (11th)',
    title: 'GSTR-1 Return Filing',
    vertical: 'CA & Tax',
    serviceType: 'GSTR-1 Filing',
    priority: 'High',
  },
  {
    label: 'GSTR-3B (20th)',
    title: 'GSTR-3B Reconciliation & Filing',
    vertical: 'CA & Tax',
    serviceType: 'GSTR-3B Filing',
    priority: 'Urgent',
  },
  {
    label: 'TDS Deposit (7th)',
    title: 'Monthly TDS Challan Deposit',
    vertical: 'CA & Tax',
    serviceType: 'TDS Return (24Q/26Q)',
    priority: 'High',
  },
  {
    label: 'Sec 138 Notice',
    title: 'Draft & Send Section 138 Legal Notice',
    vertical: 'Legal',
    serviceType: 'Legal Notice (Sec 138)',
    priority: 'Urgent',
  },
  {
    label: 'Software Demo',
    title: 'Client Software Demo & Proposal',
    vertical: 'Software',
    serviceType: 'SaaS Demo & Onboarding',
    priority: 'Normal',
  },
];

export const TodayView: React.FC<TodayViewProps> = ({
  data,
  onNavigate,
  onCycleTask,
  onMarkPaid,
  onToggleFollowUp,
  onSnoozeFollowUp,
  onOpenWhatsApp,
  onQuickAddPreset,
  onOpenAdd,
}) => {
  const activeTasks = data.tasks.filter((t) => t.status !== 'Done');
  const urgentOrDueTasks = [...activeTasks]
    .filter((t) => t.priority === 'Urgent' || getDaysDiff(t.dueDate) <= 3)
    .sort((a, b) => {
      const aUrg = a.priority === 'Urgent' ? 0 : 1;
      const bUrg = b.priority === 'Urgent' ? 0 : 1;
      if (aUrg !== bUrg) return aUrg - bUrg;
      return a.dueDate.localeCompare(b.dueDate);
    });

  const pendingReceivables = data.payments.filter(
    (p) => p.type === 'Receivable' && p.status !== 'Paid',
  );
  const receivableTotal = pendingReceivables.reduce(
    (sum, p) => sum + Math.max(0, p.amount - p.paidAmount),
    0,
  );

  const pendingOutflow = data.payments.filter(
    (p) => (p.type === 'Payable' || p.type === 'Bill') && p.status !== 'Paid',
  );
  const outflowTotal = pendingOutflow.reduce(
    (sum, p) => sum + Math.max(0, p.amount - p.paidAmount),
    0,
  );

  const openProspects = data.prospects.filter(
    (p) => p.stage !== 'Won' && p.stage !== 'Lost',
  );
  const pipelineValue = openProspects.reduce((sum, p) => sum + p.estimatedValue, 0);

  const pendingFollowUps = [...data.followUps]
    .filter((f) => f.status === 'Pending')
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate));

  const dueSoonPayments = [...data.payments]
    .filter((p) => p.status !== 'Paid')
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
    .slice(0, 5);

  const todayFormatted = new Date().toLocaleDateString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });

  const renderTaskMessage = (t: TaskItem) =>
    `Namaste ${t.clientName}, update regarding ${t.title} (${formatDueLabel(t.dueDate).label}). Please share pending details or confirm when convenient.`;

  const renderPaymentMessage = (p: PaymentItem) => {
    const bal = Math.max(0, p.amount - p.paidAmount);
    if (p.type === 'Receivable') {
      return `Namaste ${p.partyName}, gentle reminder for ${p.title}. Balance due is ${formatINR(bal)} (${formatDueLabel(p.dueDate).label}). Please share screenshot once transferred.`;
    }
    return `Hello ${p.partyName}, update regarding ${p.title} (${formatINR(bal)}). Will process and confirm shortly.`;
  };

  const renderFollowUpMessage = (f: FollowUpItem) =>
    f.defaultMessage ||
    `Namaste ${f.contactName}, following up regarding ${f.subject}. Please let me know a good time to connect.`;

  return (
    <div className="space-y-6">
      {/* Compact Welcome & Date Strip */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-slate-500">{todayFormatted}</p>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 mt-0.5">
            Practice Command Center
          </h1>
        </div>
        <button
          type="button"
          onClick={() => onOpenAdd('task')}
          className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-800 hover:bg-slate-50 transition whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4 text-teal-700" />
          <span>Quick Task</span>
        </button>
      </div>

      {/* 4-Card KPI Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <button
          type="button"
          onClick={() => onNavigate('tasks')}
          className="text-left rounded-2xl bg-white p-4 border border-slate-200/80 hover:border-slate-300 transition active:scale-[0.99]"
        >
          <p className="text-xs font-medium text-slate-500">Urgent &amp; Due Soon</p>
          <p className="mt-1.5 text-2xl font-bold text-slate-900 font-mono tabular-nums">
            {urgentOrDueTasks.length}
          </p>
          <p className="mt-1 text-xs text-slate-500 truncate">
            {activeTasks.length} total pending tasks
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('money')}
          className="text-left rounded-2xl bg-white p-4 border border-slate-200/80 hover:border-slate-300 transition active:scale-[0.99]"
        >
          <p className="text-xs font-medium text-slate-500">Aana Baki (Receivable)</p>
          <p className="mt-1.5 text-2xl font-bold text-teal-700 font-mono tabular-nums truncate">
            {formatINR(receivableTotal)}
          </p>
          <p className="mt-1 text-xs text-slate-500 truncate">
            {pendingReceivables.length} unpaid invoices
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('money')}
          className="text-left rounded-2xl bg-white p-4 border border-slate-200/80 hover:border-slate-300 transition active:scale-[0.99]"
        >
          <p className="text-xs font-medium text-slate-500">Dena &amp; Bills Baki</p>
          <p className="mt-1.5 text-2xl font-bold text-red-700 font-mono tabular-nums truncate">
            {formatINR(outflowTotal)}
          </p>
          <p className="mt-1 text-xs text-slate-500 truncate">
            {pendingOutflow.length} payouts &amp; bills due
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('sales')}
          className="text-left rounded-2xl bg-white p-4 border border-slate-200/80 hover:border-slate-300 transition active:scale-[0.99]"
        >
          <p className="text-xs font-medium text-slate-500">Sales Pipeline</p>
          <p className="mt-1.5 text-2xl font-bold text-slate-900 font-mono tabular-nums truncate">
            {formatINR(pipelineValue)}
          </p>
          <p className="mt-1 text-xs text-slate-500 truncate">
            {openProspects.length} active prospects
          </p>
        </button>
      </div>

      {/* Main 2-Column Desktop / Stacked Mobile Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Urgent Deadlines + Cashflow Dues */}
        <div className="lg:col-span-7 space-y-6">
          {/* Urgent & Upcoming Deadlines */}
          <section className="rounded-2xl bg-white border border-slate-200/80 overflow-hidden">
            <div className="flex items-center justify-between px-4 sm:px-5 py-3.5 border-b border-slate-100">
              <div>
                <h2 className="text-sm font-semibold text-slate-900">
                  Urgent Work &amp; Deadlines
                </h2>
                <p className="text-xs text-slate-500">
                  CA filings, legal notices, court dates &amp; software deliveries
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('tasks')}
                className="inline-flex items-center gap-1 min-h-[40px] px-2 text-xs font-semibold text-teal-700 hover:text-teal-800 whitespace-nowrap shrink-0"
              >
                <span>All Tasks</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {urgentOrDueTasks.length === 0 ? (
              <div className="px-5 py-8 text-center">
                <CheckCircle2 className="w-8 h-8 text-teal-600 mx-auto" />
                <p className="mt-2 text-sm font-medium text-slate-800">
                  No urgent deadlines right now
                </p>
                <p className="text-xs text-slate-500 mt-0.5">
                  Use Quick Add or presets below to schedule your next filing or delivery.
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-slate-100">
                {urgentOrDueTasks.slice(0, 6).map((task) => {
                  const due = formatDueLabel(task.dueDate);
                  return (
                    <li
                      key={task.id}
                      className="px-4 sm:px-5 py-3.5 flex items-start gap-3 hover:bg-slate-50/70 transition-colors"
                    >
                      <button
                        type="button"
                        onClick={() => onCycleTask(task.id)}
                        title="Tap to update status"
                        className="mt-0.5 min-h-[44px] min-w-[44px] -m-2.5 flex items-center justify-center shrink-0 text-slate-400 hover:text-teal-700"
                      >
                        <span className="w-5 h-5 rounded-full border-2 border-current flex items-center justify-center">
                          {task.status === 'In Progress' && (
                            <span className="w-2 h-2 rounded-full bg-teal-600" />
                          )}
                        </span>
                      </button>

                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-slate-900 leading-snug">
                          {task.title}
                        </p>
                        <div className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-slate-500">
                          <span className="font-medium text-slate-700">{task.clientName}</span>
                          <span aria-hidden="true">·</span>
                          <span>{task.vertical}</span>
                          <span aria-hidden="true">·</span>
                          <span
                            className={
                              due.isOverdue
                                ? 'text-red-700 font-semibold'
                                : due.isToday
                                  ? 'text-amber-700 font-semibold'
                                  : 'text-slate-600'
                            }
                          >
                            {due.label}
                          </span>
                          {task.priority === 'Urgent' && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="text-red-700 font-semibold">Urgent</span>
                            </>
                          )}
                          {task.status === 'Waiting Client' && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="text-amber-700 font-medium">Waiting Client</span>
                            </>
                          )}
                        </div>
                      </div>

                      {task.phone && (
                        <div className="flex items-center gap-1 shrink-0">
                          <a
                            href={buildWhatsAppUrl(task.phone, renderTaskMessage(task))}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`WhatsApp ${task.clientName}`}
                            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-emerald-700 hover:bg-emerald-50 transition"
                          >
                            <MessageCircle className="w-5 h-5" />
                          </a>
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          {/* Upcoming Payments & Bills */}
          <section className="rounded-2xl bg-white border border-slate-200/80 overflow-hidden">
            <div className="flex items-center justify-between px-4 sm:px-5 py-3.5 border-b border-slate-100">
              <div>
                <h2 className="text-sm font-semibold text-slate-900">
                  Cashflow &amp; Bills Watchlist
                </h2>
                <p className="text-xs text-slate-500">
                  Pending collections, vendor payouts &amp; monthly bills
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('money')}
                className="inline-flex items-center gap-1 min-h-[40px] px-2 text-xs font-semibold text-teal-700 hover:text-teal-800 whitespace-nowrap shrink-0"
              >
                <span>Open Ledger</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {dueSoonPayments.length === 0 ? (
              <div className="px-5 py-7 text-center text-xs text-slate-500">
                All payments and bills are settled.
              </div>
            ) : (
              <ul className="divide-y divide-slate-100">
                {dueSoonPayments.map((item) => {
                  const balance = Math.max(0, item.amount - item.paidAmount);
                  const due = formatDueLabel(item.dueDate);
                  const isInflow = item.type === 'Receivable';
                  return (
                    <li
                      key={item.id}
                      className="px-4 sm:px-5 py-3.5 flex items-center justify-between gap-3 hover:bg-slate-50/70 transition-colors"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-slate-900 truncate">
                          {item.partyName}
                        </p>
                        <div className="mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-slate-500">
                          <span className="truncate max-w-[200px]">{item.title}</span>
                          <span aria-hidden="true">·</span>
                          <span className={isInflow ? 'text-teal-700 font-medium' : 'text-red-700 font-medium'}>
                            {item.type === 'Receivable'
                              ? 'Aana Baki'
                              : item.type === 'Payable'
                                ? 'Dena Baki'
                                : 'Bill'}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className={due.isOverdue ? 'text-red-700 font-semibold' : ''}>
                            {due.label}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <div className="text-right mr-1">
                          <p
                            className={`text-sm font-bold font-mono tabular-nums ${
                              isInflow ? 'text-teal-700' : 'text-slate-900'
                            }`}
                          >
                            {isInflow ? '+' : '-'}
                            {formatINR(balance)}
                          </p>
                          {item.status === 'Partial' && (
                            <p className="text-[11px] text-slate-500 font-mono tabular-nums">
                              of {formatINR(item.amount)}
                            </p>
                          )}
                        </div>

                        {item.phone && (
                          <a
                            href={buildWhatsAppUrl(item.phone, renderPaymentMessage(item))}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`WhatsApp ${item.partyName}`}
                            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-emerald-700 hover:bg-emerald-50 transition"
                          >
                            <MessageCircle className="w-5 h-5" />
                          </a>
                        )}

                        <button
                          type="button"
                          onClick={() => onMarkPaid(item.id)}
                          aria-label={`Mark ${item.partyName} as paid`}
                          title="Mark settled"
                          className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-500 hover:text-teal-700 hover:bg-teal-50 transition"
                        >
                          <Check className="w-5 h-5" />
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>

        {/* Right Column: Follow-up Queue + Statutory Quick Presets */}
        <div className="lg:col-span-5 space-y-6">
          <section className="rounded-2xl bg-white border border-slate-200/80 overflow-hidden">
            <div className="flex items-center justify-between px-4 sm:px-5 py-3.5 border-b border-slate-100">
              <div>
                <h2 className="text-sm font-semibold text-slate-900">
                  1-Click Follow-ups
                </h2>
                <p className="text-xs text-slate-500">
                  Sales, operations &amp; payment calls ready to send
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('followups')}
                className="inline-flex items-center gap-1 min-h-[40px] px-2 text-xs font-semibold text-teal-700 hover:text-teal-800 whitespace-nowrap shrink-0"
              >
                <span>View All</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {pendingFollowUps.length === 0 ? (
              <div className="px-5 py-8 text-center">
                <p className="text-sm font-medium text-slate-800">All follow-ups cleared</p>
                <button
                  type="button"
                  onClick={() => onOpenAdd('followup')}
                  className="mt-3 inline-flex items-center gap-1.5 min-h-[40px] px-3.5 rounded-xl bg-slate-900 text-white text-xs font-medium"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Follow-up</span>
                </button>
              </div>
            ) : (
              <ul className="divide-y divide-slate-100">
                {pendingFollowUps.slice(0, 5).map((item) => {
                  const due = formatDueLabel(item.dueDate);
                  return (
                    <li key={item.id} className="px-4 sm:px-5 py-3.5 space-y-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-slate-900 truncate">
                            {item.contactName}
                            {item.company ? (
                              <span className="font-normal text-slate-500"> · {item.company}</span>
                            ) : null}
                          </p>
                          <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                            {item.subject}
                          </p>
                          <div className="mt-1 flex items-center gap-1.5 text-xs text-slate-500">
                            <span className="font-medium text-teal-800">{item.purpose}</span>
                            <span aria-hidden="true">·</span>
                            <span>{item.vertical}</span>
                            <span aria-hidden="true">·</span>
                            <span className={due.isOverdue ? 'text-red-700 font-semibold' : ''}>
                              {due.label}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 pt-0.5">
                        <a
                          href={buildWhatsAppUrl(item.phone, renderFollowUpMessage(item))}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex-1 inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3 rounded-xl bg-emerald-700 text-white text-xs font-semibold hover:bg-emerald-800 transition whitespace-nowrap"
                        >
                          <MessageCircle className="w-4 h-4 shrink-0" />
                          <span>WhatsApp Now</span>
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
                              initialMessage: item.defaultMessage,
                            })
                          }
                          className="min-h-[40px] px-2.5 rounded-xl border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
                        >
                          Edit Msg
                        </button>
                        {item.phone && (
                          <a
                            href={buildCallUrl(item.phone)}
                            aria-label={`Call ${item.contactName}`}
                            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50"
                          >
                            <Phone className="w-4 h-4" />
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() => onSnoozeFollowUp(item.id, 1)}
                          title="Snooze to tomorrow"
                          className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50"
                        >
                          <Clock className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onToggleFollowUp(item.id)}
                          title="Mark follow-up done"
                          className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl border border-slate-200 text-teal-700 hover:bg-teal-50"
                        >
                          <Check className="w-4 h-4" />
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          {/* Statutory & Practice Quick-Schedule Shortcuts */}
          <section className="rounded-2xl bg-white border border-slate-200/80 p-4 sm:p-5">
            <div className="flex items-center gap-2">
              <CalendarClock className="w-4 h-4 text-teal-700 shrink-0" />
              <h2 className="text-sm font-semibold text-slate-900">
                Quick Statutory &amp; Work Shortcuts
              </h2>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Tap a preset to pre-fill a common CA, legal, or software deadline task.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              {STATUTORY_PRESETS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => onQuickAddPreset(preset)}
                  className="inline-flex items-center gap-1.5 min-h-[40px] px-3 rounded-xl border border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-800 hover:bg-teal-50 hover:border-teal-200 hover:text-teal-900 transition whitespace-nowrap"
                >
                  <Plus className="w-3.5 h-3.5 text-teal-700 shrink-0" />
                  <span>{preset.label}</span>
                </button>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
