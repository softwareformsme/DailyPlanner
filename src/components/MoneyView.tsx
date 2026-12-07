import React, {useMemo, useState} from 'react';
import {
  Check,
  IndianRupee,
  MessageCircle,
  Phone,
  Plus,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import {PaymentItem, PaymentType, WhatsAppDraft} from '../types';
import {
  buildCallUrl,
  buildWhatsAppUrl,
  formatDueLabel,
  formatINR,
} from '../utils/format';

interface MoneyViewProps {
  payments: PaymentItem[];
  onRecordPayment: (id: string, addedAmount: number) => void;
  onMarkPaid: (id: string) => void;
  onDelete: (id: string) => void;
  onOpenWhatsApp: (draft: WhatsAppDraft) => void;
  onOpenAdd: (defaultType: PaymentType) => void;
}

type MoneyTab = 'Receivable' | 'Payable' | 'Bill';

export const MoneyView: React.FC<MoneyViewProps> = ({
  payments,
  onRecordPayment,
  onMarkPaid,
  onDelete,
  onOpenWhatsApp,
  onOpenAdd,
}) => {
  const [activeTab, setActiveTab] = useState<MoneyTab>('Receivable');
  const [showSettled, setShowSettled] = useState(false);
  const [partialEditingId, setPartialEditingId] = useState<string | null>(null);
  const [partialInput, setPartialInput] = useState('');

  const totals = useMemo(() => {
    let receivableDue = 0;
    let receivedTotal = 0;
    let payableDue = 0;
    let billsDue = 0;

    for (const p of payments) {
      const bal = Math.max(0, p.amount - p.paidAmount);
      if (p.type === 'Receivable') {
        receivableDue += bal;
        receivedTotal += p.paidAmount;
      } else if (p.type === 'Payable') {
        payableDue += bal;
      } else {
        billsDue += bal;
      }
    }
    return {
      receivableDue,
      receivedTotal,
      payableDue,
      billsDue,
      netExpected: receivableDue - (payableDue + billsDue),
    };
  }, [payments]);

  const filtered = useMemo(() => {
    return payments
      .filter((p) => p.type === activeTab)
      .filter((p) => (showSettled ? true : p.status !== 'Paid'))
      .sort((a, b) => {
        if (a.status === 'Paid' && b.status !== 'Paid') return 1;
        if (b.status === 'Paid' && a.status !== 'Paid') return -1;
        return a.dueDate.localeCompare(b.dueDate);
      });
  }, [payments, activeTab, showSettled]);

  const handlePartialSubmit = (id: string) => {
    const num = Number(partialInput);
    if (Number.isFinite(num) && num > 0) {
      onRecordPayment(id, num);
    }
    setPartialEditingId(null);
    setPartialInput('');
  };

  const getWhatsAppMessage = (p: PaymentItem) => {
    const bal = Math.max(0, p.amount - p.paidAmount);
    if (p.type === 'Receivable') {
      return `Namaste ${p.partyName}, ${p.title} ke against ${formatINR(bal)} balance pending hai (${formatDueLabel(p.dueDate).label}). Please payment clear karke screenshot share kar dijiye. Thank you!`;
    }
    return `Hello ${p.partyName}, regarding ${p.title} (${formatINR(bal)}). Updating you on the payment schedule.`;
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">
            Money &amp; Bills Ledger
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Track client collections, vendor payouts &amp; recurring office bills
          </p>
        </div>

        <button
          type="button"
          onClick={() => onOpenAdd(activeTab)}
          className="inline-flex items-center justify-center gap-1.5 min-h-[42px] px-3.5 rounded-xl bg-teal-700 text-white text-xs font-semibold hover:bg-teal-800 transition whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>
            Add{' '}
            {activeTab === 'Receivable'
              ? 'Receivable'
              : activeTab === 'Payable'
                ? 'Payable'
                : 'Bill'}
          </span>
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-2xl bg-white border border-slate-200/80 p-3.5">
          <p className="text-xs font-medium text-slate-500">Aana Baki</p>
          <p className="mt-1 text-lg sm:text-xl font-bold text-teal-700 font-mono tabular-nums">
            {formatINR(totals.receivableDue)}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500 font-mono tabular-nums">
            Collected: {formatINR(totals.receivedTotal)}
          </p>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200/80 p-3.5">
          <p className="text-xs font-medium text-slate-500">Dena Baki</p>
          <p className="mt-1 text-lg sm:text-xl font-bold text-red-700 font-mono tabular-nums">
            {formatINR(totals.payableDue)}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500">Devs, advocates, vendors</p>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200/80 p-3.5">
          <p className="text-xs font-medium text-slate-500">Bills Due</p>
          <p className="mt-1 text-lg sm:text-xl font-bold text-amber-700 font-mono tabular-nums">
            {formatINR(totals.billsDue)}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500">Rent, WiFi, AWS, tools</p>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200/80 p-3.5">
          <p className="text-xs font-medium text-slate-500">Net Pending Position</p>
          <p
            className={`mt-1 text-lg sm:text-xl font-bold font-mono tabular-nums ${
              totals.netExpected >= 0 ? 'text-slate-900' : 'text-red-700'
            }`}
          >
            {totals.netExpected >= 0 ? '+' : ''}
            {formatINR(totals.netExpected)}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500">Receivables minus Dues</p>
        </div>
      </div>

      {/* Category Switcher & Settled Toggle */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-xl">
          {(
            [
              {id: 'Receivable', label: 'Aana Baki (In)'},
              {id: 'Payable', label: 'Dena Baki (Out)'},
              {id: 'Bill', label: 'Bills & Rent'},
            ] as const
          ).map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex-1 sm:flex-none min-h-[38px] px-3.5 rounded-lg text-xs font-semibold transition whitespace-nowrap ${
                  active
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => setShowSettled((v) => !v)}
          className={`self-start sm:self-auto min-h-[40px] px-3 rounded-xl border text-xs font-medium transition whitespace-nowrap ${
            showSettled
              ? 'border-teal-600 bg-teal-50 text-teal-900'
              : 'border-slate-200 bg-white text-slate-600 hover:text-slate-900'
          }`}
        >
          {showSettled ? 'Showing Settled & Pending' : 'Show Settled History'}
        </button>
      </div>

      {/* Entries List */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl bg-white border border-slate-200/80 p-10 text-center">
          <p className="text-sm font-semibold text-slate-800">
            No pending items in{' '}
            {activeTab === 'Receivable'
              ? 'Aana Baki'
              : activeTab === 'Payable'
                ? 'Dena Baki'
                : 'Bills'}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            Toggle “Show Settled History” to inspect completed payments or add a new entry.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
          {filtered.map((item) => {
            const balance = Math.max(0, item.amount - item.paidAmount);
            const pct = item.amount > 0 ? Math.round((item.paidAmount / item.amount) * 100) : 0;
            const due = formatDueLabel(item.dueDate);
            const isPaid = item.status === 'Paid';
            const isEditingPartial = partialEditingId === item.id;

            return (
              <article
                key={item.id}
                className="rounded-2xl bg-white border border-slate-200/80 p-4 flex flex-col justify-between gap-3"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="text-sm font-semibold text-slate-900 truncate">
                        {item.partyName}
                      </h3>
                      <p className="text-xs text-slate-600 mt-0.5">{item.title}</p>
                    </div>
                    <div className="text-right shrink-0">
                      <p
                        className={`text-base font-bold font-mono tabular-nums ${
                          isPaid
                            ? 'text-slate-400 line-through'
                            : item.type === 'Receivable'
                              ? 'text-teal-700'
                              : 'text-slate-900'
                        }`}
                      >
                        {formatINR(isPaid ? item.amount : balance)}
                      </p>
                      <p className="text-[11px] text-slate-500 font-mono tabular-nums">
                        {isPaid
                          ? 'Fully settled'
                          : item.paidAmount > 0
                            ? `Paid ${formatINR(item.paidAmount)} / ${formatINR(item.amount)}`
                            : `Total ${formatINR(item.amount)}`}
                      </p>
                    </div>
                  </div>

                  {/* Subtle progress bar when partially paid */}
                  {item.status === 'Partial' && (
                    <div className="mt-2.5 h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-teal-600"
                        style={{width: `${pct}%`}}
                      />
                    </div>
                  )}

                  <div className="mt-2 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-slate-500">
                    <span>{item.vertical}</span>
                    <span aria-hidden="true">·</span>
                    <span
                      className={`font-mono tabular-nums ${
                        isPaid
                          ? 'text-teal-700 font-medium'
                          : due.isOverdue
                            ? 'text-red-700 font-semibold'
                            : due.isToday
                              ? 'text-amber-700 font-semibold'
                              : ''
                      }`}
                    >
                      {isPaid ? 'Paid' : due.label}
                    </span>
                    {item.recurring !== 'None' && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1 text-slate-600">
                          <RefreshCw className="w-3 h-3" />
                          {item.recurring}
                        </span>
                      </>
                    )}
                  </div>

                  {item.notes && (
                    <p className="mt-2 text-xs text-slate-600 leading-relaxed">{item.notes}</p>
                  )}
                </div>

                {/* Inline Partial Amount Input */}
                {isEditingPartial && !isPaid && (
                  <div className="flex items-center gap-2 pt-1">
                    <div className="relative flex-1">
                      <IndianRupee className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="number"
                        inputMode="numeric"
                        min={1}
                        max={balance}
                        value={partialInput}
                        onChange={(e) => setPartialInput(e.target.value)}
                        placeholder={`Enter amount (max ${balance})`}
                        className="w-full min-h-[40px] pl-8 pr-3 rounded-xl border border-teal-600 bg-white text-xs font-mono tabular-nums focus:outline-none"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => handlePartialSubmit(item.id)}
                      className="min-h-[40px] px-3.5 rounded-xl bg-teal-700 text-white text-xs font-semibold whitespace-nowrap"
                    >
                      Save
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setPartialEditingId(null);
                        setPartialInput('');
                      }}
                      className="min-h-[40px] px-2.5 rounded-xl border border-slate-200 text-xs text-slate-600"
                    >
                      Cancel
                    </button>
                  </div>
                )}

                {/* Action Row */}
                <div className="pt-2.5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onMarkPaid(item.id)}
                      className={`inline-flex items-center gap-1.5 min-h-[40px] px-3 rounded-xl text-xs font-semibold transition whitespace-nowrap ${
                        isPaid
                          ? 'border border-slate-200 text-slate-700 hover:bg-slate-50'
                          : 'bg-slate-900 text-white hover:bg-slate-800'
                      }`}
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>
                        {isPaid
                          ? 'Undo Paid'
                          : item.type === 'Receivable'
                            ? 'Mark Received'
                            : 'Mark Paid'}
                      </span>
                    </button>

                    {!isPaid && !isEditingPartial && (
                      <button
                        type="button"
                        onClick={() => {
                          setPartialEditingId(item.id);
                          setPartialInput('');
                        }}
                        className="min-h-[40px] px-2.5 rounded-xl border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
                      >
                        Part Pay
                      </button>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5">
                    {item.phone && !isPaid && (
                      <>
                        <a
                          href={buildWhatsAppUrl(item.phone, getWhatsAppMessage(item))}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 min-h-[40px] px-3 rounded-xl bg-emerald-700 text-white text-xs font-semibold hover:bg-emerald-800 transition whitespace-nowrap"
                        >
                          <MessageCircle className="w-3.5 h-3.5 shrink-0" />
                          <span>Remind</span>
                        </a>
                        <button
                          type="button"
                          onClick={() =>
                            onOpenWhatsApp({
                              name: item.partyName,
                              phone: item.phone,
                              purpose: 'Payment',
                              subject: item.title,
                              amount: balance,
                              date: item.dueDate,
                              initialMessage: getWhatsAppMessage(item),
                            })
                          }
                          className="min-h-[40px] px-2.5 rounded-xl border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
                        >
                          Edit
                        </button>
                        <a
                          href={buildCallUrl(item.phone)}
                          aria-label={`Call ${item.partyName}`}
                          className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50"
                        >
                          <Phone className="w-4 h-4" />
                        </a>
                      </>
                    )}
                    <button
                      type="button"
                      onClick={() => onDelete(item.id)}
                      aria-label={`Delete ${item.title}`}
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
