
import React, { useState, useMemo } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { User } from 'firebase/auth';
import { Account, Expense } from '../types';
import { formatCurrency } from '../utils/currency';

const COLORS = ['#6366F1', '#818CF8', '#A5B4FC', '#C7D2FE', '#E0E7FF', '#4F46E5', '#7C3AED', '#10B981', '#F59E0B', '#EF4444'];

interface AnalysisProps {
  user: User;
  expenses: Expense[];
  accounts: Account[];
  currency: string;
}

const Analysis: React.FC<AnalysisProps> = ({ expenses, accounts, currency }) => {
  const [selectedAccount, setSelectedAccount] = useState<string>('all');
  const [timeRange, setTimeRange] = useState<'week' | 'month' | 'year' | 'all'>('month');

  // Filter expenses based on selected account and time range
  const filteredExpenses = useMemo(() => {
    let filtered = expenses;
    
    // Filter by account
    if (selectedAccount !== 'all') {
      filtered = filtered.filter(expense => expense.accountId === selectedAccount);
    }
    
    // Filter by time range
    const now = new Date();
    const startDate = new Date();
    
    switch (timeRange) {
      case 'week':
        startDate.setDate(now.getDate() - 7);
        break;
      case 'month':
        startDate.setMonth(now.getMonth() - 1);
        break;
      case 'year':
        startDate.setFullYear(now.getFullYear() - 1);
        break;
      case 'all':
        return filtered;
    }
    
    return filtered.filter(expense => new Date(expense.date) >= startDate);
  }, [expenses, selectedAccount, timeRange]);

  // Separate income and expenses based on transaction type
  const income = useMemo(() => {
    return filteredExpenses.filter(expense => expense.type === 'received');
  }, [filteredExpenses]);

  const spending = useMemo(() => {
    return filteredExpenses.filter(expense => expense.type === 'paid');
  }, [filteredExpenses]);

  // Calculate totals
  const totalIncome = useMemo(() => {
    return income.reduce((sum, transaction) => sum + transaction.amount, 0);
  }, [income]);

  const totalExpenses = useMemo(() => {
    return spending.reduce((sum, transaction) => sum + transaction.amount, 0);
  }, [spending]);

  const netSavings = totalIncome - totalExpenses;

  // Category breakdown for spending
  const expenseChartData = useMemo(() => {
    const categoryTotals = spending.reduce((acc, expense) => {
      acc[expense.category] = (acc[expense.category] || 0) + expense.amount;
      return acc;
    }, {} as Record<string, number>);
    
    return Object.entries(categoryTotals)
      .map(([name, amount]) => ({ name, amount }))
      .sort((a, b) => b.amount - a.amount);
  }, [spending]);

  // Income breakdown by category
  const incomeChartData = useMemo(() => {
    const categoryTotals = income.reduce((acc, transaction) => {
      acc[transaction.category] = (acc[transaction.category] || 0) + transaction.amount;
      return acc;
    }, {} as Record<string, number>);
    
    return Object.entries(categoryTotals)
      .map(([name, amount]) => ({ name, amount }))
      .sort((a, b) => b.amount - a.amount);
  }, [income]);

  const renderAnalysis = () => (
    <div className="space-y-3 sm:space-y-4 animate-slide-up">
      {/* Filters */}
      <div className="bg-dark-card/40 rounded-lg p-3 shadow-md">
        <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3">
          <h3 className="text-sm font-semibold text-white">Filters</h3>
          <div className="flex flex-col sm:flex-row gap-2 flex-1">
            <div className="flex-1">
              <label className="block text-xs text-dark-text-secondary mb-1">Account</label>
              <select
                value={selectedAccount}
                onChange={(e) => setSelectedAccount(e.target.value)}
                className="w-full bg-dark-bg/50 border border-dark-border rounded-lg p-2 text-white text-xs focus:outline-none focus:ring-2 focus:ring-brand-primary focus:border-brand-primary transition-all min-h-[32px]"
              >
                <option value="all">All Accounts</option>
                {accounts.map(account => (
                  <option key={account.id} value={account.id}>{account.name}</option>
                ))}
              </select>
            </div>
            <div className="flex-1">
              <label className="block text-xs text-dark-text-secondary mb-1">Time Range</label>
              <select
                value={timeRange}
                onChange={(e) => setTimeRange(e.target.value as 'week' | 'month' | 'year' | 'all')}
                className="w-full bg-dark-bg/50 border border-dark-border rounded-lg p-2 text-white text-xs focus:outline-none focus:ring-2 focus:ring-brand-primary focus:border-brand-primary transition-all min-h-[32px]"
              >
                <option value="week">Last 7 Days</option>
                <option value="month">Last 30 Days</option>
                <option value="year">Last Year</option>
                <option value="all">All Time</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 sm:gap-3">
        <div className="bg-gradient-to-br from-green-500/20 to-green-600/10 border border-green-500/20 rounded-lg p-3 shadow-md backdrop-blur-sm">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-xs font-semibold text-green-100 uppercase tracking-wide">Total Income</h3>
            <div className="w-6 h-6 bg-green-500/20 rounded-md flex items-center justify-center">
              <svg className="w-3 h-3 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
              </svg>
            </div>
          </div>
          <p className="text-lg sm:text-xl font-bold text-white">{formatCurrency(totalIncome, currency)}</p>
          <p className="text-xs text-green-200/70 mt-0.5">{timeRange === 'all' ? 'All time' : `Last ${timeRange === 'week' ? '7 days' : timeRange === 'month' ? '30 days' : 'year'}`}</p>
        </div>
        
        <div className="bg-gradient-to-br from-red-500/20 to-red-600/10 border border-red-500/20 rounded-lg p-3 shadow-md backdrop-blur-sm">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-xs font-semibold text-red-100 uppercase tracking-wide">Total Expenses</h3>
            <div className="w-6 h-6 bg-red-500/20 rounded-md flex items-center justify-center">
              <svg className="w-3 h-3 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 17h8m0 0V9m0 8l-8-8-4 4-6-6" />
              </svg>
            </div>
          </div>
          <p className="text-lg sm:text-xl font-bold text-white">{formatCurrency(totalExpenses, currency)}</p>
          <p className="text-xs text-red-200/70 mt-0.5">{timeRange === 'all' ? 'All time' : `Last ${timeRange === 'week' ? '7 days' : timeRange === 'month' ? '30 days' : 'year'}`}</p>
        </div>
        
        <div className={`bg-gradient-to-br ${netSavings >= 0 ? 'from-blue-500/20 to-blue-600/10 border-blue-500/20' : 'from-orange-500/20 to-orange-600/10 border-orange-500/20'} border rounded-lg p-3 shadow-md backdrop-blur-sm sm:col-span-2 lg:col-span-1`}>
          <div className="flex items-center justify-between mb-2">
            <h3 className={`text-xs font-semibold uppercase tracking-wide ${netSavings >= 0 ? 'text-blue-100' : 'text-orange-100'}`}>Net Savings</h3>
            <div className={`w-6 h-6 ${netSavings >= 0 ? 'bg-blue-500/20' : 'bg-orange-500/20'} rounded-md flex items-center justify-center`}>
              <svg className={`w-3 h-3 ${netSavings >= 0 ? 'text-blue-400' : 'text-orange-400'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1" />
              </svg>
            </div>
          </div>
          <p className="text-lg sm:text-xl font-bold text-white">{formatCurrency(netSavings, currency)}</p>
          <p className={`text-xs ${netSavings >= 0 ? 'text-blue-200/70' : 'text-orange-200/70'} mt-0.5`}>
            {timeRange === 'all' ? 'All time' : `Last ${timeRange === 'week' ? '7 days' : timeRange === 'month' ? '30 days' : 'year'}`}
          </p>
        </div>
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        {/* Expenses Chart */}
        <div className="bg-dark-card/40 rounded-lg p-3 shadow-md">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-3">
            <h3 className="text-sm font-bold text-white mb-1 sm:mb-0">Expenses by Category</h3>
            <div className="text-xs text-dark-text-secondary">
              Total: {formatCurrency(totalExpenses, currency)}
            </div>
          </div>
          <div className="h-64 sm:h-72">
            {expenseChartData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart 
                  data={expenseChartData} 
                  margin={{ top: 10, right: 20, left: 10, bottom: 10 }} 
                  layout="vertical"
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#374151" opacity={0.3} />
                  <XAxis 
                    type="number" 
                    stroke="#9CA3AF" 
                    tickFormatter={(val) => formatCurrency(val, currency)}
                    fontSize={10}
                  />
                  <YAxis 
                    type="category" 
                    dataKey="name" 
                    stroke="#9CA3AF" 
                    width={60}
                    fontSize={9} 
                    tick={{ fontSize: 9 }}
                  />
                  <Tooltip 
                    formatter={(value: number) => [formatCurrency(value, currency), 'Amount']} 
                    contentStyle={{ 
                      backgroundColor: '#1F2937', 
                      border: '1px solid #374151',
                      borderRadius: '6px',
                      fontSize: '12px'
                    }}
                    cursor={{fill: 'rgba(99, 102, 241, 0.1)'}}
                  />
                  <Bar dataKey="amount" name="Spending" radius={[0, 3, 3, 0]}>
                    {expenseChartData.map((_, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex flex-col items-center justify-center h-full text-gray-400">
                <svg className="w-12 h-12 mb-3 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                </svg>
                <p className="text-sm font-medium">No expense data available</p>
                <p className="text-xs mt-1">Add some expenses to see the analysis</p>
              </div>
            )}
          </div>
        </div>

        {/* Income Chart */}
        <div className="bg-dark-card/40 rounded-lg p-3 shadow-md">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-3">
            <h3 className="text-sm font-bold text-white mb-1 sm:mb-0">Income by Category</h3>
            <div className="text-xs text-dark-text-secondary">
              Total: {formatCurrency(totalIncome, currency)}
            </div>
          </div>
          <div className="h-64 sm:h-72">
            {incomeChartData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart 
                  data={incomeChartData} 
                  margin={{ top: 10, right: 20, left: 10, bottom: 10 }} 
                  layout="vertical"
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#374151" opacity={0.3} />
                  <XAxis 
                    type="number" 
                    stroke="#9CA3AF" 
                    tickFormatter={(val) => formatCurrency(val, currency)}
                    fontSize={10}
                  />
                  <YAxis 
                    type="category" 
                    dataKey="name" 
                    stroke="#9CA3AF" 
                    width={60}
                    fontSize={9} 
                    tick={{ fontSize: 9 }}
                  />
                  <Tooltip 
                    formatter={(value: number) => [formatCurrency(value, currency), 'Amount']} 
                    contentStyle={{ 
                      backgroundColor: '#1F2937', 
                      border: '1px solid #374151',
                      borderRadius: '6px',
                      fontSize: '12px'
                    }}
                    cursor={{fill: 'rgba(16, 185, 129, 0.1)'}}
                  />
                  <Bar dataKey="amount" name="Income" radius={[0, 3, 3, 0]}>
                    {incomeChartData.map((_, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[(index + 3) % COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex flex-col items-center justify-center h-full text-gray-400">
                <svg className="w-12 h-12 mb-3 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1" />
                </svg>
                <p className="text-sm font-medium">No income data available</p>
                <p className="text-xs mt-1">Add some income transactions to see the analysis</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="animate-fade-in space-y-3 sm:space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <h2 className="text-lg sm:text-xl lg:text-2xl font-bold text-white">Shree Analysis</h2>
        {selectedAccount !== 'all' && (
          <div className="text-xs text-dark-text-secondary bg-dark-card/50 px-2 py-1 rounded-md">
            Viewing: {accounts.find(a => a.id === selectedAccount)?.name || 'Unknown Account'}
          </div>
        )}
      </div>

      {renderAnalysis()}
    </div>
  );
};

export default Analysis;