
import React, { useState, useMemo } from 'react';
import { Expense } from '../types';
import { formatCurrency } from '../utils/currency';

interface TransactionsProps {
  expenses: Expense[];
  onAddExpenseClick: () => void;
  onEditExpense: (expense: Expense) => void;
  deleteExpense: (id: string) => void;
  accounts: any[];
  currency: string;
}

const Transactions: React.FC<TransactionsProps> = ({
  expenses,
  onAddExpenseClick,
  onEditExpense,
  deleteExpense,
  accounts,
  currency
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState<'all' | 'paid' | 'received'>('all');
  const [filterCategory, setFilterCategory] = useState<'all' | string>('all');
  const [filterAccount, setFilterAccount] = useState<'all' | string>('all');
  const [filterMonth, setFilterMonth] = useState<'all' | 'current' | string>('all');
  const [filterTypeCategory, setFilterTypeCategory] = useState<'all' | 'needs' | 'wants'>('all');

  // Get unique categories and accounts for filters
  const categories = useMemo(() => {
    const uniqueCategories = new Set(expenses.map(expense => expense.category));
    return ['all', ...Array.from(uniqueCategories).sort()];
  }, [expenses]);



  // Get available months for filtering
  const availableMonths = useMemo(() => {
    const months = new Set<string>();
    const now = new Date();
    const currentMonthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    
    expenses.forEach(expense => {
      const date = new Date(expense.date);
      const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      // Only add months that are not the current month (since we have "Current Month" option)
      if (monthKey !== currentMonthKey) {
        months.add(monthKey);
      }
    });
    
    // Sort months in descending order (newest first)
    return Array.from(months).sort().reverse();
  }, [expenses]);

  // Filter expenses based on all criteria
  const filteredExpenses = useMemo(() => {
    return expenses.filter(expense => {
      // Search term filter
      const matchesSearch = expense.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          expense.category.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          expense.accountName.toLowerCase().includes(searchTerm.toLowerCase());

      // Type filter
      const matchesType = filterType === 'all' || expense.type === filterType;

      // Category filter
      const matchesCategory = filterCategory === 'all' || expense.category === filterCategory;

      // Account filter
      const matchesAccount = filterAccount === 'all' || expense.accountName === filterAccount;

      // Month filter
      let matchesMonth = true;
      if (filterMonth === 'current') {
        const now = new Date();
        const expenseDate = new Date(expense.date);
        matchesMonth = expenseDate.getMonth() === now.getMonth() && 
                      expenseDate.getFullYear() === now.getFullYear();
      } else if (filterMonth !== 'all') {
        const expenseDate = new Date(expense.date);
        const expenseMonthKey = `${expenseDate.getFullYear()}-${String(expenseDate.getMonth() + 1).padStart(2, '0')}`;
        matchesMonth = expenseMonthKey === filterMonth;
      }

      // Type category filter (only applies to expenses)
      const matchesTypeCategory = filterTypeCategory === 'all' || 
        (expense.type === 'paid' ? expense.typeCategory === filterTypeCategory : true);

      return matchesSearch && matchesType && matchesCategory && matchesAccount && matchesMonth && matchesTypeCategory;
    });
  }, [expenses, searchTerm, filterType, filterCategory, filterAccount, filterMonth, filterTypeCategory]);

  // Calculate totals for filtered expenses
  const totalExpenses = useMemo(() => {
    return filteredExpenses
      .filter(expense => expense.type === 'paid')
      .reduce((sum, expense) => sum + expense.amount, 0);
  }, [filteredExpenses]);

  const totalIncome = useMemo(() => {
    return filteredExpenses
      .filter(expense => expense.type === 'received')
      .reduce((sum, expense) => sum + expense.amount, 0);
  }, [filteredExpenses]);

  const netAmount = totalIncome - totalExpenses;

  // Format month display
  const formatMonthDisplay = (monthKey: string) => {
    if (monthKey === 'all') return 'All Months';
    if (monthKey === 'current') return 'Current Month';
    const [year, month] = monthKey.split('-');
    const date = new Date(parseInt(year), parseInt(month) - 1);
    return date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  };

  // Get current month display
  const currentMonthDisplay = formatMonthDisplay(filterMonth);

  return (
    <div className="animate-fade-in space-y-4 lg:space-y-5 pb-safe">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3 sm:gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black text-white leading-tight">
            Transactions 💰
          </h1>
          <div className="flex flex-wrap items-center gap-2 text-sm text-dark-text-secondary mt-1">
            <span>{filteredExpenses.length} transaction{filteredExpenses.length !== 1 ? 's' : ''}</span>
            {(filterCategory !== 'all' || filterAccount !== 'all' || filterType !== 'all' || filterMonth !== 'all') && (
              <span className="text-brand-primary">• Filtered</span>
            )}
            {filterMonth !== 'all' && (
              <span className="text-brand-primary">• {currentMonthDisplay}</span>
            )}
          </div>
        </div>
        
        {/* Add Transaction Button */}
        <button 
          onClick={onAddExpenseClick} 
          className="bg-gradient-to-r from-brand-primary to-brand-secondary hover:from-brand-secondary hover:to-brand-primary text-white font-bold py-2.5 px-4 sm:px-5 rounded-xl transition-all duration-300 flex items-center justify-center gap-2 text-sm min-h-[44px] touch-manipulation shadow-lg hover:shadow-xl transform hover:scale-105 active:scale-95"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 flex-shrink-0" viewBox="0 0 20 20" fill="currentColor">
            <path fillRule="evenodd" d="M10 3a1 1 0 011 1v5h5a1 1 0 110 2h-5v5a1 1 0 11-2 0v-5H4a1 1 0 110-2h5V4a1 1 0 011-1z" clipRule="evenodd" />
          </svg>
          <span className="whitespace-nowrap">Add Transaction</span>
        </button>
      </div>

      {/* Summary Cards - Mobile Optimized */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
        <div className="bg-red-500/10 border border-red-500/20 rounded-lg p-2 sm:p-2.5 sm:p-3 shadow-md backdrop-blur-sm">
          <div className="flex items-center justify-between mb-1.5 sm:mb-2">
            <p className="text-xs font-semibold text-red-300 uppercase tracking-wide">Expenses</p>
            <div className="w-4 h-4 sm:w-5 sm:h-5 lg:w-6 lg:h-6 bg-red-500/20 rounded-md flex items-center justify-center flex-shrink-0">
              <svg className="w-2 h-2 sm:w-2.5 sm:h-2.5 lg:w-3 lg:h-3 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 17h8m0 0V9m0 8l-8-8-4 4-6-6" />
              </svg>
            </div>
          </div>
          <p className="text-sm sm:text-base lg:text-lg font-bold text-red-400">{formatCurrency(totalExpenses, currency)}</p>
        </div>
        
        <div className="bg-green-500/10 border border-green-500/20 rounded-lg p-2 sm:p-2.5 sm:p-3 shadow-md backdrop-blur-sm">
          <div className="flex items-center justify-between mb-1.5 sm:mb-2">
            <p className="text-xs font-semibold text-green-300 uppercase tracking-wide">Income</p>
            <div className="w-4 h-4 sm:w-5 sm:h-5 lg:w-6 lg:h-6 bg-green-500/20 rounded-md flex items-center justify-center flex-shrink-0">
              <svg className="w-2 h-2 sm:w-2.5 sm:h-2.5 lg:w-3 lg:h-3 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
              </svg>
            </div>
          </div>
          <p className="text-sm sm:text-base lg:text-lg font-bold text-green-400">{formatCurrency(totalIncome, currency)}</p>
        </div>
        
        <div className={`${netAmount >= 0 ? 'bg-green-500/10 border border-green-500/20' : 'bg-red-500/10 border border-red-500/20'} rounded-lg p-2 sm:p-2.5 sm:p-3 shadow-md backdrop-blur-sm`}>
          <div className="flex items-center justify-between mb-1.5 sm:mb-2">
            <p className={`text-xs font-semibold ${netAmount >= 0 ? 'text-green-300' : 'text-red-300'} uppercase tracking-wide`}>Net</p>
            <div className={`w-4 h-4 sm:w-5 sm:h-5 lg:w-6 lg:h-6 ${netAmount >= 0 ? 'bg-green-500/20' : 'bg-red-500/20'} rounded-md flex items-center justify-center flex-shrink-0`}>
              <svg className={`w-2 h-2 sm:w-2.5 sm:h-2.5 lg:w-3 lg:h-3 ${netAmount >= 0 ? 'text-green-400' : 'text-red-400'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                {netAmount >= 0 ? (
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
                ) : (
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 17h8m0 0V9m0 8l-8-8-4 4-6-6" />
                )}
              </svg>
            </div>
          </div>
          <p className={`text-sm sm:text-base lg:text-lg font-bold ${netAmount >= 0 ? 'text-green-400' : 'text-red-400'}`}>
            {netAmount >= 0 ? '+' : '-'}{formatCurrency(Math.abs(netAmount), currency)}
          </p>
        </div>
      </div>
      
      {/* Search and Filter Section - Mobile Optimized */}
      <div className="bg-dark-card/50 backdrop-blur-sm rounded-lg p-4 sm:p-5 shadow-lg border border-dark-border/50">
        <div className="space-y-2 sm:space-y-2.5 sm:space-y-3">
          {/* Search Input */}
          <div className="relative">
            <svg className="absolute left-2.5 sm:left-3 top-1/2 transform -translate-y-1/2 h-3.5 w-3.5 sm:h-4 sm:w-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <input
              type="text"
              placeholder="Search transactions..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-8 sm:pl-10 pr-3 py-2 sm:py-2.5 bg-gray-800/50 border border-gray-600/30 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-brand-primary text-xs sm:text-sm min-h-[40px] sm:min-h-[44px]"
            />
          </div>
          
          {/* Filters - Mobile Optimized */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-4">
            <select
              value={filterType}
              onChange={(e) => setFilterType(e.target.value as 'all' | 'paid' | 'received')}
              className="w-full px-2.5 sm:px-3 py-2 sm:py-2.5 bg-gray-800/50 border border-gray-600/30 rounded-lg text-white text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-brand-primary min-h-[40px] sm:min-h-[44px]"
            >
              <option value="all">All Types</option>
              <option value="paid">Expenses</option>
              <option value="received">Income</option>
            </select>

            <select
              value={filterCategory}
              onChange={(e) => setFilterCategory(e.target.value)}
              className="w-full px-2.5 sm:px-3 py-2 sm:py-2.5 bg-gray-800/50 border border-gray-600/30 rounded-lg text-white text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-brand-primary min-h-[40px] sm:min-h-[44px]"
            >
              <option value="all">All Categories</option>
              {categories.filter(cat => cat !== 'all').map(category => (
                <option key={category} value={category}>{category}</option>
              ))}
            </select>

            <select
              value={filterAccount}
              onChange={(e) => setFilterAccount(e.target.value)}
              className="w-full px-2.5 sm:px-3 py-2 sm:py-2.5 bg-gray-800/50 border border-gray-600/30 rounded-lg text-white text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-brand-primary min-h-[40px] sm:min-h-[44px]"
            >
              <option value="all">All Accounts</option>
              {accounts.map(account => (
                <option key={account.id} value={account.name}>{account.name}</option>
              ))}
            </select>

            <select
              value={filterMonth}
              onChange={(e) => setFilterMonth(e.target.value as 'all' | 'current' | string)}
              className="w-full px-2.5 sm:px-3 py-2 sm:py-2.5 bg-gray-800/50 border border-gray-600/30 rounded-lg text-white text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-brand-primary min-h-[40px] sm:min-h-[44px]"
            >
              <option value="all">All Months</option>
              <option value="current">Current Month</option>
              {availableMonths.map(month => (
                <option key={month} value={month}>{formatMonthDisplay(month)}</option>
              ))}
            </select>

            <select
              value={filterTypeCategory}
              onChange={(e) => setFilterTypeCategory(e.target.value as 'all' | 'needs' | 'wants')}
              className="w-full px-2.5 sm:px-3 py-2 sm:py-2.5 bg-gray-800/50 border border-gray-600/30 rounded-lg text-white text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-brand-primary min-h-[40px] sm:min-h-[44px]"
            >
              <option value="all">All Types</option>
              <option value="needs">🏠 Needs</option>
              <option value="wants">🛍️ Wants</option>
            </select>

            {(filterCategory !== 'all' || filterAccount !== 'all' || filterType !== 'all' || filterMonth !== 'all' || filterTypeCategory !== 'all') && (
              <button
                onClick={() => {
                  setFilterCategory('all');
                  setFilterAccount('all');
                  setFilterType('all');
                  setFilterMonth('all');
                  setFilterTypeCategory('all');
                }}
                className="w-full px-2.5 sm:px-3 py-2 sm:py-2.5 bg-gray-600/50 hover:bg-gray-500/50 text-white text-xs sm:text-sm rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-brand-primary min-h-[40px] sm:min-h-[44px] touch-manipulation"
              >
                Clear Filters
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Transactions List - Mobile Optimized */}
      <div className="bg-dark-card/50 backdrop-blur-sm rounded-lg overflow-hidden shadow-lg border border-dark-border/50">
        <div className="max-h-[60vh] overflow-y-auto custom-scrollbar">
          {filteredExpenses.length > 0 ? (
            <div className="space-y-1">
              {filteredExpenses.map((expense, index) => (
                <div key={expense.id} className={`flex flex-col sm:flex-row sm:items-center justify-between p-2 sm:p-2.5 sm:p-3 hover:bg-gray-800/30 transition-colors border-l-2 ${expense.type === 'received' ? 'border-green-500' : 'border-red-500'} animate-fade-in`} style={{animationDelay: `${index * 30}ms`}}>
                  <div className="flex-1 min-w-0 mb-1.5 sm:mb-2 sm:mb-0">
                    <div className="flex items-center gap-1.5 sm:gap-2 mb-1 sm:mb-1.5 sm:mb-1">
                      <p className="font-medium text-white text-xs sm:text-sm truncate">{expense.description}</p>
                      <span className={`px-1.5 sm:px-2 py-0.5 rounded-full text-xs font-medium flex-shrink-0 ${expense.type === 'received' ? 'bg-green-500/20 text-green-300' : 'bg-red-500/20 text-red-300'}`}>
                        {expense.type === 'received' ? 'Income' : 'Expense'}
                      </span>
                      {expense.type === 'paid' && expense.typeCategory && (
                        <span className={`px-1.5 sm:px-2 py-0.5 rounded-full text-xs font-medium flex-shrink-0 ${
                          expense.typeCategory === 'needs' 
                            ? 'bg-blue-500/20 text-blue-300' 
                            : 'bg-purple-500/20 text-purple-300'
                        }`}>
                          {expense.typeCategory === 'needs' ? '🏠 Needs' : '🛍️ Wants'}
                        </span>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-1 sm:gap-1.5 sm:gap-2 text-xs text-gray-400">
                      <span className="truncate">{expense.category}</span>
                      <span className="hidden sm:inline">•</span>
                      <span className="truncate">{expense.accountName}</span>
                      <span className="hidden sm:inline">•</span>
                      <span className="truncate">{new Date(expense.date).toLocaleDateString()}</span>
                    </div>
                  </div>
                  <div className="flex items-center justify-between sm:justify-end gap-1.5 sm:gap-2 sm:gap-3">
                    <div className="text-left sm:text-right">
                      <p className={`font-bold text-xs sm:text-sm ${expense.type === 'received' ? 'text-green-400' : 'text-red-400'}`}>
                        {expense.type === 'received' ? '+' : '-'}{formatCurrency(expense.amount, currency)}
                      </p>
                    </div>
                    <div className="flex gap-1">
                      <button 
                        onClick={() => onEditExpense(expense)}
                        className="p-1 sm:p-1.5 sm:p-2 text-gray-400 hover:text-blue-400 hover:bg-blue-500/10 rounded transition-colors touch-manipulation min-h-[28px] min-w-[28px] sm:min-h-[32px] sm:min-w-[32px] flex items-center justify-center"
                        title="Edit transaction"
                      >
                        <svg className="w-3 h-3 sm:w-3.5 sm:h-3.5 lg:w-4 lg:h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                        </svg>
                      </button>
                      <button 
                        onClick={() => deleteExpense(expense.id)}
                        className="p-1 sm:p-1.5 sm:p-2 text-gray-400 hover:text-red-400 hover:bg-red-500/10 rounded transition-colors touch-manipulation min-h-[28px] min-w-[28px] sm:min-h-[32px] sm:min-w-[32px] flex items-center justify-center"
                        title="Delete transaction"
                      >
                        <svg className="w-3 h-3 sm:w-3.5 sm:h-3.5 lg:w-4 lg:h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 sm:py-12 px-4">
              <div className="w-10 h-10 sm:w-12 sm:h-12 lg:w-16 lg:h-16 bg-gray-700/50 rounded-full flex items-center justify-center mx-auto mb-2 sm:mb-3 lg:mb-4">
                <svg className="w-5 h-5 sm:w-6 sm:h-6 lg:w-8 lg:h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M9 5H7a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
                </svg>
              </div>
              <p className="text-gray-400 text-xs sm:text-sm lg:text-base mb-1.5 sm:mb-2">No transactions found</p>
              <p className="text-gray-500 text-xs sm:text-sm">Add your first transaction to get started</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Transactions;
