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

export interface ClothingItem {
  id: string;
  name: string;
  category: 'Top' | 'Bottom' | 'Outerwear' | 'Shoes' | 'Accessory';
  imageData: string; // base64
}

export type TaskStatus = 'todo' | 'inprogress' | 'done';

export interface Task {
  id: string;
  text: string;
  status: TaskStatus;
}

export interface ChatMessage {
    id: string;
    role: 'user' | 'model';
    text: string;
}

export interface UserPreferences {
  currency: string;
  language: string;
  theme: string;
  notifications: {
    budgetAlerts: boolean;
    expenseReminders: boolean;
    taskDeadlines: boolean;
    weeklyReports: boolean;
  };
  privacy: {
    dataSharing: boolean;
    analytics: boolean;
  };
}

export interface OverallBudget {
  id: string;
  monthlyLimit: number;
  alertThreshold: number; // percentage (e.g., 80 for 80%)
}
