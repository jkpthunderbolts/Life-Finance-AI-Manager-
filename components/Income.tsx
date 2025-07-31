import React, { useState, useEffect } from 'react';
import { User } from 'firebase/auth';
import { collection, doc, getDocs, addDoc, updateDoc, deleteDoc, query, orderBy } from 'firebase/firestore';
import { db } from '../services/firebase';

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

interface IncomeProps {
  user: User;
}

const INCOME_TYPES = [
  { value: 'salary', label: 'Salary' },
  { value: 'freelance', label: 'Freelance' },
  { value: 'investment', label: 'Investment' },
  { value: 'business', label: 'Business' },
  { value: 'other', label: 'Other' }
] as const;

const Income: React.FC<IncomeProps> = ({ user }) => {
  const [incomes, setIncomes] = useState<Income[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingIncome, setEditingIncome] = useState<Income | null>(null);

  useEffect(() => {
    fetchIncomes();
  }, [user]);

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
      setIsModalOpen(false);
      setEditingIncome(null);
    } catch (error) {
      console.error("Error saving income:", error);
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

  const sortedIncomes = incomes.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  return (
    <div className="animate-fade-in">
      <div className="flex justify-between items-center mb-8">
        <h2 className="text-4xl font-extrabold text-white">Income Tracking</h2>
        <button 
          onClick={() => setIsModalOpen(true)}
          className="bg-brand-primary hover:bg-brand-secondary text-white font-bold py-2 px-4 rounded-lg transition-colors flex items-center gap-2"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
            <path fillRule="evenodd" d="M10 3a1 1 0 011 1v5h5a1 1 0 110 2h-5v5a1 1 0 11-2 0v-5H4a1 1 0 110-2h5V4a1 1 0 011-1z" clipRule="evenodd" />
          </svg>
          Add Income
        </button>
      </div>

      {/* Income Summary Cards */}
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

      {/* Income List */}
      <div className="bg-dark-card rounded-xl p-6 shadow-lg">
        <h3 className="text-xl font-bold text-dark-text-primary mb-6">Income History</h3>
        <div className="space-y-3 max-h-[60vh] overflow-y-auto">
          {sortedIncomes.length > 0 ? sortedIncomes.map(income => (
            <div key={income.id} className="flex justify-between items-center bg-gray-800 p-4 rounded-lg group">
              <div className="flex-1">
                <div className="flex items-center gap-3 mb-1">
                  <h4 className="font-semibold text-dark-text-primary">{income.source}</h4>
                  <span className="text-xs bg-brand-primary/20 text-brand-primary px-2 py-1 rounded-full">
                    {INCOME_TYPES.find(t => t.value === income.type)?.label}
                  </span>
                  {income.recurring && (
                    <span className="text-xs bg-green-500/20 text-green-400 px-2 py-1 rounded-full">
                      {income.frequency}
                    </span>
                  )}
                </div>
                <p className="text-sm text-dark-text-secondary">
                  {new Date(income.date).toLocaleDateString()}
                  {income.description && ` • ${income.description}`}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-xl font-bold text-green-400">+₹{income.amount.toFixed(2)}</span>
                <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button 
                    onClick={() => {
                      setEditingIncome(income);
                      setIsModalOpen(true);
                    }}
                    className="text-brand-primary hover:text-brand-secondary"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                    </svg>
                  </button>
                  <button 
                    onClick={() => deleteIncome(income.id)}
                    className="text-red-400 hover:text-red-300"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                  </button>
                </div>
              </div>
            </div>
          )) : (
            <p className="text-dark-text-secondary text-center py-10">No income entries yet. Add your first income source!</p>
          )}
        </div>
      </div>

      {/* Income Modal */}
      <IncomeModal 
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setEditingIncome(null);
        }}
        onSave={saveIncome}
        income={editingIncome}
      />
    </div>
  );
};

const IncomeModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  onSave: (income: Omit<Income, 'id'>) => void;
  income: Income | null;
}> = ({ isOpen, onClose, onSave, income }) => {
  const [source, setSource] = useState('');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [type, setType] = useState<Income['type']>('salary');
  const [recurring, setRecurring] = useState(false);
  const [frequency, setFrequency] = useState<Income['frequency']>('monthly');
  const [description, setDescription] = useState('');

  useEffect(() => {
    if (income) {
      setSource(income.source);
      setAmount(income.amount.toString());
      setDate(income.date);
      setType(income.type);
      setRecurring(income.recurring);
      setFrequency(income.frequency || 'monthly');
      setDescription(income.description || '');
    } else {
      setSource('');
      setAmount('');
      setDate(new Date().toISOString().split('T')[0]);
      setType('salary');
      setRecurring(false);
      setFrequency('monthly');
      setDescription('');
    }
  }, [income]);

  if (!isOpen) return null;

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
        <h2 className="text-2xl font-bold text-white mb-6">
          {income ? 'Edit Income' : 'Add New Income'}
        </h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-dark-text-secondary mb-2">Source Name *</label>
            <input 
              type="text" 
              value={source} 
              onChange={e => setSource(e.target.value)}
              className="w-full bg-gray-800 border-2 border-dark-border rounded-lg p-3 text-dark-text-primary focus:outline-none focus:ring-2 focus:ring-brand-primary" 
              required
              placeholder="e.g., Main Job, Freelance Project"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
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
          </div>

          <div>
            <label className="block text-sm font-medium text-dark-text-secondary mb-2">Type</label>
            <select 
              value={type} 
              onChange={e => setType(e.target.value as Income['type'])}
              className="w-full bg-gray-800 border-2 border-dark-border rounded-lg p-3 text-dark-text-primary focus:outline-none focus:ring-2 focus:ring-brand-primary"
            >
              {INCOME_TYPES.map(incomeType => (
                <option key={incomeType.value} value={incomeType.value}>
                  {incomeType.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="flex items-center gap-2 text-sm font-medium text-dark-text-secondary">
              <input 
                type="checkbox" 
                checked={recurring} 
                onChange={e => setRecurring(e.target.checked)}
                className="rounded border-dark-border bg-gray-800 text-brand-primary focus:ring-brand-primary"
              />
              Recurring Income
            </label>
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
            <label className="block text-sm font-medium text-dark-text-secondary mb-2">Description (Optional)</label>
            <textarea 
              value={description} 
              onChange={e => setDescription(e.target.value)}
              className="w-full bg-gray-800 border-2 border-dark-border rounded-lg p-3 text-dark-text-primary focus:outline-none focus:ring-2 focus:ring-brand-primary resize-none" 
              rows={3}
              placeholder="Additional notes about this income..."
            />
          </div>

          <div className="flex justify-end gap-4 pt-4">
            <button type="button" onClick={onClose} className="py-2 px-4 rounded-lg bg-dark-border text-white hover:bg-gray-600">
              Cancel
            </button>
            <button type="submit" className="py-2 px-4 rounded-lg bg-brand-primary text-white hover:bg-brand-secondary">
              {income ? 'Update Income' : 'Add Income'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default Income;
