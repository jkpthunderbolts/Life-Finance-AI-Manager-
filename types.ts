import { Tab } from './constants';

export interface TabInfo {
  id: Tab;
  label: string;
  icon: React.ReactNode;
}

export interface Account {
  id: string;
  name: string;
  balance: number;
  initialBalance: number; // Store the initial balance when account was created
  isDefault?: boolean; // Flag to indicate if this is the default account for transactions
}

export const EXPENSE_CATEGORIES = [
    'Food & Drinks',
    'Shopping',
    'Transport',
    'Housing',
    'Bills & Utilities',
    'Entertainment',
    'Health & Fitness',
    'Travel',
    'Education',
    'Groceries',
    'Gifts',
    'Other'
] as const;

export type ExpenseCategory = typeof EXPENSE_CATEGORIES[number];

export interface Expense {
  id: string;
  accountId: string;
  accountName: string;
  category: ExpenseCategory;
  description: string;
  amount: number;
  date: string;
  type: 'paid' | 'received'; // New field to distinguish expenses vs income
  typeCategory: 'needs' | 'wants'; // New field to categorize as needs or wants
}

export interface Budget {
  id: string;
  category: ExpenseCategory;
  limit: number;
  period: 'monthly' | 'weekly' | 'yearly';
  alertThreshold: number; // percentage (e.g., 80 for 80%)
}

export interface Income {
  id: string;
  source: string;
  amount: number;
  date: string;
  type: 'salary' | 'freelance' | 'investment' | 'business' | 'other';
  recurring: boolean;
  frequency?: 'monthly' | 'bi-weekly' | 'weekly' | 'yearly';
  description?: string;
}

export type TaskStatus = 'todo' | 'inprogress' | 'done';

export interface Task {
  id: string;
  text: string;
  status: TaskStatus;
  description?: string;
  priority: 'low' | 'medium' | 'high';
  createdAt: Date | string;
  updatedAt: Date | string;
  comments: TaskComment[];
}

export interface TaskComment {
  id: string;
  text: string;
  createdAt: Date | string;
  author: string; // user email or name
}

export interface ChatMessage {
    id: string;
    role: 'user' | 'model';
    text: string;
}

export interface UserPreferences {
  currency: string;
}

export interface OverallBudget {
  id: string;
  monthlyLimit: number;
  alertThreshold: number; // percentage (e.g., 80 for 80%)
}
