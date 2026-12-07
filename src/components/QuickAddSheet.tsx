import React, {useEffect, useState} from 'react';
import {X} from 'lucide-react';
import {SERVICE_PRESETS} from '../data/seedData';
import {
  FollowUpItem,
  FollowUpPurpose,
  PaymentItem,
  PaymentType,
  Priority,
  ProspectItem,
  ProspectStage,
  RecurrenceType,
  TaskItem,
  Vertical,
} from '../types';
import {addDaysISO, getTodayISO} from '../utils/format';

export type AddKind = 'task' | 'payment' | 'prospect' | 'followup';

export interface QuickAddPreset {
  kind: AddKind;
  title?: string;
  vertical?: Vertical;
  serviceType?: string;
  priority?: Priority;
  paymentType?: PaymentType;
}

interface QuickAddSheetProps {
  open: boolean;
  preset: QuickAddPreset | null;
  onClose: () => void;
  onAddTask: (task: Omit<TaskItem, 'id' | 'createdAt'>) => void;
  onAddPayment: (payment: Omit<PaymentItem, 'id' | 'updatedAt' | 'status'>) => void;
  onAddProspect: (prospect: Omit<ProspectItem, 'id'>) => void;
  onAddFollowUp: (followUp: Omit<FollowUpItem, 'id'>) => void;
}

const VERTICALS: Vertical[] = ['CA & Tax', 'Legal', 'Software', 'Operations'];

