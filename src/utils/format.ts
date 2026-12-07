export function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDaysISO(days: number, fromISO?: string): string {
  const base = fromISO ? new Date(`${fromISO}T00:00:00`) : new Date();
  base.setHours(0, 0, 0, 0);
  base.setDate(base.getDate() + days);
  const y = base.getFullYear();
  const m = String(base.getMonth() + 1).padStart(2, '0');
  const d = String(base.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addMonthsISO(months: number, fromISO: string): string {
  const base = new Date(`${fromISO}T00:00:00`);
  base.setMonth(base.getMonth() + months);
  const y = base.getFullYear();
  const m = String(base.getMonth() + 1).padStart(2, '0');
  const d = String(base.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getDaysDiff(targetISO: string): number {
  const today = new Date(`${getTodayISO()}T00:00:00`);
  const target = new Date(`${targetISO}T00:00:00`);
  return Math.round((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
}

export function formatDueLabel(iso: string): {
  label: string;
  isOverdue: boolean;
  isToday: boolean;
  isSoon: boolean;
} {
  if (!iso) {
    return {label: 'No date', isOverdue: false, isToday: false, isSoon: false};
  }
  const diff = getDaysDiff(iso);
  if (diff < 0) {
    const abs = Math.abs(diff);
    return {
      label: abs === 1 ? '1d overdue' : `${abs}d overdue`,
      isOverdue: true,
      isToday: false,
      isSoon: false,
    };
  }
  if (diff === 0) {
    return {label: 'Due today', isOverdue: false, isToday: true, isSoon: true};
  }
  if (diff === 1) {
    return {label: 'Tomorrow', isOverdue: false, isToday: false, isSoon: true};
  }
  const d = new Date(`${iso}T00:00:00`);
  const formatted = d.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
  });
  return {
    label: formatted,
    isOverdue: false,
    isToday: false,
    isSoon: diff <= 3,
  };
}

export function formatINR(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(safe);
}

export function normalizeIndianPhone(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (!digits) return '';
  if (digits.length === 10) return `91${digits}`;
  if (digits.length === 11 && digits.startsWith('0')) return `91${digits.slice(1)}`;
  return digits;
}

export function buildWhatsAppUrl(phone: string, message: string): string {
  const clean = normalizeIndianPhone(phone);
  const encoded = encodeURIComponent(message.trim());
  if (!clean) {
    return `https://wa.me/?text=${encoded}`;
  }
  return `https://wa.me/${clean}?text=${encoded}`;
}

export function buildCallUrl(phone: string): string {
  const clean = normalizeIndianPhone(phone);
  return clean ? `tel:+${clean}` : '';
}

export function generateId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export function fillTemplate(
  body: string,
  vars: {name?: string; subject?: string; amount?: number; date?: string},
): string {
  return body
    .replace(/\{name\}/g, vars.name || 'Sir/Ma’am')
    .replace(/\{subject\}/g, vars.subject || 'your work')
    .replace(/\{amount\}/g, vars.amount ? formatINR(vars.amount) : 'the pending amount')
    .replace(/\{date\}/g, vars.date ? formatDueLabel(vars.date).label : 'soon');
}
