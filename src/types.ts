export type Vertical = 'CA & Tax' | 'Legal' | 'Software' | 'Operations';

export type Priority = 'Urgent' | 'High' | 'Normal';

export type TaskStatus = 'Pending' | 'In Progress' | 'Waiting Client' | 'Done';

export interface TaskItem {
  id: string;
  title: string;
  clientName: string;
  phone: string;
  vertical: Vertical;
  serviceType: string;
  priority: Priority;
  status: TaskStatus;
  dueDate: string; // YYYY-MM-DD
  notes: string;
  createdAt: string;
}

export type PaymentType = 'Receivable' | 'Payable' | 'Bill';

export type PaymentStatus = 'Pending' | 'Partial' | 'Paid';

export type RecurrenceType = 'None' | 'Monthly' | 'Quarterly' | 'Yearly';

export interface PaymentItem {
  id: string;
  type: PaymentType;
  partyName: string;
  phone: string;
  title: string;
  vertical: Vertical;
  amount: number;
  paidAmount: number;
  dueDate: string; // YYYY-MM-DD
  status: PaymentStatus;
  recurring: RecurrenceType;
  notes: string;
  updatedAt: string;
}

export type ProspectStage =
  | 'New Lead'
  | 'Contacted'
  | 'Proposal Sent'
  | 'Negotiation'
  | 'Won'
  | 'Lost';

export interface ProspectItem {
  id: string;
  name: string;
  company: string;
  phone: string;
  vertical: Vertical;
  pitchService: string;
  estimatedValue: number;
  stage: ProspectStage;
  nextFollowUpDate: string; // YYYY-MM-DD
  source: string;
  notes: string;
}

export type FollowUpPurpose = 'Sales' | 'Operation' | 'Payment';

export interface FollowUpItem {
  id: string;
  contactName: string;
  company: string;
  phone: string;
  purpose: FollowUpPurpose;
  vertical: Vertical;
  subject: string;
  dueDate: string; // YYYY-MM-DD
  status: 'Pending' | 'Done';
  defaultMessage: string;
  notes: string;
}

export interface WhatsAppTemplate {
  id: string;
  label: string;
  purpose: FollowUpPurpose | 'General';
  body: string;
}

export interface AppData {
  tasks: TaskItem[];
  payments: PaymentItem[];
  prospects: ProspectItem[];
  followUps: FollowUpItem[];
  templates: WhatsAppTemplate[];
}

export type TabId = 'today' | 'tasks' | 'money' | 'sales' | 'followups';

export interface WhatsAppDraft {
  name: string;
  phone: string;
  purpose: FollowUpPurpose | 'General';
  subject: string;
  amount?: number;
  date?: string;
  initialMessage?: string;
}
