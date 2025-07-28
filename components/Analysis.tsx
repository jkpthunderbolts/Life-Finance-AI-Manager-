
import React, { useState, useEffect, useMemo } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, Cell } from 'recharts';
import { User } from 'firebase/auth';
import { collection, doc, getDocs, addDoc, updateDoc, deleteDoc, query, orderBy } from 'firebase/firestore';
import { db } from '../services/firebase';
import { Expense, Budget, Income, ExpenseCategory, EXPENSE_CATEGORIES } from '../types';

const COLORS = ['#6366F1', '#818CF8', '#A5B4FC', '#C7D2FE', '#E0E7FF', '#4F46E5', '#7C3AED'];

interface AnalysisProps {
  user: User;
  expenses: Expense[];
}

const Analysis: React.FC<AnalysisProps> = ({ user, expenses }) => {
  const [activeView, setActiveView] = useState<'analysis' | 'budget' | 'income'>('analysis');
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [incomes, setIncomes] = useState<Income[]>([]);
  const [isBudgetModalOpen, setIsBudgetModalOpen] = useState(false);
  const [isIncomeModalOpen, setIsIncomeModalOpen] = useState(false);
  const [editingBudget, setEditingBudget] = useState<Budget | null>(null);
  const [editingIncome, setEditingIncome] = useState<Income | null>(null);

  useEffect(() => {
    if (user) {
      fetchBudgets();
      fetchIncomes();
    }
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

  const fetchIncomes = async () => {
    if (!user) return;
    try {
      const incomesQuery = query(
        collection(db, `users/${user.uid}/incomes`), 
        orderBy('date', 'desc')
      );
      const snapshot = await getDocs(incomesQuery);
      setIncomes(snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id } as Income)));
    } catch (error) {
      console.error("Error fetching incomes:", error);
    }
  };

  const expenseChartData = useMemo(() => {
    const categoryTotals = expenses.reduce((acc, expense) => {
      acc[expense.category] = (acc[expense.category] || 0) + expense.amount;
      return acc;
    }, {} as Record<string, number>);
    return Object.entries(categoryTotals).map(([name, amount]) => ({ name, amount })).sort((a, b) => b.amount - a.amount);
  }, [expenses]);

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

  const getTotalIncome = (period: 'week' | 'month' | 'year') => {
    const now = new Date();
    const startDate = new Date();
    
    switch (period) {
      case 'week':
        startDate.setDate(now.getDate() - 7);
        break;
      case 'month':
        startDate.setMonth(now.getMonth() - 1);
        break;
      case 'year':
        startDate.setFullYear(now.getFullYear() - 1);
        break;
    }

    return incomes
      .filter(income => new Date(income.date) >= startDate)
      .reduce((sum, income) => sum + income.amount, 0);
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
      setIsBudgetModalOpen(false);
      setEditingBudget(null);
    } catch (error) {
      console.error("Error saving budget:", error);
    }
  };

  const saveIncome = async (incomeData: Omit<Income, 'id'>) => {
    if (!user) return;
    
    try {
      if (editingIncome) {
        const incomeRef = doc(db, `users/${user.uid}/incomes`, editingIncome.id);
        await updateDoc(incomeRef, incomeData);
        setIncomes(prev => prev.map(i => i.id === editingIncome.id ? { ...incomeData, id: editingIncome.id } : i));
      } else {
        const incomesRef = collection(db, `users/${user.uid}/incomes`);
        const docRef = await addDoc(incomesRef, incomeData);
        setIncomes(prev => [{ ...incomeData, id: docRef.id }, ...prev]);
      }
      setIsIncomeModalOpen(false);
      setEditingIncome(null);
    } catch (error) {
      console.error("Error saving income:", error);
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

  const deleteIncome = async (id: string) => {
    if (!user || !window.confirm("Are you sure you want to delete this income entry?")) return;
    
    try {
      const incomeRef = doc(db, `users/${user.uid}/incomes`, id);
      await deleteDoc(incomeRef);
      setIncomes(prev => prev.filter(i => i.id !== id));
    } catch (error) {
      console.error("Error deleting income:", error);
    }
  };

  const renderAnalysis = () => (
    <div className="space-y-8">
      <div className="bg-dark-card rounded-xl p-6 shadow-lg">
        <h3 className="text-xl font-bold text-dark-text-primary mb-4">Spending Breakdown by Category</h3>
        <div className="h-96">
          {expenseChartData.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={expenseChartData} margin={{ top: 5, right: 20, left: -10, bottom: 5 }} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                <XAxis type="number" stroke="#D1D5DB" tickFormatter={(val) => `₹${val}`} />
                <YAxis type="category" dataKey="name" stroke="#D1D5DB" width={120} tick={{ fontSize: 12 }} />
                <Tooltip formatter={(value: number) => `₹${value.toFixed(2)}`} contentStyle={{ backgroundColor: '#1F2937', border: '1px solid #374151' }} cursor={{fill: 'rgba(165, 180, 252, 0.1)'}}/>
                <Legend />
                <Bar dataKey="amount" name="Spending" fill="#8884d8">
                  {expenseChartData.map((_, index) => <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          ) : <div className="flex items-center justify-center h-full text-dark-text-secondary">No expense data available for analysis.</div>}
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-dark-card rounded-xl p-6 shadow-lg">
          <h3 className="text-lg font-bold text-dark-text-secondary">Total Expenses</h3>
          <p className="text-3xl font-bold text-white mt-2">₹{expenses.reduce((sum, exp) => sum + exp.amount, 0).toFixed(2)}</p>
        </div>
        <div className="bg-dark-card rounded-xl p-6 shadow-lg">
          <h3 className="text-lg font-bold text-dark-text-secondary">This Month Income</h3>
          <p className="text-3xl font-bold text-green-400 mt-2">₹{getTotalIncome('month').toFixed(2)}</p>
        </div>
        <div className="bg-dark-card rounded-xl p-6 shadow-lg">
          <h3 className="text-lg font-bold text-dark-text-secondary">Net Savings</h3>
          <p className="text-3xl font-bold text-blue-400 mt-2">₹{(getTotalIncome('month') - expenses.reduce((sum, exp) => sum + exp.amount, 0)).toFixed(2)}</p>
        </div>
      </div>
    </div>
  );

  return (
    <div className="animate-fade-in">
      <div className="flex justify-between items-center mb-8">
        <h2 className="text-4xl font-extrabold text-white">Financial Analysis</h2>
        <div className="flex gap-2">
          <button
            onClick={() => setActiveView('analysis')}
            className={`px-4 py-2 rounded-lg font-semibold transition-colors ${
              activeView === 'analysis' 
                ? 'bg-brand-primary text-white' 
                : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
            }`}
          >
            Analysis
          </button>
          <button
            onClick={() => setActiveView('budget')}
            className={`px-4 py-2 rounded-lg font-semibold transition-colors ${
              activeView === 'budget' 
                ? 'bg-brand-primary text-white' 
                : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
            }`}
          >
            Budgets
          </button>
          <button
            onClick={() => setActiveView('income')}
            className={`px-4 py-2 rounded-lg font-semibold transition-colors ${
              activeView === 'income' 
                ? 'bg-brand-primary text-white' 
                : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
            }`}
          >
            Income
          </button>
        </div>
      </div>

      {activeView === 'analysis' && renderAnalysis()}
      
      {activeView === 'budget' && (
        <div className="space-y-6">
          <div className="flex justify-between items-center">
            <h3 className="text-2xl font-bold text-white">Budget Management</h3>
            <button
              onClick={() => setIsBudgetModalOpen(true)}
              className="bg-brand-primary hover:bg-brand-secondary text-white font-bold py-2 px-4 rounded-lg transition-colors"
            >
              Create Budget
            </button>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {budgets.map(budget => {
              const status = getBudgetStatus(budget);
              return (
                <div key={budget.id} className="bg-dark-card rounded-xl p-6 shadow-lg">
                  <div className="flex justify-between items-start mb-4">
                    <h4 className="text-lg font-semibold text-white">{budget.category}</h4>
                    <button
                      onClick={() => deleteBudget(budget.id)}
                      className="text-red-400 hover:text-red-500"
                    >
                      <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                      </svg>
                    </button>
                  </div>
                  <div className="space-y-2">
                    <div className="flex justify-between">
                      <span className="text-dark-text-secondary">Spent:</span>
                      <span className={status.color}>₹{status.spent.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-dark-text-secondary">Budget:</span>
                      <span className="text-white">₹{budget.limit.toFixed(2)}</span>
                    </div>
                    <div className="w-full bg-gray-700 rounded-full h-2">
                      <div 
                        className={`h-2 rounded-full ${status.status === 'exceeded' ? 'bg-red-500' : status.status === 'warning' ? 'bg-yellow-500' : 'bg-green-500'}`}
                        style={{ width: `${Math.min(status.percentage, 100)}%` }}
                      />
                    </div>
                    <p className="text-sm text-dark-text-secondary">{status.percentage.toFixed(1)}% used</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {activeView === 'income' && (
        <div className="space-y-6">
          <div className="flex justify-between items-center">
            <h3 className="text-2xl font-bold text-white">Income Tracking</h3>
            <button
              onClick={() => setIsIncomeModalOpen(true)}
              className="bg-brand-primary hover:bg-brand-secondary text-white font-bold py-2 px-4 rounded-lg transition-colors"
            >
              Add Income
            </button>
          </div>
          
          {/* Income Summary */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            <div className="bg-dark-card rounded-xl p-6 shadow-lg">
              <h3 className="text-lg font-bold text-dark-text-secondary">This Week</h3>
              <p className="text-3xl font-bold text-green-400 mt-2">₹{getTotalIncome('week').toFixed(2)}</p>
            </div>
            <div className="bg-dark-card rounded-xl p-6 shadow-lg">
              <h3 className="text-lg font-bold text-dark-text-secondary">This Month</h3>
              <p className="text-3xl font-bold text-green-400 mt-2">₹{getTotalIncome('month').toFixed(2)}</p>
            </div>
            <div className="bg-dark-card rounded-xl p-6 shadow-lg">
              <h3 className="text-lg font-bold text-dark-text-secondary">This Year</h3>
              <p className="text-3xl font-bold text-green-400 mt-2">₹{getTotalIncome('year').toFixed(2)}</p>
            </div>
          </div>

          {/* Income History */}
          <div className="bg-dark-card rounded-xl p-6 shadow-lg">
            <h4 className="text-xl font-semibold text-white mb-4">Recent Income</h4>
            <div className="space-y-3 max-h-96 overflow-y-auto">
              {incomes.map(income => (
                <div key={income.id} className="flex justify-between items-center bg-gray-800 p-3 rounded-lg">
                  <div>
                    <p className="text-white font-medium">{income.source}</p>
                    <p className="text-dark-text-secondary text-sm">
                      {income.type} • {new Date(income.date).toLocaleDateString()}
                      {income.recurring && ` • Recurring ${income.frequency}`}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-green-400 font-bold">₹{income.amount.toFixed(2)}</span>
                    <button
                      onClick={() => deleteIncome(income.id)}
                      className="text-red-400 hover:text-red-500"
                    >
                      <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm4 0a1 1 0 012 0v6a1 1 0 11-2 0V8z" clipRule="evenodd" />
                      </svg>
                    </button>
                  </div>
                </div>
              ))}
              {incomes.length === 0 && (
                <p className="text-center text-dark-text-secondary py-8">No income entries yet. Add your first income source!</p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Budget Modal */}
      {isBudgetModalOpen && <BudgetModal onClose={() => setIsBudgetModalOpen(false)} onSave={saveBudget} />}
      
      {/* Income Modal */}
      {isIncomeModalOpen && <IncomeModal onClose={() => setIsIncomeModalOpen(false)} onSave={saveIncome} />}
    </div>
  );
};

// Budget Modal Component
const BudgetModal: React.FC<{
  onClose: () => void;
  onSave: (budget: Omit<Budget, 'id'>) => void;
}> = ({ onClose, onSave }) => {
  const [category, setCategory] = useState<ExpenseCategory>(EXPENSE_CATEGORIES[0]);
  const [limit, setLimit] = useState('');
  const [period, setPeriod] = useState<'monthly' | 'weekly' | 'yearly'>('monthly');
  const [alertThreshold, setAlertThreshold] = useState('80');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!limit || parseFloat(limit) <= 0) {
      alert("Please enter a valid budget limit.");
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
        <h2 className="text-2xl font-bold text-white mb-6">Create Budget</h2>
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
            <label className="block text-sm font-medium text-dark-text-secondary mb-2">Period</label>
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
            <label className="block text-sm font-medium text-dark-text-secondary mb-2">Alert Threshold (%)</label>
            <input 
              type="number" 
              value={alertThreshold} 
              onChange={e => setAlertThreshold(e.target.value)}
              className="w-full bg-gray-800 border-2 border-dark-border rounded-lg p-3 text-dark-text-primary focus:outline-none focus:ring-2 focus:ring-brand-primary" 
              required 
              min="0" 
              max="100"
              placeholder="80"
            />
          </div>

          <div className="flex gap-4">
            <button type="submit" className="flex-1 bg-brand-primary hover:bg-brand-secondary text-white font-bold py-3 px-6 rounded-lg transition-colors">
              Create Budget
            </button>
            <button type="button" onClick={onClose} className="flex-1 bg-gray-600 hover:bg-gray-700 text-white font-bold py-3 px-6 rounded-lg transition-colors">
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// Income Modal Component
const IncomeModal: React.FC<{
  onClose: () => void;
  onSave: (income: Omit<Income, 'id'>) => void;
}> = ({ onClose, onSave }) => {
  const [source, setSource] = useState('');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [type, setType] = useState<Income['type']>('salary');
  const [recurring, setRecurring] = useState(false);
  const [frequency, setFrequency] = useState<Income['frequency']>('monthly');
  const [description, setDescription] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!source || !amount || parseFloat(amount) <= 0) {
      alert("Please fill all required fields with valid values.");
      return;
    }

    onSave({
      source,
      amount: parseFloat(amount),
      date,
      type,
      recurring,
      frequency: recurring ? frequency : undefined,
      description: description || undefined
    });
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-70 z-50 flex justify-center items-center" onClick={onClose}>
      <div className="bg-dark-card rounded-lg p-8 w-full max-w-md shadow-2xl max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
        <h2 className="text-2xl font-bold text-white mb-6">Add Income</h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-dark-text-secondary mb-2">Source *</label>
              <input 
                type="text" 
                value={source} 
                onChange={e => setSource(e.target.value)}
                className="w-full bg-gray-800 border-2 border-dark-border rounded-lg p-3 text-dark-text-primary focus:outline-none focus:ring-2 focus:ring-brand-primary" 
                required 
                placeholder="Salary, Freelance, etc."
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-dark-text-secondary mb-2">Amount (₹) *</label>
              <input 
                type="number" 
                value={amount} 
                onChange={e => setAmount(e.target.value)}
                className="w-full bg-gray-800 border-2 border-dark-border rounded-lg p-3 text-dark-text-primary focus:outline-none focus:ring-2 focus:ring-brand-primary" 
                required 
                min="0" 
                step="0.01"
                placeholder="50000"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-dark-text-secondary mb-2">Date *</label>
            <input 
              type="date" 
              value={date} 
              onChange={e => setDate(e.target.value)}
              className="w-full bg-gray-800 border-2 border-dark-border rounded-lg p-3 text-dark-text-primary focus:outline-none focus:ring-2 focus:ring-brand-primary" 
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-dark-text-secondary mb-2">Type</label>
            <select 
              value={type} 
              onChange={e => setType(e.target.value as Income['type'])}
              className="w-full bg-gray-800 border-2 border-dark-border rounded-lg p-3 text-dark-text-primary focus:outline-none focus:ring-2 focus:ring-brand-primary"
            >
              <option value="salary">Salary</option>
              <option value="freelance">Freelance</option>
              <option value="investment">Investment</option>
              <option value="business">Business</option>
              <option value="other">Other</option>
            </select>
          </div>

          <div className="flex items-center gap-3">
            <input 
              type="checkbox" 
              id="recurring"
              checked={recurring}
              onChange={e => setRecurring(e.target.checked)}
              className="rounded border-dark-border bg-gray-800 text-brand-primary focus:ring-brand-primary"
            />
            <label htmlFor="recurring" className="text-sm text-dark-text-secondary">This is recurring income</label>
          </div>

          {recurring && (
            <div>
              <label className="block text-sm font-medium text-dark-text-secondary mb-2">Frequency</label>
              <select 
                value={frequency} 
                onChange={e => setFrequency(e.target.value as Income['frequency'])}
                className="w-full bg-gray-800 border-2 border-dark-border rounded-lg p-3 text-dark-text-primary focus:outline-none focus:ring-2 focus:ring-brand-primary"
              >
                <option value="weekly">Weekly</option>
                <option value="bi-weekly">Bi-weekly</option>
                <option value="monthly">Monthly</option>
                <option value="yearly">Yearly</option>
              </select>
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-dark-text-secondary mb-2">Description</label>
            <textarea 
              value={description} 
              onChange={e => setDescription(e.target.value)}
              className="w-full bg-gray-800 border-2 border-dark-border rounded-lg p-3 text-dark-text-primary focus:outline-none focus:ring-2 focus:ring-brand-primary" 
              rows={3}
              placeholder="Optional description..."
            />
          </div>

          <div className="flex gap-4">
            <button type="submit" className="flex-1 bg-brand-primary hover:bg-brand-secondary text-white font-bold py-3 px-6 rounded-lg transition-colors">
              Add Income
            </button>
            <button type="button" onClick={onClose} className="flex-1 bg-gray-600 hover:bg-gray-700 text-white font-bold py-3 px-6 rounded-lg transition-colors">
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default Analysis;