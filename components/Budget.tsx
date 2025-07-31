import React, { useState, useEffect } from 'react';
import { User } from 'firebase/auth';
import { collection, doc, getDocs, addDoc, updateDoc, deleteDoc, query } from 'firebase/firestore';
import { db } from '../services/firebase';
import { Expense, ExpenseCategory, EXPENSE_CATEGORIES } from '../types';

interface Budget {
  id: string;
  category: ExpenseCategory;
  limit: number;
  period: 'monthly' | 'weekly' | 'yearly';
  alertThreshold: number; // percentage (e.g., 80 for 80%)
}

interface BudgetProps {
  user: User;
  expenses: Expense[];
}

const Budget: React.FC<BudgetProps> = ({ user, expenses }) => {
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingBudget, setEditingBudget] = useState<Budget | null>(null);

  useEffect(() => {
    fetchBudgets();
  }, [user]);

  const fetchBudgets = async () => {
    if (!user) return;
    try {
      const budgetsQuery = query(collection(db, `users/${user.uid}/budgets`));
      const snapshot = await getDocs(budgetsQuery);
      setBudgets(snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id } as Budget)));
    } catch (error) {
      console.error("Error fetching budgets:", error);
    }
  };

  const calculateSpending = (category: ExpenseCategory, period: 'monthly' | 'weekly' | 'yearly') => {
    const now = new Date();
    const startDate = new Date();
    
    switch (period) {
      case 'weekly':
        startDate.setDate(now.getDate() - 7);
        break;
      case 'monthly':
        startDate.setMonth(now.getMonth() - 1);
        break;
      case 'yearly':
        startDate.setFullYear(now.getFullYear() - 1);
        break;
    }

    return expenses
      .filter(expense => 
        expense.category === category && 
        new Date(expense.date) >= startDate
      )
      .reduce((sum, expense) => sum + expense.amount, 0);
  };

  const getBudgetStatus = (budget: Budget) => {
    const spent = calculateSpending(budget.category, budget.period);
    const percentage = (spent / budget.limit) * 100;
    
    let status = 'safe';
    let color = 'text-green-400';
    
    if (percentage >= 100) {
      status = 'exceeded';
      color = 'text-red-400';
    } else if (percentage >= budget.alertThreshold) {
      status = 'warning';
      color = 'text-yellow-400';
    }
    
    return { spent, percentage, status, color };
  };

  const saveBudget = async (budgetData: Omit<Budget, 'id'>) => {
    if (!user) return;
    
    try {
      if (editingBudget) {
        const budgetRef = doc(db, `users/${user.uid}/budgets`, editingBudget.id);
        await updateDoc(budgetRef, budgetData);
        setBudgets(prev => prev.map(b => b.id === editingBudget.id ? { ...budgetData, id: editingBudget.id } : b));
      } else {
        const budgetsRef = collection(db, `users/${user.uid}/budgets`);
        const docRef = await addDoc(budgetsRef, budgetData);
        setBudgets(prev => [...prev, { ...budgetData, id: docRef.id }]);
      }
      setIsModalOpen(false);
      setEditingBudget(null);
    } catch (error) {
      console.error("Error saving budget:", error);
    }
  };

  const deleteBudget = async (id: string) => {
    if (!user || !window.confirm("Are you sure you want to delete this budget?")) return;
    
    try {
      const budgetRef = doc(db, `users/${user.uid}/budgets`, id);
      await deleteDoc(budgetRef);
      setBudgets(prev => prev.filter(b => b.id !== id));
    } catch (error) {
      console.error("Error deleting budget:", error);
    }
  };

  return (
    <div className="animate-fade-in">
      <div className="flex justify-between items-center mb-8">
        <h2 className="text-4xl font-extrabold text-white">Budget Management</h2>
        <button 
          onClick={() => setIsModalOpen(true)}
          className="bg-brand-primary hover:bg-brand-secondary text-white font-bold py-2 px-4 rounded-lg transition-colors flex items-center gap-2"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
            <path fillRule="evenodd" d="M10 3a1 1 0 011 1v5h5a1 1 0 110 2h-5v5a1 1 0 11-2 0v-5H4a1 1 0 110-2h5V4a1 1 0 011-1z" clipRule="evenodd" />
          </svg>
          Create Budget
        </button>
      </div>

      {budgets.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {budgets.map((budget) => {
            const { spent, percentage, status, color } = getBudgetStatus(budget);
            
            return (
              <div key={budget.id} className="bg-dark-card rounded-xl p-6 shadow-lg">
                <div className="flex justify-between items-start mb-4">
                  <h3 className="text-xl font-bold text-white">{budget.category}</h3>
                  <div className="flex gap-2">
                    <button 
                      onClick={() => {
                        setEditingBudget(budget);
                        setIsModalOpen(true);
                      }}
                      className="text-brand-primary hover:text-brand-secondary"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                      </svg>
                    </button>
                    <button 
                      onClick={() => deleteBudget(budget.id)}
                      className="text-red-400 hover:text-red-300"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                      </svg>
                    </button>
                  </div>
                </div>
                
                <div className="space-y-3">
                  <div className="flex justify-between text-sm">
                    <span className="text-dark-text-secondary">Limit ({budget.period})</span>
                    <span className="text-white font-medium">₹{budget.limit.toFixed(2)}</span>
                  </div>
                  
                  <div className="flex justify-between text-sm">
                    <span className="text-dark-text-secondary">Spent</span>
                    <span className={`font-medium ${color}`}>₹{spent.toFixed(2)}</span>
                  </div>
                  
                  <div className="w-full bg-gray-700 rounded-full h-2">
                    <div 
                      className={`h-2 rounded-full transition-all duration-300 ${
                        status === 'exceeded' ? 'bg-red-500' :
                        status === 'warning' ? 'bg-yellow-500' : 'bg-green-500'
                      }`}
                      style={{ width: `${Math.min(percentage, 100)}%` }}
                    />
                  </div>
                  
                  <div className="flex justify-between text-xs">
                    <span className={color}>{percentage.toFixed(1)}% used</span>
                    <span className="text-dark-text-secondary">
                      ₹{(budget.limit - spent).toFixed(2)} remaining
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="text-center py-20 bg-dark-card rounded-lg">
          <h3 className="text-2xl font-bold text-white">No Budgets Set</h3>
          <p className="text-dark-text-secondary mt-2">Create your first budget to start tracking your spending!</p>
        </div>
      )}

      {/* Budget Modal */}
      <BudgetModal 
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setEditingBudget(null);
        }}
        onSave={saveBudget}
        budget={editingBudget}
      />
    </div>
  );
};

const BudgetModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  onSave: (budget: Omit<Budget, 'id'>) => void;
  budget: Budget | null;
}> = ({ isOpen, onClose, onSave, budget }) => {
  const [category, setCategory] = useState<ExpenseCategory>(EXPENSE_CATEGORIES[0]);
  const [limit, setLimit] = useState('');
  const [period, setPeriod] = useState<'monthly' | 'weekly' | 'yearly'>('monthly');
  const [alertThreshold, setAlertThreshold] = useState('80');

  useEffect(() => {
    if (budget) {
      setCategory(budget.category);
      setLimit(budget.limit.toString());
      setPeriod(budget.period);
      setAlertThreshold(budget.alertThreshold.toString());
    } else {
      setCategory(EXPENSE_CATEGORIES[0]);
      setLimit('');
      setPeriod('monthly');
      setAlertThreshold('80');
    }
  }, [budget]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!category || !limit || parseFloat(limit) <= 0) {
      alert("Please fill all fields with valid values.");
      return;
    }

    onSave({
      category,
      limit: parseFloat(limit),
      period,
      alertThreshold: parseFloat(alertThreshold)
    });
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-70 z-50 flex justify-center items-center" onClick={onClose}>
      <div className="bg-dark-card rounded-lg p-8 w-full max-w-md shadow-2xl" onClick={e => e.stopPropagation()}>
        <h2 className="text-2xl font-bold text-white mb-6">
          {budget ? 'Edit Budget' : 'Create New Budget'}
        </h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-dark-text-secondary mb-2">Category</label>
            <select 
              value={category} 
              onChange={e => setCategory(e.target.value as ExpenseCategory)}
              className="w-full bg-gray-800 border-2 border-dark-border rounded-lg p-3 text-dark-text-primary focus:outline-none focus:ring-2 focus:ring-brand-primary"
            >
              {EXPENSE_CATEGORIES.map(cat => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-dark-text-secondary mb-2">Budget Limit (₹)</label>
            <input 
              type="number" 
              value={limit} 
              onChange={e => setLimit(e.target.value)}
              className="w-full bg-gray-800 border-2 border-dark-border rounded-lg p-3 text-dark-text-primary focus:outline-none focus:ring-2 focus:ring-brand-primary" 
              required 
              min="0" 
              step="0.01"
              placeholder="5000"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-dark-text-secondary mb-2">Time Period</label>
            <select 
              value={period} 
              onChange={e => setPeriod(e.target.value as 'monthly' | 'weekly' | 'yearly')}
              className="w-full bg-gray-800 border-2 border-dark-border rounded-lg p-3 text-dark-text-primary focus:outline-none focus:ring-2 focus:ring-brand-primary"
            >
              <option value="weekly">Weekly</option>
              <option value="monthly">Monthly</option>
              <option value="yearly">Yearly</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-dark-text-secondary mb-2">
              Alert Threshold (%)
            </label>
            <input 
              type="number" 
              value={alertThreshold} 
              onChange={e => setAlertThreshold(e.target.value)}
              className="w-full bg-gray-800 border-2 border-dark-border rounded-lg p-3 text-dark-text-primary focus:outline-none focus:ring-2 focus:ring-brand-primary" 
              required 
              min="1" 
              max="100"
              placeholder="80"
            />
            <p className="text-xs text-dark-text-secondary mt-1">
              Get warned when you reach this percentage of your budget
            </p>
          </div>

          <div className="flex justify-end gap-4 pt-4">
            <button type="button" onClick={onClose} className="py-2 px-4 rounded-lg bg-dark-border text-white hover:bg-gray-600">
              Cancel
            </button>
            <button type="submit" className="py-2 px-4 rounded-lg bg-brand-primary text-white hover:bg-brand-secondary">
              {budget ? 'Update Budget' : 'Create Budget'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default Budget;
