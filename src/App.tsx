import React, {useMemo, useState} from 'react';
import {
  Briefcase,
  CheckSquare,
  HardDrive,
  Home,
  IndianRupee,
  MessageCircle,
  Plus,
} from 'lucide-react';
import {FollowUpsView} from './components/FollowUpsView';
import {MoneyView} from './components/MoneyView';
import {OfflineIndicator, PWAInstallButton} from './components/PWAComponents';
import {AddKind, QuickAddPreset, QuickAddSheet} from './components/QuickAddSheet';
import {SalesView} from './components/SalesView';
import {SettingsBackupSheet} from './components/SettingsBackupSheet';
import {TasksView} from './components/TasksView';
import {TodayView} from './components/TodayView';
import {WhatsAppComposerSheet} from './components/WhatsAppComposerSheet';
import {usePracticeStore} from './hooks/usePracticeStore';
import {PaymentType, TabId, WhatsAppDraft} from './types';
import {getDaysDiff} from './utils/format';

const NAV_ITEMS: Array<{
  id: TabId;
  label: string;
  mobileLabel: string;
  icon: React.FC<{className?: string}>;
}> = [
  {id: 'today', label: 'Today', mobileLabel: 'Today', icon: Home},
  {id: 'tasks', label: 'Tasks', mobileLabel: 'Tasks', icon: CheckSquare},
  {id: 'money', label: 'Money', mobileLabel: 'Money', icon: IndianRupee},
  {id: 'sales', label: 'Sales', mobileLabel: 'Sales', icon: Briefcase},
  {id: 'followups', label: 'Follow-ups', mobileLabel: 'Follow-up', icon: MessageCircle},
];

