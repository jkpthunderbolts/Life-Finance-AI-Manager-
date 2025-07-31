
import React, { useState } from 'react';
import { Expense, Account } from '../types';
import { formatCurrency } from '../utils/currency';

const Transactions: React.FC<{
    expenses: Expense[],
    deleteExpense: (id: string) => void,
    onAddExpenseClick: () => void,
    onEditExpense: (expense: Expense) => void,
    currency: string,
    accounts: Account[]
}> = ({ expenses, deleteExpense, onAddExpenseClick, onEditExpense, currency, accounts }) => {
    
    const [filterCategory, setFilterCategory] = useState<string>('all');
    const [filterAccount, setFilterAccount] = useState<string>('all');
    const [filterType, setFilterType] = useState<string>('all');
    const [searchTerm, setSearchTerm] = useState<string>('');
    
    const sortedExpenses = [...expenses].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    
    // Get unique categories for filter
    const categories = ['all', ...new Set(expenses.map(expense => expense.category))];
    
    // Filter expenses based on category, account, type and search term
    const filteredExpenses = sortedExpenses.filter(expense => {
        const matchesCategory = filterCategory === 'all' || expense.category === filterCategory;
        const matchesAccount = filterAccount === 'all' || expense.accountId === filterAccount;
        const matchesType = filterType === 'all' || expense.type === filterType;
        const matchesSearch = expense.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
                            expense.category.toLowerCase().includes(searchTerm.toLowerCase());
        return matchesCategory && matchesAccount && matchesType && matchesSearch;
    });
    
    // Calculate total for filtered expenses (paid) and income (received)
    const totalExpenses = filteredExpenses.filter(t => t.type === 'paid').reduce((sum, expense) => sum + expense.amount, 0);
    const totalIncome = filteredExpenses.filter(t => t.type === 'received').reduce((sum, expense) => sum + expense.amount, 0);
    const netAmount = totalIncome - totalExpenses;

    return (
    <div className="animate-fade-in space-y-4 pb-safe">
      {/* Header Section - More Compact */}
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-white">Transactions</h2>
          <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm text-gray-400">
            <span>{filteredExpenses.length} transaction{filteredExpenses.length !== 1 ? 's' : ''}</span>
            {(filterCategory !== 'all' || filterAccount !== 'all' || filterType !== 'all') && (
              <span className="text-brand-light">• Filtered</span>
            )}
          </div>
        </div>
        <button 
          onClick={onAddExpenseClick} 
          className="bg-brand-primary hover:bg-brand-secondary text-white font-medium py-2 px-4 rounded-lg transition-all flex items-center gap-2 text-sm"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
          </svg>
          <span className="hidden sm:inline">Add Transaction</span>
          <span className="sm:hidden">Add</span>
        </button>
      </div>

      {/* Summary Cards - More Compact */}
      {filteredExpenses.length > 0 && (
        <div className="grid grid-cols-3 gap-2 sm:gap-4">
          <div className="bg-red-500/10 border border-red-500/20 rounded-lg p-3">
            <p className="text-xs text-red-300 mb-1">Expenses</p>
            <p className="text-sm sm:text-base font-bold text-red-400">{formatCurrency(totalExpenses, currency)}</p>
          </div>
          <div className="bg-green-500/10 border border-green-500/20 rounded-lg p-3">
            <p className="text-xs text-green-300 mb-1">Income</p>
            <p className="text-sm sm:text-base font-bold text-green-400">{formatCurrency(totalIncome, currency)}</p>
          </div>
          <div className={`${netAmount >= 0 ? 'bg-blue-500/10 border-blue-500/20' : 'bg-orange-500/10 border-orange-500/20'} rounded-lg p-3`}>
            <p className="text-xs text-gray-300 mb-1">Net</p>
            <p className={`text-sm sm:text-base font-bold ${netAmount >= 0 ? 'text-blue-400' : 'text-orange-400'}`}>
              {formatCurrency(netAmount, currency)}
            </p>
          </div>
        </div>
      )}
      
      {/* Search and Filter Section - More Compact */}
      <div className="bg-dark-card/50 rounded-lg p-3 sm:p-4">
        <div className="space-y-3">
          {/* Search Input */}
          <div className="relative">
            <svg className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <input
              type="text"
              placeholder="Search transactions..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-3 py-2 bg-gray-800/50 border border-gray-600/30 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-1 focus:ring-brand-primary text-sm"
            />
          </div>
          
          {/* Filters - Horizontal on larger screens */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <select
              value={filterType}
              onChange={(e) => setFilterType(e.target.value)}
              className="px-3 py-2 bg-gray-800/50 border border-gray-600/30 rounded-lg text-white text-xs sm:text-sm"
            >
              <option value="all">All Types</option>
              <option value="paid">Expenses</option>
              <option value="received">Income</option>
            </select>

            <select
              value={filterCategory}
              onChange={(e) => setFilterCategory(e.target.value)}
              className="px-3 py-2 bg-gray-800/50 border border-gray-600/30 rounded-lg text-white text-xs sm:text-sm"
            >
              <option value="all">All Categories</option>
              {categories.filter(cat => cat !== 'all').map(category => (
                <option key={category} value={category}>{category}</option>
              ))}
            </select>

            <select
              value={filterAccount}
              onChange={(e) => setFilterAccount(e.target.value)}
              className="px-3 py-2 bg-gray-800/50 border border-gray-600/30 rounded-lg text-white text-xs sm:text-sm col-span-2 sm:col-span-1"
            >
              <option value="all">All Accounts</option>
              {accounts.map(account => (
                <option key={account.id} value={account.id}>{account.name}</option>
              ))}
            </select>

            {(filterCategory !== 'all' || filterAccount !== 'all' || filterType !== 'all') && (
              <button
                onClick={() => {
                  setFilterCategory('all');
                  setFilterAccount('all');
                  setFilterType('all');
                }}
                className="px-3 py-2 bg-gray-600/50 hover:bg-gray-500/50 text-white text-xs sm:text-sm rounded-lg transition-colors"
              >
                Clear
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Transactions List - More Compact */}
      <div className="bg-dark-card/50 rounded-lg overflow-hidden">
        <div className="max-h-[60vh] overflow-y-auto custom-scrollbar">
          {filteredExpenses.length > 0 ? (
            <div className="space-y-1">
              {filteredExpenses.map((expense, index) => (
                <div key={expense.id} className={`flex items-center justify-between p-3 hover:bg-gray-800/30 transition-colors border-l-2 ${expense.type === 'received' ? 'border-green-500' : 'border-red-500'} animate-fade-in`} style={{animationDelay: `${index * 30}ms`}}>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <p className="font-medium text-white text-sm truncate">{expense.description}</p>
                      <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${expense.type === 'received' ? 'bg-green-500/20 text-green-300' : 'bg-red-500/20 text-red-300'}`}>
                        {expense.type === 'received' ? 'Income' : 'Expense'}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-gray-400">
                      <span>{expense.category}</span>
                      <span>•</span>
                      <span>{expense.accountName}</span>
                      <span>•</span>
                      <span>{new Date(expense.date).toLocaleDateString()}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 ml-3">
                    <div className="text-right">
                      <p className={`font-bold text-sm ${expense.type === 'received' ? 'text-green-400' : 'text-red-400'}`}>
                        {expense.type === 'received' ? '+' : '-'}{formatCurrency(expense.amount, currency)}
                      </p>
                    </div>
                    <div className="flex gap-1">
                      <button 
                        onClick={() => onEditExpense(expense)}
                        className="p-1.5 text-gray-400 hover:text-blue-400 hover:bg-blue-500/10 rounded transition-colors"
                        title="Edit transaction"
                      >
                        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                        </svg>
                      </button>
                      <button 
                        onClick={() => deleteExpense(expense.id)}
                        className="p-1.5 text-gray-400 hover:text-red-400 hover:bg-red-500/10 rounded transition-colors"
                        title="Delete transaction"
                      >
                        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-12 px-4">
              <div className="w-12 h-12 bg-gray-700/50 rounded-full flex items-center justify-center mx-auto mb-3">
                <svg className="w-6 h-6 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M9 5H7a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
                </svg>
              </div>
              <p className="text-gray-400 text-sm mb-2">No transactions found</p>
              <p className="text-gray-500 text-xs">Add your first transaction to get started</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Transactions;
