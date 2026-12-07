import {useCallback, useEffect, useState} from 'react';
import {createSeedData} from '../data/seedData';
import {
  AppData,
  FollowUpItem,
  PaymentItem,
  ProspectItem,
  ProspectStage,
  TaskItem,
  TaskStatus,
  WhatsAppTemplate,
} from '../types';
import {addDaysISO, addMonthsISO, generateId, getTodayISO} from '../utils/format';

const STORAGE_KEY = 'karyadesk_ledger_v1';

function loadInitialData(): AppData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<AppData>;
      if (parsed && Array.isArray(parsed.tasks) && Array.isArray(parsed.payments)) {
        const seed = createSeedData();
        return {
          tasks: parsed.tasks,
          payments: parsed.payments,
          prospects: Array.isArray(parsed.prospects) ? parsed.prospects : [],
          followUps: Array.isArray(parsed.followUps) ? parsed.followUps : [],
          templates:
            Array.isArray(parsed.templates) && parsed.templates.length > 0
              ? parsed.templates
              : seed.templates,
        };
      }
    }
  } catch {
    // Fallback to seed data if storage is unavailable or corrupted
  }
  return createSeedData();
}

export function usePracticeStore() {
  const [data, setData] = useState<AppData>(loadInitialData);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      // Ignore storage quota errors
    }
  }, [data]);

  // Tasks
  const addTask = useCallback((input: Omit<TaskItem, 'id' | 'createdAt'>) => {
    const item: TaskItem = {
      ...input,
      id: generateId('task'),
      createdAt: getTodayISO(),
    };
    setData((prev) => ({...prev, tasks: [item, ...prev.tasks]}));
  }, []);

  const updateTask = useCallback((id: string, patch: Partial<TaskItem>) => {
    setData((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) => (t.id === id ? {...t, ...patch} : t)),
    }));
  }, []);

  const cycleTaskStatus = useCallback((id: string) => {
    const order: TaskStatus[] = ['Pending', 'In Progress', 'Waiting Client', 'Done'];
    setData((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) => {
        if (t.id !== id) return t;
        const next = order[(order.indexOf(t.status) + 1) % order.length];
        return {...t, status: next};
      }),
    }));
  }, []);

  const deleteTask = useCallback((id: string) => {
    setData((prev) => ({...prev, tasks: prev.tasks.filter((t) => t.id !== id)}));
  }, []);

  // Payments & Bills
  const addPayment = useCallback((input: Omit<PaymentItem, 'id' | 'updatedAt' | 'status'>) => {
    const paid = Math.min(Math.max(0, input.paidAmount), input.amount);
    const status = paid >= input.amount && input.amount > 0 ? 'Paid' : paid > 0 ? 'Partial' : 'Pending';
    const item: PaymentItem = {
      ...input,
      paidAmount: paid,
      status,
      id: generateId('pay'),
      updatedAt: getTodayISO(),
    };
    setData((prev) => ({...prev, payments: [item, ...prev.payments]}));
  }, []);

  const recordPaymentAmount = useCallback((id: string, addedAmount: number) => {
    setData((prev) => {
      const nextPayments: PaymentItem[] = [];
      let spawnedRecurring: PaymentItem | null = null;

      for (const p of prev.payments) {
        if (p.id !== id) {
          nextPayments.push(p);
          continue;
        }
        const newPaid = Math.min(p.amount, Math.max(0, p.paidAmount + addedAmount));
        const isNowPaid = newPaid >= p.amount;
        const updated: PaymentItem = {
          ...p,
          paidAmount: newPaid,
          status: isNowPaid ? 'Paid' : newPaid > 0 ? 'Partial' : 'Pending',
          updatedAt: getTodayISO(),
        };
        nextPayments.push(updated);

        // If a recurring bill or retainer just became fully paid, auto-create next cycle
        if (isNowPaid && p.status !== 'Paid' && p.recurring !== 'None') {
          const monthsToAdd =
            p.recurring === 'Monthly' ? 1 : p.recurring === 'Quarterly' ? 3 : 12;
          spawnedRecurring = {
            ...p,
            id: generateId('pay'),
            paidAmount: 0,
            status: 'Pending',
            dueDate: addMonthsISO(monthsToAdd, p.dueDate || getTodayISO()),
            updatedAt: getTodayISO(),
          };
        }
      }

      return {
        ...prev,
        payments: spawnedRecurring ? [spawnedRecurring, ...nextPayments] : nextPayments,
      };
    });
  }, []);

  const markPaymentFullyPaid = useCallback(
    (id: string) => {
      const target = data.payments.find((p) => p.id === id);
      if (!target) return;
      if (target.status === 'Paid') {
        setData((prev) => ({
          ...prev,
          payments: prev.payments.map((p) =>
            p.id === id
              ? {...p, paidAmount: 0, status: 'Pending', updatedAt: getTodayISO()}
              : p,
          ),
        }));
      } else {
        recordPaymentAmount(id, target.amount - target.paidAmount);
      }
    },
    [data.payments, recordPaymentAmount],
  );

  const deletePayment = useCallback((id: string) => {
    setData((prev) => ({...prev, payments: prev.payments.filter((p) => p.id !== id)}));
  }, []);

  // Prospects
  const addProspect = useCallback((input: Omit<ProspectItem, 'id'>) => {
    const item: ProspectItem = {...input, id: generateId('pros')};
    setData((prev) => ({...prev, prospects: [item, ...prev.prospects]}));
  }, []);

  const updateProspectStage = useCallback((id: string, stage: ProspectStage) => {
    setData((prev) => ({
      ...prev,
      prospects: prev.prospects.map((p) => (p.id === id ? {...p, stage} : p)),
    }));
  }, []);

  const snoozeProspect = useCallback((id: string, days: number) => {
    setData((prev) => ({
      ...prev,
      prospects: prev.prospects.map((p) =>
        p.id === id ? {...p, nextFollowUpDate: addDaysISO(days)} : p,
      ),
    }));
  }, []);

  const deleteProspect = useCallback((id: string) => {
    setData((prev) => ({...prev, prospects: prev.prospects.filter((p) => p.id !== id)}));
  }, []);

  // Follow-ups
  const addFollowUp = useCallback((input: Omit<FollowUpItem, 'id'>) => {
    const item: FollowUpItem = {...input, id: generateId('fu')};
    setData((prev) => ({...prev, followUps: [item, ...prev.followUps]}));
  }, []);

  const toggleFollowUpDone = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      followUps: prev.followUps.map((f) =>
        f.id === id ? {...f, status: f.status === 'Done' ? 'Pending' : 'Done'} : f,
      ),
    }));
  }, []);

  const snoozeFollowUp = useCallback((id: string, days: number) => {
    setData((prev) => ({
      ...prev,
      followUps: prev.followUps.map((f) =>
        f.id === id ? {...f, dueDate: addDaysISO(days), status: 'Pending'} : f,
      ),
    }));
  }, []);

  const deleteFollowUp = useCallback((id: string) => {
    setData((prev) => ({...prev, followUps: prev.followUps.filter((f) => f.id !== id)}));
  }, []);

  // Templates
  const addTemplate = useCallback((input: Omit<WhatsAppTemplate, 'id'>) => {
    setData((prev) => ({
      ...prev,
      templates: [...prev.templates, {...input, id: generateId('tpl')}],
    }));
  }, []);

  const deleteTemplate = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      templates: prev.templates.filter((t) => t.id !== id),
    }));
  }, []);

  // Backup / Reset / Clear
  const importBackup = useCallback((rawJson: string): boolean => {
    try {
      const parsed = JSON.parse(rawJson) as Partial<AppData>;
      if (!parsed || !Array.isArray(parsed.tasks) || !Array.isArray(parsed.payments)) {
        return false;
      }
      const seed = createSeedData();
      setData({
        tasks: parsed.tasks,
        payments: parsed.payments,
        prospects: Array.isArray(parsed.prospects) ? parsed.prospects : [],
        followUps: Array.isArray(parsed.followUps) ? parsed.followUps : [],
        templates:
          Array.isArray(parsed.templates) && parsed.templates.length > 0
            ? parsed.templates
            : seed.templates,
      });
      return true;
    } catch {
      return false;
    }
  }, []);

  const resetDemoData = useCallback(() => {
    setData(createSeedData());
  }, []);

  const clearAllData = useCallback(() => {
    const seed = createSeedData();
    setData({
      tasks: [],
      payments: [],
      prospects: [],
      followUps: [],
      templates: seed.templates,
    });
  }, []);

  return {
    data,
    addTask,
    updateTask,
    cycleTaskStatus,
    deleteTask,
    addPayment,
    recordPaymentAmount,
    markPaymentFullyPaid,
    deletePayment,
    addProspect,
    updateProspectStage,
    snoozeProspect,
    deleteProspect,
    addFollowUp,
    toggleFollowUpDone,
    snoozeFollowUp,
    deleteFollowUp,
    addTemplate,
    deleteTemplate,
    importBackup,
    resetDemoData,
    clearAllData,
  };
}