export default function App() {
  const store = usePracticeStore();
  const [activeTab, setActiveTab] = useState<TabId>('today');
  const [whatsAppDraft, setWhatsAppDraft] = useState<WhatsAppDraft | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [addPreset, setAddPreset] = useState<QuickAddPreset | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const openQuickAdd = (kind: AddKind, extra?: Partial<QuickAddPreset>) => {
    setAddPreset({kind, ...extra});
    setAddOpen(true);
  };

  const defaultKindForTab = (tab: TabId): AddKind => {
    if (tab === 'money') return 'payment';
    if (tab === 'sales') return 'prospect';
    if (tab === 'followups') return 'followup';
    return 'task';
  };

  const pendingFollowUpCount = useMemo(
    () =>
      store.data.followUps.filter(
        (f) => f.status === 'Pending' && getDaysDiff(f.dueDate) <= 0,
      ).length,
    [store.data.followUps],
  );

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F8FA] text-slate-900">
      {/* Desktop Top Bar (3-zone contract) & Compact Mobile App Bar */}
      <header className="sticky top-0 z-30 h-[52px] lg:h-16 bg-white/95 backdrop-blur-md border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto h-full px-4 lg:px-8 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab('today')}
            className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-teal-600 rounded-md"
          >
            KaryaDesk
          </button>

          {/* Zone 2: Desktop Navigation Links */}
          <nav
            aria-label="Primary navigation"
            className="hidden lg:flex items-center gap-7 text-sm font-medium text-slate-600"
          >
            {NAV_ITEMS.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`relative py-2 transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'text-teal-800 font-semibold'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {item.label}
                  {active && (
                    <span className="absolute left-0 right-0 -bottom-[13px] h-0.5 bg-teal-700" />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single Primary Action (+ New Entry on desktop; compact mobile utility + New) */}
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              aria-label="App install and data backup"
              className="lg:hidden min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-600 hover:bg-slate-100 transition"
            >
              <HardDrive className="w-5 h-5" />
            </button>

            <button
              type="button"
              onClick={() => openQuickAdd(defaultKindForTab(activeTab))}
              className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3.5 lg:px-4 rounded-xl bg-teal-700 text-white text-xs font-semibold hover:bg-teal-800 active:scale-[0.98] transition whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4 shrink-0" />
              <span>New Entry</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Workspace */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 lg:px-8 pt-5 pb-24 lg:pb-10">
        {activeTab === 'today' && (
          <TodayView
            data={store.data}
            onNavigate={setActiveTab}
            onCycleTask={store.cycleTaskStatus}
            onMarkPaid={store.markPaymentFullyPaid}
            onToggleFollowUp={store.toggleFollowUpDone}
            onSnoozeFollowUp={store.snoozeFollowUp}
            onOpenWhatsApp={setWhatsAppDraft}
            onQuickAddPreset={(preset) =>
              openQuickAdd('task', {
                title: preset.title,
                vertical: preset.vertical,
                serviceType: preset.serviceType,
                priority: preset.priority,
              })
            }
            onOpenAdd={(kind) => openQuickAdd(kind)}
          />
        )}

        {activeTab === 'tasks' && (
          <TasksView
            tasks={store.data.tasks}
            onCycleStatus={store.cycleTaskStatus}
            onUpdateStatus={(id, status) => store.updateTask(id, {status})}
            onDelete={store.deleteTask}
            onOpenWhatsApp={setWhatsAppDraft}
            onOpenAdd={() => openQuickAdd('task')}
          />
        )}

        {activeTab === 'money' && (
          <MoneyView
            payments={store.data.payments}
            onRecordPayment={store.recordPaymentAmount}
            onMarkPaid={store.markPaymentFullyPaid}
            onDelete={store.deletePayment}
            onOpenWhatsApp={setWhatsAppDraft}
            onOpenAdd={(defaultType: PaymentType) =>
              openQuickAdd('payment', {paymentType: defaultType})
            }
          />
        )}

        {activeTab === 'sales' && (
          <SalesView
            prospects={store.data.prospects}
            onUpdateStage={store.updateProspectStage}
            onSnooze={store.snoozeProspect}
            onDelete={store.deleteProspect}
            onOpenWhatsApp={setWhatsAppDraft}
            onOpenAdd={() => openQuickAdd('prospect')}
          />
        )}

        {activeTab === 'followups' && (
          <FollowUpsView
            followUps={store.data.followUps}
            onToggleDone={store.toggleFollowUpDone}
            onSnooze={store.snoozeFollowUp}
            onDelete={store.deleteFollowUp}
            onOpenWhatsApp={setWhatsAppDraft}
            onOpenAdd={() => openQuickAdd('followup')}
          />
        )}

        {/* Quiet Utility Footer with Install & Local Backup Actions */}
        <footer className="mt-10 pt-5 border-t border-slate-200/80 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500">
          <span>KaryaDesk · Saved locally on this device</span>
          <div className="flex items-center gap-2.5">
            <PWAInstallButton compact />
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              className="inline-flex items-center gap-1.5 min-h-[40px] px-3 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 transition whitespace-nowrap"
            >
              <HardDrive className="w-3.5 h-3.5 text-teal-700" />
              <span>Backup &amp; Reset</span>
            </button>
          </div>
        </footer>
      </main>

      {/* Mobile Fixed Bottom Navigation Bar (Thumb Zone) */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 pb-safe"
      >
        <div className="grid grid-cols-5 items-center h-[60px] px-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`relative min-h-[48px] flex flex-col items-center justify-center rounded-xl transition-colors ${
                  active ? 'text-teal-700' : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                <span className="relative">
                  <Icon className="w-[21px] h-[21px]" />
                  {item.id === 'followups' && pendingFollowUpCount > 0 && (
                    <span className="sr-only">
                      {pendingFollowUpCount} follow-ups due
                    </span>
                  )}
                </span>
                <span
                  className={`text-[10px] tracking-tight mt-1 whitespace-nowrap ${
                    active ? 'font-semibold' : 'font-medium'
                  }`}
                >
                  {item.mobileLabel}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Modals & Bottom Sheets */}
      <WhatsAppComposerSheet
        draft={whatsAppDraft}
        templates={store.data.templates}
        onClose={() => setWhatsAppDraft(null)}
        onAddTemplate={store.addTemplate}
      />

      <QuickAddSheet
        open={addOpen}
        preset={addPreset}
        onClose={() => setAddOpen(false)}
        onAddTask={store.addTask}
        onAddPayment={store.addPayment}
        onAddProspect={store.addProspect}
        onAddFollowUp={store.addFollowUp}
      />

      <SettingsBackupSheet
        open={settingsOpen}
        data={store.data}
        onClose={() => setSettingsOpen(false)}
        onImport={store.importBackup}
        onResetDemo={store.resetDemoData}
        onClearAll={store.clearAllData}
      />

      <OfflineIndicator />
    </div>
  );
}
