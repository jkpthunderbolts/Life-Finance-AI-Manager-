
import React from 'react';
import { Expense } from '../types';

const Transactions: React.FC<{
    expenses: Expense[],
    deleteExpense: (id: string) => void,
    onAddExpenseClick: () => void
}> = ({ expenses, deleteExpense, onAddExpenseClick }) => {
    
    const sortedExpenses = [...expenses].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    return (
    <div className="animate-fade-in">
      <div className="flex justify-between items-center mb-8">
        <h2 className="text-4xl font-extrabold text-white">Transaction History</h2>
         <button onClick={onAddExpenseClick} className="bg-brand-primary hover:bg-brand-secondary text-white font-bold py-2 px-4 rounded-lg transition-colors flex items-center gap-2">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M10 3a1 1 0 011 1v5h5a1 1 0 110 2h-5v5a1 1 0 11-2 0v-5H4a1 1 0 110-2h5V4a1 1 0 011-1z" clipRule="evenodd" /></svg>
            Add New Transaction
        </button>
      </div>

      <div className="bg-dark-card rounded-xl p-6 shadow-lg">
        <div className="space-y-3 max-h-[70vh] overflow-y-auto pr-2">
            {sortedExpenses.length > 0 ? sortedExpenses.map(expense => (
                <div key={expense.id} className="flex justify-between items-center bg-gray-800 p-3 rounded-lg group">
                    <div>
                        <p className="font-semibold text-dark-text-primary">{expense.description}</p>
                        <p className="text-sm text-dark-text-secondary">{expense.category} on <span className="font-medium text-gray-400">{new Date(expense.date).toLocaleDateString()}</span></p>
                    </div>
                    <div className="flex items-center gap-4">
                        <div className="text-right">
                            <p className="text-lg font-bold text-brand-light">₹{expense.amount.toFixed(2)}</p>
                            <p className="text-xs text-dark-text-secondary">{expense.accountName}</p>
                        </div>
                        <button onClick={() => deleteExpense(expense.id)} className="text-gray-500 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity">
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm4 0a1 1 0 012 0v6a1 1 0 11-2 0V8z" clipRule="evenodd" /></svg>
                        </button>
                    </div>
                </div>
            )) : <p className="text-dark-text-secondary text-center py-10">No transactions yet. Click 'Add New Transaction' to start.</p>}
        </div>
      </div>
    </div>
  );
};

export default Transactions;
