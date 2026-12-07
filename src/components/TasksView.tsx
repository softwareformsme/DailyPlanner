import React, {useMemo, useState} from 'react';
import {
  Check,
  MessageCircle,
  Phone,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import {TaskItem, TaskStatus, Vertical, WhatsAppDraft} from '../types';
import {
  buildCallUrl,
  buildWhatsAppUrl,
  formatDueLabel,
  getDaysDiff,
} from '../utils/format';

interface TasksViewProps {
  tasks: TaskItem[];
  onCycleStatus: (id: string) => void;
  onUpdateStatus: (id: string, status: TaskStatus) => void;
  onDelete: (id: string) => void;
  onOpenWhatsApp: (draft: WhatsAppDraft) => void;
  onOpenAdd: () => void;
}

const VERTICAL_FILTERS: Array<'All' | Vertical> = [
  'All',
  'CA & Tax',
  'Legal',
  'Software',
  'Operations',
];

const STATUS_FILTERS = ['Active', 'Urgent', 'Overdue', 'Waiting Client', 'Done'] as const;
type StatusFilter = (typeof STATUS_FILTERS)[number];

export const TasksView: React.FC<TasksViewProps> = ({
  tasks,
  onCycleStatus,
  onUpdateStatus,
  onDelete,
  onOpenWhatsApp,
  onOpenAdd,
}) => {
  const [verticalFilter, setVerticalFilter] = useState<'All' | Vertical>('All');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('Active');
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return tasks
      .filter((t) => {
        if (verticalFilter !== 'All' && t.vertical !== verticalFilter) return false;
        if (statusFilter === 'Active' && t.status === 'Done') return false;
        if (statusFilter === 'Done' && t.status !== 'Done') return false;
        if (statusFilter === 'Urgent' && (t.priority !== 'Urgent' || t.status === 'Done'))
          return false;
        if (
          statusFilter === 'Overdue' &&
          (t.status === 'Done' || getDaysDiff(t.dueDate) >= 0)
        )
          return false;
        if (statusFilter === 'Waiting Client' && t.status !== 'Waiting Client')
          return false;

        if (q) {
          const hay = `${t.title} ${t.clientName} ${t.serviceType} ${t.notes}`.toLowerCase();
          return hay.includes(q);
        }
        return true;
      })
      .sort((a, b) => {
        if (a.status === 'Done' && b.status !== 'Done') return 1;
        if (b.status === 'Done' && a.status !== 'Done') return -1;
        const prioRank = {Urgent: 0, High: 1, Normal: 2};
        if (prioRank[a.priority] !== prioRank[b.priority]) {
          return prioRank[a.priority] - prioRank[b.priority];
        }
        return a.dueDate.localeCompare(b.dueDate);
      });
  }, [tasks, verticalFilter, statusFilter, query]);

  const counts = useMemo(() => {
    const active = tasks.filter((t) => t.status !== 'Done');
    return {
      active: active.length,
      urgent: active.filter((t) => t.priority === 'Urgent').length,
      overdue: active.filter((t) => getDaysDiff(t.dueDate) < 0).length,
      waiting: active.filter((t) => t.status === 'Waiting Client').length,
      done: tasks.filter((t) => t.status === 'Done').length,
    };
  }, [tasks]);

  const getDefaultWhatsAppText = (t: TaskItem) =>
    `Namaste ${t.clientName}, update regarding ${t.title} (${t.serviceType}). Deadline: ${formatDueLabel(t.dueDate).label}. Please share pending documents/confirmation.`;

  return (
    <div className="space-y-4">
      {/* Header & Search */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">
            Work &amp; Deadlines
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            {counts.active} pending · {counts.urgent} urgent · {counts.overdue} overdue
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="relative flex-1 sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search client, GST, case..."
              className="w-full min-h-[42px] pl-9 pr-3 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-teal-600"
            />
          </div>
          <button
            type="button"
            onClick={onOpenAdd}
            className="inline-flex items-center justify-center gap-1.5 min-h-[42px] px-3.5 rounded-xl bg-teal-700 text-white text-xs font-semibold hover:bg-teal-800 transition whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Add Task</span>
          </button>
        </div>
      </div>

      {/* Vertical Filter Bar */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
        {VERTICAL_FILTERS.map((v) => {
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

      {/* Status Segmented Bar */}
      <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-xl overflow-x-auto no-scrollbar">
        {STATUS_FILTERS.map((s) => {
          const active = statusFilter === s;
          const badgeCount =
            s === 'Active'
              ? counts.active
              : s === 'Urgent'
                ? counts.urgent
                : s === 'Overdue'
                  ? counts.overdue
                  : s === 'Waiting Client'
                    ? counts.waiting
                    : counts.done;
          return (
            <button
              key={s}
              type="button"
              onClick={() => setStatusFilter(s)}
              className={`flex-1 min-h-[38px] px-3 rounded-lg text-xs font-medium transition whitespace-nowrap shrink-0 ${
                active
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {s} ({badgeCount})
            </button>
          );
        })}
      </div>

      {/* Task List */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl bg-white border border-slate-200/80 p-10 text-center">
          <p className="text-sm font-semibold text-slate-800">No tasks match this filter</p>
          <p className="text-xs text-slate-500 mt-1">
            Switch tabs above or add a new CA, Legal, or Software task.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
          {filtered.map((task) => {
            const due = formatDueLabel(task.dueDate);
            const isDone = task.status === 'Done';
            return (
              <article
                key={task.id}
                className="rounded-2xl bg-white border border-slate-200/80 p-4 flex flex-col justify-between gap-3"
              >
                <div className="flex items-start gap-3">
                  <button
                    type="button"
                    onClick={() => onCycleStatus(task.id)}
                    aria-label={`Change status for ${task.title}`}
                    className={`mt-0.5 min-h-[44px] min-w-[44px] -m-2.5 flex items-center justify-center shrink-0 ${
                      isDone ? 'text-teal-700' : 'text-slate-400 hover:text-teal-700'
                    }`}
                  >
                    <span
                      className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                        isDone
                          ? 'bg-teal-700 border-teal-700 text-white'
                          : 'border-current'
                      }`}
                    >
                      {isDone && <Check className="w-3.5 h-3.5" />}
                    </span>
                  </button>

                  <div className="min-w-0 flex-1">
                    <h3
                      className={`text-sm font-semibold leading-snug ${
                        isDone ? 'line-through text-slate-400' : 'text-slate-900'
                      }`}
                    >
                      {task.title}
                    </h3>
                    <div className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-slate-500">
                      <span className="font-medium text-slate-700">{task.clientName}</span>
                      <span aria-hidden="true">·</span>
                      <span>{task.vertical}</span>
                      <span aria-hidden="true">·</span>
                      <span>{task.serviceType}</span>
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs">
                      <span
                        className={`font-mono tabular-nums ${
                          isDone
                            ? 'text-slate-400'
                            : due.isOverdue
                              ? 'text-red-700 font-semibold'
                              : due.isToday
                                ? 'text-amber-700 font-semibold'
                                : 'text-slate-600'
                        }`}
                      >
                        {due.label}
                      </span>
                      <span className="text-slate-300" aria-hidden="true">
                        ·
                      </span>
                      <span
                        className={
                          task.priority === 'Urgent'
                            ? 'text-red-700 font-semibold'
                            : task.priority === 'High'
                              ? 'text-amber-700 font-medium'
                              : 'text-slate-500'
                        }
                      >
                        {task.priority}
                      </span>
                      <span className="text-slate-300" aria-hidden="true">
                        ·
                      </span>
                      <span
                        className={
                          task.status === 'Done'
                            ? 'text-teal-700 font-medium'
                            : task.status === 'Waiting Client'
                              ? 'text-amber-700 font-medium'
                              : 'text-slate-600'
                        }
                      >
                        {task.status}
                      </span>
                    </div>
                    {task.notes && (
                      <p className="mt-2 text-xs text-slate-600 leading-relaxed">
                        {task.notes}
                      </p>
                    )}
                  </div>
                </div>

                <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between gap-2">
                  <select
                    aria-label="Update task status"
                    value={task.status}
                    onChange={(e) => onUpdateStatus(task.id, e.target.value as TaskStatus)}
                    className="min-h-[40px] rounded-xl border border-slate-200 bg-slate-50 px-2.5 text-xs font-medium text-slate-700 focus:outline-none focus:border-teal-600"
                  >
                    <option value="Pending">Pending</option>
                    <option value="In Progress">In Progress</option>
                    <option value="Waiting Client">Waiting Client</option>
                    <option value="Done">Done</option>
                  </select>

                  <div className="flex items-center gap-1.5">
                    {task.phone && (
                      <>
                        <a
                          href={buildWhatsAppUrl(task.phone, getDefaultWhatsAppText(task))}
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
                              name: task.clientName,
                              phone: task.phone,
                              purpose: 'Operation',
                              subject: task.title,
                              date: task.dueDate,
                              initialMessage: getDefaultWhatsAppText(task),
                            })
                          }
                          className="min-h-[40px] px-2.5 rounded-xl border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
                        >
                          Template
                        </button>
                        <a
                          href={buildCallUrl(task.phone)}
                          aria-label={`Call ${task.clientName}`}
                          className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50"
                        >
                          <Phone className="w-4 h-4" />
                        </a>
                      </>
                    )}
                    <button
                      type="button"
                      onClick={() => onDelete(task.id)}
                      aria-label={`Delete ${task.title}`}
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
