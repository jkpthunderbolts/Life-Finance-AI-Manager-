
import React, { useState, useEffect } from 'react';
import { Expense, Account, ExpenseCategory, EXPENSE_CATEGORIES } from '../types';

const ExpenseModal: React.FC<{
    isOpen: boolean,
    onClose: () => void,
    onAddExpense: (expense: Omit<Expense, 'id' | 'accountName'>) => void,
    accounts: Account[]
}> = ({isOpen, onClose, onAddExpense, accounts}) => {
    const [description, setDescription] = useState('');
    const [category, setCategory] = useState<ExpenseCategory>(EXPENSE_CATEGORIES[0]);
    const [amount, setAmount] = useState('');
    const [accountId, setAccountId] = useState<string>(accounts[0]?.id || '');
    const [date, setDate] = useState(new Date().toISOString().split('T')[0]);

    useEffect(() => {
        if (accounts.length > 0 && !accountId) {
            setAccountId(accounts[0].id);
        }
    }, [accounts, accountId]);

    if (!isOpen) return null;
    
    const resetForm = () => {
        setDescription('');
        setCategory(EXPENSE_CATEGORIES[0]);
        setAmount('');
        setDate(new Date().toISOString().split('T')[0]);
        if(accounts.length > 0) {
            setAccountId(accounts[0].id);
        }
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if(!description || !category || !amount || parseFloat(amount) <= 0 || !accountId || !date) {
            alert("Please fill all fields and select an account.");
            return;
        }
        onAddExpense({
            description,
            category,
            amount: parseFloat(amount),
            accountId,
            date,
        });
        resetForm();
        onClose();
    };

    return (
        <div className="fixed inset-0 bg-black bg-opacity-70 z-50 flex justify-center items-center" onClick={onClose}>
            <div className="bg-dark-card rounded-lg p-8 w-full max-w-md shadow-2xl" onClick={e => e.stopPropagation()}>
                <h2 className="text-2xl font-bold text-white mb-6">Add New Expense</h2>
                <form onSubmit={handleSubmit} className="space-y-4">
                     <input type="text" placeholder="Description (e.g., Coffee with friends)" value={description} onChange={e => setDescription(e.target.value)} className="w-full bg-gray-800 border-2 border-dark-border rounded-lg p-3 text-dark-text-primary focus:outline-none focus:ring-2 focus:ring-brand-primary" required/>
                     <div className="grid grid-cols-2 gap-4">
                         <select value={category} onChange={e => setCategory(e.target.value as ExpenseCategory)} className="w-full bg-gray-800 border-2 border-dark-border rounded-lg p-3 text-dark-text-primary focus:outline-none focus:ring-2 focus:ring-brand-primary">
                            {EXPENSE_CATEGORIES.map(cat => <option key={cat} value={cat}>{cat}</option>)}
                         </select>
                         <input type="number" placeholder="Amount" value={amount} onChange={e => setAmount(e.target.value)} className="w-full bg-gray-800 border-2 border-dark-border rounded-lg p-3 text-dark-text-primary focus:outline-none focus:ring-2 focus:ring-brand-primary" required min="0.01" step="0.01"/>
                     </div>
                     <div className="grid grid-cols-2 gap-4">
                        <select value={accountId} onChange={e => setAccountId(e.target.value)} className="w-full bg-gray-800 border-2 border-dark-border rounded-lg p-3 text-dark-text-primary focus:outline-none focus:ring-2 focus:ring-brand-primary" required>
                            <option value="" disabled>Select an Account</option>
                            {accounts.map(acc => <option key={acc.id} value={acc.id}>{acc.name}</option>)}
                        </select>
                        <input type="date" value={date} onChange={e => setDate(e.target.value)} className="w-full bg-gray-800 border-2 border-dark-border rounded-lg p-3 text-dark-text-primary focus:outline-none focus:ring-2 focus:ring-brand-primary" required/>
                     </div>
                     
                     <div className="flex justify-end gap-4 pt-4">
                        <button type="button" onClick={onClose} className="py-2 px-4 rounded-lg bg-dark-border text-white hover:bg-gray-600">Cancel</button>
                        <button type="submit" className="py-2 px-4 rounded-lg bg-brand-primary text-white hover:bg-brand-secondary">Add Expense</button>
                     </div>
                </form>
            </div>
        </div>
    );
};

export default ExpenseModal;