export const QuickAddSheet: React.FC<QuickAddSheetProps> = ({
  open,
  preset,
  onClose,
  onAddTask,
  onAddPayment,
  onAddProspect,
  onAddFollowUp,
}) => {
  const [kind, setKind] = useState<AddKind>('task');

  // Shared fields
  const [vertical, setVertical] = useState<Vertical>('CA & Tax');
  const [title, setTitle] = useState('');
  const [partyName, setPartyName] = useState('');
  const [company, setCompany] = useState('');
  const [phone, setPhone] = useState('');
  const [dueDate, setDueDate] = useState(getTodayISO());
  const [notes, setNotes] = useState('');

  // Task specific
  const [serviceType, setServiceType] = useState('GSTR-3B Filing');
  const [priority, setPriority] = useState<Priority>('High');
  const [alsoCreateFollowUp, setAlsoCreateFollowUp] = useState(false);

  // Payment specific
  const [paymentType, setPaymentType] = useState<PaymentType>('Receivable');
  const [amount, setAmount] = useState('');
  const [paidAmount, setPaidAmount] = useState('');
  const [recurring, setRecurring] = useState<RecurrenceType>('None');

  // Prospect specific
  const [stage, setStage] = useState<ProspectStage>('New Lead');
  const [source, setSource] = useState('Referral');

  // Follow-up specific
  const [purpose, setPurpose] = useState<FollowUpPurpose>('Operation');
  const [defaultMessage, setDefaultMessage] = useState('');

  useEffect(() => {
    if (!open) return;
    const nextKind = preset?.kind ?? 'task';
    const nextVert = preset?.vertical ?? 'CA & Tax';
    setKind(nextKind);
    setVertical(nextVert);
    setTitle(preset?.title ?? '');
    setServiceType(preset?.serviceType ?? SERVICE_PRESETS[nextVert][0]);
    setPriority(preset?.priority ?? 'High');
    setPaymentType(preset?.paymentType ?? 'Receivable');
    setPartyName('');
    setCompany('');
    setPhone('');
    setDueDate(nextKind === 'prospect' ? addDaysISO(2) : getTodayISO());
    setNotes('');
    setAmount('');
    setPaidAmount('');
    setRecurring('None');
    setStage('New Lead');
    setSource('Referral');
    setPurpose('Operation');
    setDefaultMessage('');
    setAlsoCreateFollowUp(false);
  }, [open, preset]);

  if (!open) return null;

  const handleVerticalChange = (v: Vertical) => {
    setVertical(v);
    setServiceType(SERVICE_PRESETS[v][0]);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (kind === 'task') {
      if (!title.trim()) return;
      const client = partyName.trim() || 'Self / Internal';
      onAddTask({
        title: title.trim(),
        clientName: client,
        phone: phone.trim(),
        vertical,
        serviceType: serviceType.trim() || SERVICE_PRESETS[vertical][0],
        priority,
        status: 'Pending',
        dueDate: dueDate || getTodayISO(),
        notes: notes.trim(),
      });
      if (alsoCreateFollowUp && phone.trim()) {
        onAddFollowUp({
          contactName: client,
          company: '',
          phone: phone.trim(),
          purpose: 'Operation',
          vertical,
          subject: title.trim(),
          dueDate: dueDate || getTodayISO(),
          status: 'Pending',
          defaultMessage: `Namaste ${client}, update regarding ${title.trim()}. Please share pending documents/confirmation.`,
          notes: notes.trim(),
        });
      }
      onClose();
      return;
    }

    if (kind === 'payment') {
      const totalNum = Number(amount);
      if (!partyName.trim() || !Number.isFinite(totalNum) || totalNum <= 0) return;
      const paidNum = Number(paidAmount) || 0;
      onAddPayment({
        type: paymentType,
        partyName: partyName.trim(),
        phone: phone.trim(),
        title: title.trim() || `${vertical} Fee`,
        vertical,
        amount: totalNum,
        paidAmount: paidNum,
        dueDate: dueDate || getTodayISO(),
        recurring,
        notes: notes.trim(),
      });
      onClose();
      return;
    }

    if (kind === 'prospect') {
      if (!partyName.trim() || !title.trim()) return;
      onAddProspect({
        name: partyName.trim(),
        company: company.trim(),
        phone: phone.trim(),
        vertical,
        pitchService: title.trim(),
        estimatedValue: Number(amount) || 0,
        stage,
        nextFollowUpDate: dueDate || addDaysISO(2),
        source: source.trim(),
        notes: notes.trim(),
      });
      onClose();
      return;
    }

    if (kind === 'followup') {
      if (!partyName.trim() || !title.trim()) return;
      onAddFollowUp({
        contactName: partyName.trim(),
        company: company.trim(),
        phone: phone.trim(),
        purpose,
        vertical,
        subject: title.trim(),
        dueDate: dueDate || getTodayISO(),
        status: 'Pending',
        defaultMessage:
          defaultMessage.trim() ||
          `Namaste ${partyName.trim()}, following up regarding ${title.trim()}. Please let me know when convenient.`,
        notes: notes.trim(),
      });
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 backdrop-blur-xs sm:p-4">
      <div className="w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl bg-white shadow-xl border border-slate-200 max-h-[92vh] flex flex-col">
        <div className="w-10 h-1.5 bg-slate-300 rounded-full mx-auto mt-3 sm:hidden" />

        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3 border-b border-slate-100">
          <h2 className="text-base font-semibold text-slate-900">Add New Entry</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="min-h-[44px] min-w-[44px] -mr-2 flex items-center justify-center text-slate-500 hover:text-slate-900"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Type Switcher */}
        <div className="px-5 pt-3.5">
          <div className="grid grid-cols-4 gap-1 p-1 bg-slate-100 rounded-xl">
            {(
              [
                {id: 'task', label: 'Task'},
                {id: 'payment', label: 'Money'},
                {id: 'prospect', label: 'Prospect'},
                {id: 'followup', label: 'Follow-up'},
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setKind(item.id)}
                className={`min-h-[38px] rounded-lg text-xs font-semibold transition whitespace-nowrap ${
                  kind === item.id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-5 space-y-3.5 overflow-y-auto">
          {/* Vertical Picker */}
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Business Vertical
            </label>
            <div className="grid grid-cols-4 gap-1.5">
              {VERTICALS.map((v) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => handleVerticalChange(v)}
                  className={`min-h-[38px] px-2 rounded-xl border text-xs font-medium transition whitespace-nowrap truncate ${
                    vertical === v
                      ? 'border-teal-700 bg-teal-50 text-teal-900'
                      : 'border-slate-200 bg-white text-slate-600'
                  }`}
                >
                  {v}
                </button>
              ))}
            </div>
          </div>

          {kind === 'payment' && (
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Entry Type
              </label>
              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    {id: 'Receivable', label: 'Aana Baki'},
                    {id: 'Payable', label: 'Dena Baki'},
                    {id: 'Bill', label: 'Office Bill'},
                  ] as const
                ).map((pt) => (
                  <button
                    key={pt.id}
                    type="button"
                    onClick={() => setPaymentType(pt.id)}
                    className={`min-h-[38px] rounded-xl border text-xs font-semibold transition ${
                      paymentType === pt.id
                        ? 'border-slate-900 bg-slate-900 text-white'
                        : 'border-slate-200 bg-white text-slate-700'
                    }`}
                  >
                    {pt.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {kind === 'followup' && (
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Follow-up Purpose
              </label>
              <div className="grid grid-cols-3 gap-1.5">
                {(['Sales', 'Operation', 'Payment'] as const).map((fp) => (
                  <button
                    key={fp}
                    type="button"
                    onClick={() => setPurpose(fp)}
                    className={`min-h-[38px] rounded-xl border text-xs font-semibold transition ${
                      purpose === fp
                        ? 'border-slate-900 bg-slate-900 text-white'
                        : 'border-slate-200 bg-white text-slate-700'
                    }`}
                  >
                    {fp}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Primary Title / Subject / Pitch */}
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              {kind === 'task'
                ? 'Work / Filing / Case Title *'
                : kind === 'payment'
                  ? 'Invoice / Bill Description *'
                  : kind === 'prospect'
                    ? 'What Service / Software to Pitch *'
                    : 'Follow-up Subject *'}
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={
                kind === 'task'
                  ? 'e.g. GSTR-3B Filing or Sec 138 Legal Notice'
                  : kind === 'payment'
                    ? 'e.g. Annual ITR Retainer or Office Rent'
                    : kind === 'prospect'
                      ? 'e.g. Custom Billing Software + GST Retainer'
                      : 'e.g. Pending bank statement for audit'
              }
              className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-200 text-sm text-slate-900 focus:outline-none focus:border-teal-600"
            />
          </div>

          {/* Client / Party Name & Phone */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                {kind === 'payment' ? 'Client / Vendor Name *' : 'Client / Contact Name *'}
              </label>
              <input
                type="text"
                required={kind !== 'task'}
                value={partyName}
                onChange={(e) => setPartyName(e.target.value)}
                placeholder="e.g. Rajesh Mehta"
                className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-200 text-sm text-slate-900 focus:outline-none focus:border-teal-600"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                WhatsApp / Phone
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="10-digit mobile"
                className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-200 text-sm font-mono tabular-nums text-slate-900 focus:outline-none focus:border-teal-600"
              />
            </div>
          </div>

          {(kind === 'prospect' || kind === 'followup') && (
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Company / Business Name
              </label>
              <input
                type="text"
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                placeholder="e.g. Agarwal Medicos Pvt Ltd"
                className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-200 text-sm text-slate-900 focus:outline-none focus:border-teal-600"
              />
            </div>
          )}

          {/* Task-specific fields */}
          {kind === 'task' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Service Category
                </label>
                <select
                  value={serviceType}
                  onChange={(e) => setServiceType(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 focus:outline-none focus:border-teal-600"
                >
                  {SERVICE_PRESETS[vertical].map((srv) => (
                    <option key={srv} value={srv}>
                      {srv}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Priority
                </label>
                <div className="grid grid-cols-3 gap-1.5">
                  {(['Urgent', 'High', 'Normal'] as const).map((pr) => (
                    <button
                      key={pr}
                      type="button"
                      onClick={() => setPriority(pr)}
                      className={`min-h-[44px] rounded-xl border text-xs font-semibold transition ${
                        priority === pr
                          ? pr === 'Urgent'
                            ? 'border-red-700 bg-red-50 text-red-800'
                            : 'border-slate-900 bg-slate-900 text-white'
                          : 'border-slate-200 bg-white text-slate-600'
                      }`}
                    >
                      {pr}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Money / Prospect Amount fields */}
          {(kind === 'payment' || kind === 'prospect') && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  {kind === 'payment' ? 'Total Amount (₹) *' : 'Est. Deal Value (₹)'}
                </label>
                <input
                  type="number"
                  inputMode="numeric"
                  required={kind === 'payment'}
                  min={0}
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="e.g. 25000"
                  className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-200 text-sm font-mono tabular-nums text-slate-900 focus:outline-none focus:border-teal-600"
                />
              </div>

              {kind === 'payment' ? (
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Already Paid / Advance (₹)
                  </label>
                  <input
                    type="number"
                    inputMode="numeric"
                    min={0}
                    value={paidAmount}
                    onChange={(e) => setPaidAmount(e.target.value)}
                    placeholder="0"
                    className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-200 text-sm font-mono tabular-nums text-slate-900 focus:outline-none focus:border-teal-600"
                  />
                </div>
              ) : (
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Pipeline Stage
                  </label>
                  <select
                    value={stage}
                    onChange={(e) => setStage(e.target.value as ProspectStage)}
                    className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 focus:outline-none focus:border-teal-600"
                  >
                    <option value="New Lead">New Lead</option>
                    <option value="Contacted">Contacted</option>
                    <option value="Proposal Sent">Proposal Sent</option>
                    <option value="Negotiation">Negotiation</option>
                    <option value="Won">Won</option>
                  </select>
                </div>
              )}
            </div>
          )}

          {/* Date & Recurring / Source */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                {kind === 'prospect'
                  ? 'Next Follow-up Date'
                  : kind === 'followup'
                    ? 'Follow-up Date'
                    : 'Deadline / Due Date'}
              </label>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-200 text-sm font-mono text-slate-900 focus:outline-none focus:border-teal-600"
              />
            </div>

            {kind === 'payment' && (
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Repeat Cycle
                </label>
                <select
                  value={recurring}
                  onChange={(e) => setRecurring(e.target.value as RecurrenceType)}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 focus:outline-none focus:border-teal-600"
                >
                  <option value="None">One-time</option>
                  <option value="Monthly">Monthly (auto-next)</option>
                  <option value="Quarterly">Quarterly</option>
                  <option value="Yearly">Yearly</option>
                </select>
              </div>
            )}

            {kind === 'prospect' && (
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Lead Source
                </label>
                <input
                  type="text"
                  value={source}
                  onChange={(e) => setSource(e.target.value)}
                  placeholder="e.g. Existing CA Client"
                  className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-200 text-sm text-slate-900 focus:outline-none focus:border-teal-600"
                />
              </div>
            )}
          </div>

          {kind === 'followup' && (
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Pre-filled WhatsApp Message (optional)
              </label>
              <textarea
                rows={2}
                value={defaultMessage}
                onChange={(e) => setDefaultMessage(e.target.value)}
                placeholder="Auto-generated if left blank..."
                className="w-full p-3 rounded-xl border border-slate-200 text-sm text-slate-900 focus:outline-none focus:border-teal-600"
              />
            </div>
          )}

          {/* Notes */}
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Notes (optional)
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Pending docs, OTP, UPI ref, or next step..."
              className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-200 text-sm text-slate-900 focus:outline-none focus:border-teal-600"
            />
          </div>

          {kind === 'task' && phone.trim().length > 0 && (
            <label className="flex items-center gap-2.5 min-h-[40px] cursor-pointer">
              <input
                type="checkbox"
                checked={alsoCreateFollowUp}
                onChange={(e) => setAlsoCreateFollowUp(e.target.checked)}
                className="w-4 h-4 rounded accent-teal-700"
              />
              <span className="text-xs font-medium text-slate-700">
                Also add to my WhatsApp Follow-up Queue
              </span>
            </label>
          )}

          <div className="pt-2 pb-safe">
            <button
              type="submit"
              className="w-full min-h-[48px] rounded-xl bg-teal-700 text-white text-sm font-semibold hover:bg-teal-800 active:scale-[0.99] transition"
            >
              Save{' '}
              {kind === 'task'
                ? 'Task'
                : kind === 'payment'
                  ? 'Ledger Entry'
                  : kind === 'prospect'
                    ? 'Prospect'
                    : 'Follow-up'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
