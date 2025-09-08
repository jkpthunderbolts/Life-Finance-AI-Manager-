
import React, { useState, useEffect } from 'react';
import { Expense, Account, ExpenseCategory, EXPENSE_CATEGORIES } from '../types';
import { formatCurrency, getCurrencySymbol } from '../utils/currency';

const ExpenseModal: React.FC<{
    isOpen: boolean,
    onClose: () => void,
    onAddExpense: (expense: Omit<Expense, 'id' | 'accountName'>) => void,
    onUpdateExpense?: (id: string, expense: Omit<Expense, 'id' | 'accountName'>) => void,
    accounts: Account[],
    editingExpense?: Expense | null,
    currency?: string
}> = ({isOpen, onClose, onAddExpense, onUpdateExpense, accounts, editingExpense, currency = 'INR'}) => {
    const [description, setDescription] = useState('');
    const [category, setCategory] = useState<ExpenseCategory>(EXPENSE_CATEGORIES[0]);
    const [amount, setAmount] = useState('');
    const [accountId, setAccountId] = useState<string>(() => {
        if (accounts.length > 0) {
            const defaultAccount = accounts.find(acc => acc.isDefault);
            return defaultAccount ? defaultAccount.id : accounts[0].id;
        }
        return '';
    });
    const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
    const [type, setType] = useState<'paid' | 'received'>('paid');
    const [typeCategory, setTypeCategory] = useState<'needs' | 'wants'>('needs');

    const resetForm = () => {
        setDescription('');
        setCategory(EXPENSE_CATEGORIES[0]);
        setAmount('');
        setDate(new Date().toISOString().split('T')[0]);
        setType('paid');
        setTypeCategory('needs');
        if(accounts.length > 0) {
            // Find default account first, otherwise use first account
            const defaultAccount = accounts.find(acc => acc.isDefault);
            setAccountId(defaultAccount ? defaultAccount.id : accounts[0].id);
        }
    };

    useEffect(() => {
        if (accounts.length > 0 && !accountId) {
            // Find default account first, otherwise use first account
            const defaultAccount = accounts.find(acc => acc.isDefault);
            setAccountId(defaultAccount ? defaultAccount.id : accounts[0].id);
        }
    }, [accounts, accountId]);

    // Populate form when editing
    useEffect(() => {
        if (editingExpense) {
            setDescription(editingExpense.description);
            setCategory(editingExpense.category);
            setAmount(editingExpense.amount.toString());
            setAccountId(editingExpense.accountId);
            setDate(editingExpense.date);
            setType(editingExpense.type);
            setTypeCategory(editingExpense.typeCategory || 'needs'); // Default to 'needs' if not set
        } else {
            resetForm();
        }
    }, [editingExpense]);

    if (!isOpen) return null;

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if(!description || !category || !amount || parseFloat(amount) <= 0 || !accountId || !date) {
            alert("Please fill all fields and select an account.");
            return;
        }

        const expenseData = {
            description,
            category,
            amount: parseFloat(amount),
            accountId,
            date,
            type,
            typeCategory,
        };

        if (editingExpense && onUpdateExpense) {
            onUpdateExpense(editingExpense.id, expenseData);
        } else {
            onAddExpense(expenseData);
        }
        
        resetForm();
        onClose();
    };

    return (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center z-50 p-0 sm:p-4" onClick={onClose}>
            <div className="bg-dark-card w-full sm:max-w-md sm:w-full rounded-t-3xl sm:rounded-2xl shadow-2xl border-t border-dark-border sm:border max-h-screen overflow-y-auto" onClick={e => e.stopPropagation()}>
                {/* Modal Header */}
                <div className="sticky top-0 bg-dark-card/95 backdrop-blur-sm border-b border-dark-border px-4 py-3 sm:px-6 sm:py-4">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-3">
                            <div className="p-2 bg-brand-primary/10 rounded-xl">
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-brand-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1" />
                                </svg>
                            </div>
                            <h2 className="text-lg sm:text-xl font-bold text-white">
                                {editingExpense ? 'Edit Transaction' : 'Add Transaction'}
                            </h2>
                        </div>
                        <button 
                            onClick={onClose}
                            className="p-2 hover:bg-dark-border rounded-xl transition-all duration-200 touch-manipulation"
                            aria-label="Close modal"
                        >
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-dark-text-secondary hover:text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                            </svg>
                        </button>
                    </div>
                </div>

                {/* Modal Content */}
                <form onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-4">
                    {/* Transaction Type */}
                    <div className="space-y-2">
                        <label className="block text-xs font-semibold text-dark-text-primary uppercase tracking-wide">
                            Transaction Type *
                        </label>
                        <div className="grid grid-cols-2 gap-2">
                            <button
                                type="button"
                                onClick={() => setType('paid')}
                                className={`p-3 rounded-lg text-sm font-medium transition-all duration-200 ${
                                    type === 'paid'
                                        ? 'bg-red-500/20 text-red-400 border-2 border-red-500/50'
                                        : 'bg-dark-bg/50 text-dark-text-secondary border-2 border-dark-border hover:border-red-500/30'
                                }`}
                            >
                                💸 Expense (Paid)
                            </button>
                            <button
                                type="button"
                                onClick={() => setType('received')}
                                className={`p-3 rounded-lg text-sm font-medium transition-all duration-200 ${
                                    type === 'received'
                                        ? 'bg-green-500/20 text-green-400 border-2 border-green-500/50'
                                        : 'bg-dark-bg/50 text-dark-text-secondary border-2 border-dark-border hover:border-green-500/30'
                                }`}
                            >
                                💰 Income (Received)
                            </button>
                        </div>
                    </div>

                    {/* Type Category - Only show for expenses */}
                    {type === 'paid' && (
                        <div className="space-y-2">
                            <label className="block text-xs font-semibold text-dark-text-primary uppercase tracking-wide">
                                Type Category *
                            </label>
                            <div className="grid grid-cols-2 gap-2">
                                <button
                                    type="button"
                                    onClick={() => setTypeCategory('needs')}
                                    className={`p-3 rounded-lg text-sm font-medium transition-all duration-200 ${
                                        typeCategory === 'needs'
                                            ? 'bg-blue-500/20 text-blue-400 border-2 border-blue-500/50'
                                            : 'bg-dark-bg/50 text-dark-text-secondary border-2 border-dark-border hover:border-blue-500/30'
                                    }`}
                                >
                                    🏠 Needs
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setTypeCategory('wants')}
                                    className={`p-3 rounded-lg text-sm font-medium transition-all duration-200 ${
                                        typeCategory === 'wants'
                                            ? 'bg-purple-500/20 text-purple-400 border-2 border-purple-500/50'
                                            : 'bg-dark-bg/50 text-dark-text-secondary border-2 border-dark-border hover:border-purple-500/30'
                                    }`}
                                >
                                    🛍️ Wants
                                </button>
                            </div>
                        </div>
                    )}

                    {/* Description Field */}
                    <div className="space-y-2">
                        <label className="block text-xs font-semibold text-dark-text-primary uppercase tracking-wide">
                            Description *
                        </label>
                        <input 
                            type="text" 
                            placeholder={type === 'paid' ? "e.g., Coffee at Starbucks" : "e.g., Salary from XYZ Corp"} 
                            value={description} 
                            onChange={e => setDescription(e.target.value)} 
                            className="w-full bg-dark-bg/50 border-2 border-dark-border rounded-lg p-3 text-white placeholder-dark-text-secondary focus:outline-none focus:ring-2 focus:ring-brand-primary focus:border-brand-primary transition-all text-sm min-h-[44px]" 
                            required
                        />
                    </div>
                     
                    {/* Category and Amount */}
                    <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-2">
                            <label className="block text-xs font-semibold text-dark-text-primary uppercase tracking-wide">
                                Category *
                            </label>
                            <select 
                                value={category} 
                                onChange={e => setCategory(e.target.value as ExpenseCategory)} 
                                className="w-full bg-dark-bg/50 border-2 border-dark-border rounded-lg p-3 text-white focus:outline-none focus:ring-2 focus:ring-brand-primary focus:border-brand-primary transition-all text-sm min-h-[44px] appearance-none cursor-pointer"
                            >
                                {EXPENSE_CATEGORIES.map(cat => (
                                    <option key={cat} value={cat} className="bg-dark-card text-white">
                                        {cat}
                                    </option>
                                ))}
                            </select>
                        </div>
                        <div className="space-y-2">
                            <label className="block text-xs font-semibold text-dark-text-primary uppercase tracking-wide">
                                Amount *
                            </label>
                            <div className="relative">
                                <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-dark-text-secondary text-sm font-semibold">
                                    {getCurrencySymbol(currency)}
                                </span>
                                <input 
                                    type="number" 
                                    placeholder="0.00" 
                                    value={amount} 
                                    onChange={e => setAmount(e.target.value)} 
                                    className="w-full bg-dark-bg/50 border-2 border-dark-border rounded-lg p-3 pl-7 text-white placeholder-dark-text-secondary focus:outline-none focus:ring-2 focus:ring-brand-primary focus:border-brand-primary transition-all text-sm min-h-[44px]" 
                                    required 
                                    min="0.01" 
                                    step="0.01"
                                />
                            </div>
                        </div>
                    </div>
                     
                    {/* Account and Date */}
                    <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-2">
                            <label className="block text-xs font-semibold text-dark-text-primary uppercase tracking-wide">
                                Account *
                            </label>
                            <select 
                                value={accountId} 
                                onChange={e => setAccountId(e.target.value)} 
                                className="w-full bg-dark-bg/50 border-2 border-dark-border rounded-lg p-3 text-white focus:outline-none focus:ring-2 focus:ring-brand-primary focus:border-brand-primary transition-all text-sm min-h-[44px] appearance-none cursor-pointer" 
                                required
                            >
                                {accounts.length === 0 ? (
                                    <option value="" disabled>No accounts available</option>
                                ) : (
                                    accounts.map(acc => (
                                        <option key={acc.id} value={acc.id} className="bg-dark-card text-white">
                                            {acc.name} ({formatCurrency(acc.balance, currency)})
                                        </option>
                                    ))
                                )}
                            </select>
                        </div>
                        <div className="space-y-2">
                            <label className="block text-xs font-semibold text-dark-text-primary uppercase tracking-wide">
                                Date *
                            </label>
                            <input 
                                type="date" 
                                value={date} 
                                onChange={e => setDate(e.target.value)} 
                                className="w-full bg-dark-bg/50 border-2 border-dark-border rounded-lg p-3 text-white focus:outline-none focus:ring-2 focus:ring-brand-primary focus:border-brand-primary transition-all text-sm min-h-[44px]" 
                                required
                            />
                        </div>
                    </div>
                     
                    {/* Action Buttons */}
                    <div className="flex gap-3 pt-4">
                        <button 
                            type="button" 
                            onClick={onClose} 
                            className="flex-1 px-4 py-3 bg-dark-border hover:bg-dark-border/70 text-white font-semibold rounded-lg transition-all duration-200 min-h-[44px] touch-manipulation text-sm"
                        >
                            Cancel
                        </button>
                        <button 
                            type="submit" 
                            className="flex-1 px-4 py-3 bg-gradient-to-r from-brand-primary to-brand-secondary hover:from-brand-secondary hover:to-brand-primary text-white font-bold rounded-lg transition-all duration-300 min-h-[44px] touch-manipulation shadow-lg hover:shadow-xl transform hover:scale-105 text-sm"
                        >
                            {editingExpense ? 'Update' : 'Add'} Transaction
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default ExpenseModal;
