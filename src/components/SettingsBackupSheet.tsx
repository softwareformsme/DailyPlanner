import React, {useRef, useState} from 'react';
import {Download, RotateCcw, Smartphone, Trash2, Upload, X} from 'lucide-react';
import {AppData} from '../types';
import {getTodayISO} from '../utils/format';
import {PWAInstallButton} from './PWAComponents';

interface SettingsBackupSheetProps {
  open: boolean;
  data: AppData;
  onClose: () => void;
  onImport: (raw: string) => boolean;
  onResetDemo: () => void;
  onClearAll: () => void;
}

export const SettingsBackupSheet: React.FC<SettingsBackupSheetProps> = ({
  open,
  data,
  onClose,
  onImport,
  onResetDemo,
  onClearAll,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);

  if (!open) return null;

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(data, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `karyadesk-backup-${getTodayISO()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setStatusMsg('Backup JSON downloaded to your device.');
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const ok = onImport(String(reader.result || ''));
      setStatusMsg(
        ok
          ? 'Backup restored successfully.'
          : 'Could not read that file. Please pick a valid KaryaDesk backup JSON.',
      );
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 backdrop-blur-xs sm:p-4">
      <div className="w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl bg-white shadow-xl border border-slate-200 max-h-[90vh] flex flex-col">
        <div className="w-10 h-1.5 bg-slate-300 rounded-full mx-auto mt-3 sm:hidden" />

        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-100">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              App &amp; Data Backup
            </h2>
            <p className="text-xs text-slate-500">
              Offline-first local storage · Works without internet
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setConfirmClear(false);
              setStatusMsg(null);
              onClose();
            }}
            aria-label="Close settings"
            className="min-h-[44px] min-w-[44px] -mr-2 flex items-center justify-center text-slate-500 hover:text-slate-900"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-5 overflow-y-auto pb-safe">
          {/* Android / Phone Install */}
          <section className="space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-800">
              <Smartphone className="w-4 h-4 text-teal-700" />
              <span>Install on Android / Phone</span>
            </div>
            <p className="text-xs text-slate-500 leading-relaxed">
              Add KaryaDesk to your phone home screen for full-screen native app launch and instant offline access.
            </p>
            <PWAInstallButton />
            <p className="text-[11px] text-slate-500">
              In Chrome on Android, you can also tap the 3-dot menu and choose Add to Home screen.
            </p>
          </section>

          <hr className="border-slate-100" />

          {/* Backup & Restore */}
          <section className="space-y-2.5">
            <p className="text-xs font-semibold text-slate-800">
              Local Backup &amp; Restore
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={handleExport}
                className="min-h-[44px] px-3 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-800 inline-flex items-center justify-center gap-1.5 hover:bg-slate-50 transition"
              >
                <Download className="w-4 h-4 text-teal-700" />
                <span>Export JSON</span>
              </button>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="min-h-[44px] px-3 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-800 inline-flex items-center justify-center gap-1.5 hover:bg-slate-50 transition"
              >
                <Upload className="w-4 h-4 text-teal-700" />
                <span>Import JSON</span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json"
                onChange={handleFileChange}
                className="hidden"
              />
            </div>
          </section>

          <hr className="border-slate-100" />

          {/* Practice Data Reset */}
          <section className="space-y-2.5">
            <p className="text-xs font-semibold text-slate-800">Workspace Data</p>
            <div className="space-y-2">
              <button
                type="button"
                onClick={() => {
                  onResetDemo();
                  setConfirmClear(false);
                  setStatusMsg('Sample CA, Legal & Software practice data restored.');
                }}
                className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 inline-flex items-center justify-center gap-2 hover:bg-slate-50 transition"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Load Sample Practice Data</span>
              </button>

              {!confirmClear ? (
                <button
                  type="button"
                  onClick={() => setConfirmClear(true)}
                  className="w-full min-h-[44px] px-3.5 rounded-xl border border-red-200 bg-red-50/60 text-xs font-semibold text-red-700 inline-flex items-center justify-center gap-2 hover:bg-red-50 transition"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>Clear All Entries &amp; Start Fresh</span>
                </button>
              ) : (
                <div className="rounded-xl border border-red-200 bg-red-50 p-3 space-y-2">
                  <p className="text-xs font-medium text-red-800">
                    Remove all tasks, payments, prospects, and follow-ups?
                  </p>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onClearAll();
                        setConfirmClear(false);
                        setStatusMsg('All entries cleared. Ready for your live data.');
                      }}
                      className="flex-1 min-h-[40px] rounded-lg bg-red-700 text-white text-xs font-semibold"
                    >
                      Yes, Clear All
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmClear(false)}
                      className="flex-1 min-h-[40px] rounded-lg border border-slate-200 bg-white text-slate-700 text-xs font-medium"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}
            </div>
          </section>

          {statusMsg && (
            <p className="text-xs font-medium text-teal-800 bg-teal-50 border border-teal-200 rounded-xl px-3.5 py-2.5">
              {statusMsg}
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
