import React, {useEffect, useState} from 'react';
import {Check, Copy, MessageCircle, Plus, X} from 'lucide-react';
import {WhatsAppDraft, WhatsAppTemplate} from '../types';
import {buildWhatsAppUrl, fillTemplate} from '../utils/format';

interface WhatsAppComposerSheetProps {
  draft: WhatsAppDraft | null;
  templates: WhatsAppTemplate[];
  onClose: () => void;
  onAddTemplate: (tpl: Omit<WhatsAppTemplate, 'id'>) => void;
}

export const WhatsAppComposerSheet: React.FC<WhatsAppComposerSheetProps> = ({
  draft,
  templates,
  onClose,
  onAddTemplate,
}) => {
  const [phone, setPhone] = useState('');
  const [message, setMessage] = useState('');
  const [copied, setCopied] = useState(false);
  const [savingTpl, setSavingTpl] = useState(false);
  const [tplLabel, setTplLabel] = useState('');

  useEffect(() => {
    if (draft) {
      setPhone(draft.phone || '');
      if (draft.initialMessage) {
        setMessage(draft.initialMessage);
      } else {
        const matched =
          templates.find((t) => t.purpose === draft.purpose) || templates[0];
        setMessage(
          matched
            ? fillTemplate(matched.body, {
                name: draft.name,
                subject: draft.subject,
                amount: draft.amount,
                date: draft.date,
              })
            : `Namaste ${draft.name}, regarding ${draft.subject}.`,
        );
      }
      setCopied(false);
      setSavingTpl(false);
      setTplLabel('');
    }
  }, [draft, templates]);

  if (!draft) return null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(message);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard unavailable
    }
  };

  const handleSaveTemplate = () => {
    if (!tplLabel.trim() || !message.trim()) return;
    onAddTemplate({
      label: tplLabel.trim(),
      purpose: draft.purpose,
      body: message.trim(),
    });
    setSavingTpl(false);
    setTplLabel('');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 backdrop-blur-xs sm:p-4">
      <div className="w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl bg-white shadow-xl border border-slate-200 max-h-[92vh] flex flex-col">
        <div className="w-10 h-1.5 bg-slate-300 rounded-full mx-auto mt-3 sm:hidden" />

        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-100">
          <div className="min-w-0">
            <h2 className="text-base font-semibold text-slate-900 truncate">
              WhatsApp {draft.name}
            </h2>
            <p className="text-xs text-slate-500 truncate">{draft.subject}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close WhatsApp composer"
            className="min-h-[44px] min-w-[44px] -mr-2 flex items-center justify-center text-slate-500 hover:text-slate-900"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4 overflow-y-auto">
          {/* Phone Number */}
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              WhatsApp Number (India +91 auto-added)
            </label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="e.g. 9820145611"
              className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-200 bg-white text-sm font-mono tabular-nums text-slate-900 focus:outline-none focus:border-teal-600"
            />
          </div>

          {/* Quick Templates */}
          <div>
            <p className="text-xs font-medium text-slate-600 mb-1.5">
              Tap a quick template
            </p>
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
              {templates.map((tpl) => (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() =>
                    setMessage(
                      fillTemplate(tpl.body, {
                        name: draft.name,
                        subject: draft.subject,
                        amount: draft.amount,
                        date: draft.date,
                      }),
                    )
                  }
                  className="min-h-[38px] px-3 rounded-xl border border-slate-200 bg-slate-50 text-xs font-medium text-slate-700 hover:border-teal-600 hover:bg-teal-50 hover:text-teal-900 transition whitespace-nowrap shrink-0"
                >
                  {tpl.label}
                </button>
              ))}
            </div>
          </div>

          {/* Message Body */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-medium text-slate-600">Message</label>
              <button
                type="button"
                onClick={() => setSavingTpl((v) => !v)}
                className="inline-flex items-center gap-1 text-xs font-medium text-teal-700 hover:text-teal-800"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Save as template</span>
              </button>
            </div>
            <textarea
              rows={4}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="w-full p-3.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 leading-relaxed focus:outline-none focus:border-teal-600"
            />
          </div>

          {savingTpl && (
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={tplLabel}
                onChange={(e) => setTplLabel(e.target.value)}
                placeholder="Template name (e.g. ITR Reminder)"
                className="flex-1 min-h-[40px] px-3 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-teal-600"
              />
              <button
                type="button"
                onClick={handleSaveTemplate}
                className="min-h-[40px] px-3.5 rounded-xl bg-slate-900 text-white text-xs font-semibold whitespace-nowrap"
              >
                Save
              </button>
            </div>
          )}
        </div>

        {/* Sticky Footer Actions */}
        <div className="px-5 py-4 border-t border-slate-100 flex items-center gap-2.5 pb-safe">
          <button
            type="button"
            onClick={handleCopy}
            className="min-h-[46px] px-4 rounded-xl border border-slate-200 bg-white text-slate-700 text-xs font-semibold inline-flex items-center justify-center gap-1.5 hover:bg-slate-50 transition whitespace-nowrap"
          >
            {copied ? <Check className="w-4 h-4 text-teal-700" /> : <Copy className="w-4 h-4" />}
            <span>{copied ? 'Copied' : 'Copy'}</span>
          </button>

          <a
            href={buildWhatsAppUrl(phone, message)}
            target="_blank"
            rel="noopener noreferrer"
            onClick={onClose}
            className="flex-1 min-h-[46px] px-4 rounded-xl bg-emerald-700 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 hover:bg-emerald-800 active:scale-[0.99] transition whitespace-nowrap"
          >
            <MessageCircle className="w-4 h-4 shrink-0" />
            <span>Open WhatsApp &amp; Send</span>
          </a>
        </div>
      </div>
    </div>
  );
};
