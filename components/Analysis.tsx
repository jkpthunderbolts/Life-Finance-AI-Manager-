
import React, { useState, useMemo } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell, AreaChart, Area, PieChart, Pie } from 'recharts';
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
  const [chartView, setChartView] = useState<'daily' | 'weekly' | 'monthly'>('daily');
  const [needsWantsFilter, setNeedsWantsFilter] = useState<'all' | 'needs' | 'wants'>('all');

  // Filter expenses based on selected account, time range, and needs/wants
  const filteredExpenses = useMemo(() => {
    let filtered = expenses;
    
    // Filter by account
    if (selectedAccount !== 'all') {
      filtered = filtered.filter(expense => expense.accountId === selectedAccount);
    }
    
    // Filter by needs/wants (only applies to expenses)
    if (needsWantsFilter !== 'all') {
      filtered = filtered.filter(expense => 
        expense.type === 'received' || expense.typeCategory === needsWantsFilter
      );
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
  }, [expenses, selectedAccount, timeRange, needsWantsFilter]);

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

  // Enhanced financial metrics
  const savingsRate = totalIncome > 0 ? (netSavings / totalIncome) * 100 : 0;

  // Needs vs Wants breakdown
  const needsWantsBreakdown = useMemo(() => {
    const needs = spending.filter(expense => expense.typeCategory === 'needs');
    const wants = spending.filter(expense => expense.typeCategory === 'wants');
    
    const needsTotal = needs.reduce((sum, expense) => sum + expense.amount, 0);
    const wantsTotal = wants.reduce((sum, expense) => sum + expense.amount, 0);
    
    return {
      needs: { count: needs.length, total: needsTotal },
      wants: { count: wants.length, total: wantsTotal },
      total: needsTotal + wantsTotal,
      needsPercentage: totalExpenses > 0 ? (needsTotal / totalExpenses) * 100 : 0,
      wantsPercentage: totalExpenses > 0 ? (wantsTotal / totalExpenses) * 100 : 0
    };
  }, [spending, totalExpenses]);
  
  // Calculate actual days with transactions for accurate daily averages
  const getUniqueDaysWithTransactions = (transactions: Expense[]) => {
    const uniqueDays = new Set<string>();
    transactions.forEach(transaction => {
      const date = new Date(transaction.date);
      uniqueDays.add(date.toISOString().split('T')[0]); // YYYY-MM-DD
    });
    return uniqueDays.size;
  };
  
  const daysWithExpenses = getUniqueDaysWithTransactions(spending);
  const daysWithIncome = getUniqueDaysWithTransactions(income);
  
  const averageDailyExpense = daysWithExpenses > 0 ? totalExpenses / daysWithExpenses : 0;
  const averageDailyIncome = daysWithIncome > 0 ? totalIncome / daysWithIncome : 0;

  // Daily expense chart data with filters
  const dailyExpenseData = useMemo(() => {
    if (spending.length === 0) return [];

    const groupedData: { [key: string]: number } = {};
    
    spending.forEach(expense => {
      const date = new Date(expense.date);
      let key: string;
      
      switch (chartView) {
        case 'daily':
          key = date.toISOString().split('T')[0]; // YYYY-MM-DD
          break;
        case 'weekly':
          const weekStart = new Date(date);
          weekStart.setDate(date.getDate() - date.getDay());
          key = weekStart.toISOString().split('T')[0];
          break;
        case 'monthly':
          key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
          break;
        default:
          key = date.toISOString().split('T')[0];
      }
      
      groupedData[key] = (groupedData[key] || 0) + expense.amount;
    });

    return Object.entries(groupedData)
      .map(([date, amount]) => ({ date, amount }))
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  }, [spending, chartView]);

  // Spending trends - month over month comparison
  const monthlyTrends = useMemo(() => {
    const monthlyData: { [key: string]: { expenses: number; income: number } } = {};
    
    filteredExpenses.forEach(expense => {
      const date = new Date(expense.date);
      const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      
      if (!monthlyData[monthKey]) {
        monthlyData[monthKey] = { expenses: 0, income: 0 };
      }
      
      if (expense.type === 'paid') {
        monthlyData[monthKey].expenses += expense.amount;
      } else {
        monthlyData[monthKey].income += expense.amount;
      }
    });

    return Object.entries(monthlyData)
      .map(([month, data]) => ({
        month,
        expenses: data.expenses,
        income: data.income,
        net: data.income - data.expenses
      }))
      .sort((a, b) => new Date(a.month).getTime() - new Date(b.month).getTime());
  }, [filteredExpenses]);

  // Peak spending analysis
  const peakSpendingAnalysis = useMemo(() => {
    if (spending.length === 0) return null;
    
    const dailySpending: { [key: string]: number } = {};
    const categorySpending: { [key: string]: number } = {};
    
    spending.forEach(expense => {
      const date = new Date(expense.date);
      const dayOfWeek = date.toLocaleDateString('en-US', { weekday: 'long' });
      dailySpending[dayOfWeek] = (dailySpending[dayOfWeek] || 0) + expense.amount;
      categorySpending[expense.category] = (categorySpending[expense.category] || 0) + expense.amount;
    });

    const peakDay = Object.entries(dailySpending).reduce((a, b) => a[1] > b[1] ? a : b);
    const topCategory = Object.entries(categorySpending).reduce((a, b) => a[1] > b[1] ? a : b);

    return {
      peakDay: { day: peakDay[0], amount: peakDay[1] },
      topCategory: { name: topCategory[0], amount: topCategory[1] },
      averageDailySpending: daysWithExpenses > 0 ? totalExpenses / daysWithExpenses : 0
    };
  }, [spending, totalExpenses, daysWithExpenses]);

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
      {/* Enhanced Filters */}
      <div className="bg-dark-card/50 backdrop-blur-sm rounded-lg p-4 sm:p-5 shadow-lg border border-dark-border/50">
        <div className="flex flex-col gap-2.5 sm:gap-3">
          <h3 className="text-sm font-semibold text-white">Filters</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-3">
            <div className="w-full">
              <label className="block text-xs text-dark-text-secondary mb-1">Account</label>
              <select
                value={selectedAccount}
                onChange={(e) => setSelectedAccount(e.target.value)}
                className="w-full bg-dark-bg/50 border border-dark-border rounded-lg p-2 text-white text-xs focus:outline-none focus:ring-2 focus:ring-brand-primary focus:border-brand-primary transition-all min-h-[36px] sm:min-h-[32px]"
              >
                <option value="all">All Accounts</option>
                {accounts.map(account => (
                  <option key={account.id} value={account.id}>{account.name}</option>
                ))}
              </select>
            </div>
            <div className="w-full">
              <label className="block text-xs text-dark-text-secondary mb-1">Time Range</label>
              <select
                value={timeRange}
                onChange={(e) => setTimeRange(e.target.value as 'week' | 'month' | 'year' | 'all')}
                className="w-full bg-dark-bg/50 border border-dark-border rounded-lg p-2 text-white text-xs focus:outline-none focus:ring-2 focus:ring-brand-primary focus:border-brand-primary transition-all min-h-[36px] sm:min-h-[32px]"
              >
                <option value="week">Last 7 Days</option>
                <option value="month">Last 30 Days</option>
                <option value="year">Last Year</option>
                <option value="all">All Time</option>
              </select>
            </div>
            <div className="w-full">
              <label className="block text-xs text-dark-text-secondary mb-1">Type Category</label>
              <select
                value={needsWantsFilter}
                onChange={(e) => setNeedsWantsFilter(e.target.value as 'all' | 'needs' | 'wants')}
                className="w-full bg-dark-bg/50 border border-dark-border rounded-lg p-2 text-white text-xs focus:outline-none focus:ring-2 focus:ring-brand-primary focus:border-brand-primary transition-all min-h-[36px] sm:min-h-[32px]"
              >
                <option value="all">All Types</option>
                <option value="needs">🏠 Needs Only</option>
                <option value="wants">🛍️ Wants Only</option>
              </select>
            </div>
            <div className="w-full sm:col-span-2 lg:col-span-1">
              <label className="block text-xs text-dark-text-secondary mb-1">Chart View</label>
              <select
                value={chartView}
                onChange={(e) => setChartView(e.target.value as 'daily' | 'weekly' | 'monthly')}
                className="w-full bg-dark-bg/50 border border-dark-border rounded-lg p-2 text-white text-xs focus:outline-none focus:ring-2 focus:ring-brand-primary focus:border-brand-primary transition-all min-h-[36px] sm:min-h-[32px]"
              >
                <option value="daily">Daily</option>
                <option value="weekly">Weekly</option>
                <option value="monthly">Monthly</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* Enhanced Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-3">
        <div className="bg-gradient-to-br from-green-500/20 to-green-600/10 border border-green-500/20 rounded-lg p-2.5 sm:p-3 shadow-md backdrop-blur-sm">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-xs font-semibold text-green-100 uppercase tracking-wide">Total Income</h3>
            <div className="w-5 h-5 sm:w-6 sm:h-6 bg-green-500/20 rounded-md flex items-center justify-center flex-shrink-0">
              <svg className="w-2.5 h-2.5 sm:w-3 sm:h-3 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
              </svg>
            </div>
          </div>
          <p className="text-base sm:text-lg lg:text-xl font-bold text-white">{formatCurrency(totalIncome, currency)}</p>
          <p className="text-xs text-green-200/70 mt-0.5">Avg: {formatCurrency(averageDailyIncome, currency)}</p>
        </div>
        
        <div className="bg-gradient-to-br from-red-500/20 to-red-600/10 border border-red-500/20 rounded-lg p-2.5 sm:p-3 shadow-md backdrop-blur-sm">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-xs font-semibold text-red-100 uppercase tracking-wide">Total Expenses</h3>
            <div className="w-5 h-5 sm:w-6 sm:h-6 bg-red-500/20 rounded-md flex items-center justify-center flex-shrink-0">
              <svg className="w-2.5 h-2.5 sm:w-3 sm:h-3 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 17h8m0 0V9m0 8l-8-8-4 4-6-6" />
              </svg>
            </div>
          </div>
          <p className="text-base sm:text-lg lg:text-xl font-bold text-white">{formatCurrency(totalExpenses, currency)}</p>
          <p className="text-xs text-red-200/70 mt-0.5">Avg: {formatCurrency(averageDailyExpense, currency)}</p>
        </div>
        
        <div className={`bg-gradient-to-br ${netSavings >= 0 ? 'from-blue-500/20 to-blue-600/10 border-blue-500/20' : 'from-orange-500/20 to-orange-600/10 border-orange-500/20'} border rounded-lg p-2.5 sm:p-3 shadow-md backdrop-blur-sm`}>
          <div className="flex items-center justify-between mb-2">
            <h3 className={`text-xs font-semibold uppercase tracking-wide ${netSavings >= 0 ? 'text-blue-100' : 'text-orange-100'}`}>Net Savings</h3>
            <div className={`w-5 h-5 sm:w-6 sm:h-6 ${netSavings >= 0 ? 'bg-blue-500/20' : 'bg-orange-500/20'} rounded-md flex items-center justify-center flex-shrink-0`}>
              <svg className={`w-2.5 h-2.5 sm:w-3 sm:h-3 ${netSavings >= 0 ? 'text-blue-400' : 'text-orange-400'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1" />
              </svg>
            </div>
          </div>
          <p className="text-base sm:text-lg lg:text-xl font-bold text-white">{formatCurrency(netSavings, currency)}</p>
          <p className={`text-xs ${netSavings >= 0 ? 'text-blue-200/70' : 'text-orange-200/70'} mt-0.5`}>
            {savingsRate.toFixed(1)}% of income
          </p>
        </div>

        <div className="bg-gradient-to-br from-purple-500/20 to-purple-600/10 border border-purple-500/20 rounded-lg p-2.5 sm:p-3 shadow-md backdrop-blur-sm">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-xs font-semibold text-purple-100 uppercase tracking-wide">Peak Day</h3>
            <div className="w-5 h-5 sm:w-6 sm:h-6 bg-purple-500/20 rounded-md flex items-center justify-center flex-shrink-0">
              <svg className="w-2.5 h-2.5 sm:w-3 sm:h-3 text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
            </div>
          </div>
          <p className="text-sm sm:text-base font-bold text-white">{peakSpendingAnalysis?.peakDay.day || 'N/A'}</p>
          <p className="text-xs text-purple-200/70 mt-0.5">
            {peakSpendingAnalysis ? formatCurrency(peakSpendingAnalysis.peakDay.amount, currency) : 'No data'}
          </p>
        </div>
      </div>

      {/* Needs vs Wants Summary Cards */}
      {needsWantsFilter === 'all' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 sm:gap-3">
          <div className="bg-gradient-to-br from-blue-500/20 to-blue-600/10 border border-blue-500/20 rounded-lg p-2.5 sm:p-3 shadow-md backdrop-blur-sm">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-xs font-semibold text-blue-100 uppercase tracking-wide">Needs Spending</h3>
              <div className="w-5 h-5 sm:w-6 sm:h-6 bg-blue-500/20 rounded-md flex items-center justify-center flex-shrink-0">
                <span className="text-blue-400 text-xs">🏠</span>
              </div>
            </div>
            <p className="text-base sm:text-lg lg:text-xl font-bold text-white">{formatCurrency(needsWantsBreakdown.needs.total, currency)}</p>
            <p className="text-xs text-blue-200/70 mt-0.5">
              {needsWantsBreakdown.needs.count} transactions • {needsWantsBreakdown.needsPercentage.toFixed(1)}% of expenses
            </p>
          </div>
          
          <div className="bg-gradient-to-br from-purple-500/20 to-purple-600/10 border border-purple-500/20 rounded-lg p-2.5 sm:p-3 shadow-md backdrop-blur-sm">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-xs font-semibold text-purple-100 uppercase tracking-wide">Wants Spending</h3>
              <div className="w-5 h-5 sm:w-6 sm:h-6 bg-purple-500/20 rounded-md flex items-center justify-center flex-shrink-0">
                <span className="text-purple-400 text-xs">🛍️</span>
              </div>
            </div>
            <p className="text-base sm:text-lg lg:text-xl font-bold text-white">{formatCurrency(needsWantsBreakdown.wants.total, currency)}</p>
            <p className="text-xs text-purple-200/70 mt-0.5">
              {needsWantsBreakdown.wants.count} transactions • {needsWantsBreakdown.wantsPercentage.toFixed(1)}% of expenses
            </p>
          </div>
        </div>
      )}

      {/* Daily Expense Chart - Your Main Request */}
      <div className="bg-dark-card/50 backdrop-blur-sm rounded-lg p-4 sm:p-5 shadow-lg border border-dark-border/50">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-2.5 sm:mb-3">
          <h3 className="text-sm font-bold text-white mb-1 sm:mb-0">
            {chartView.charAt(0).toUpperCase() + chartView.slice(1)} Expense Trends
          </h3>
          <div className="text-xs text-dark-text-secondary">
            Total: {formatCurrency(totalExpenses, currency)}
          </div>
        </div>
        <div className="h-52 sm:h-60 lg:h-64 xl:h-72 chart-container">
          {dailyExpenseData.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={dailyExpenseData} margin={{ top: 10, right: 15, bottom: 10, left: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#374151" opacity={0.3} />
                <XAxis 
                  dataKey="date" 
                  stroke="#9CA3AF" 
                  tickFormatter={(value) => {
                    if (chartView === 'daily') {
                      return new Date(value).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
                    } else if (chartView === 'weekly') {
                      return new Date(value).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
                    } else {
                      return new Date(value).toLocaleDateString('en-US', { month: 'short', year: '2-digit' });
                    }
                  }}
                  fontSize={10}
                  height={40}
                />
                <YAxis 
                  stroke="#9CA3AF" 
                  tickFormatter={(val) => formatCurrency(val, currency)}
                  fontSize={10}
                  width={60}
                />
                <Tooltip 
                  formatter={(value: number) => [formatCurrency(value, currency), 'Amount']} 
                  labelFormatter={(label) => new Date(label).toLocaleDateString('en-US', { 
                    weekday: 'long', 
                    year: 'numeric', 
                    month: 'long', 
                    day: 'numeric' 
                  })}
                  contentStyle={{ 
                    backgroundColor: '#1F2937', 
                    border: '1px solid #374151',
                    borderRadius: '6px',
                    color: '#F9FAFB',
                    fontSize: '12px'
                  }}
                />
                <Area 
                  type="monotone" 
                  dataKey="amount" 
                  stroke="#6366F1" 
                  fill="#6366F1" 
                  fillOpacity={0.3}
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex flex-col items-center justify-center h-full text-gray-400">
              <svg className="w-10 h-10 sm:w-12 sm:h-12 mb-3 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
              </svg>
              <p className="text-sm font-medium">No expense data available</p>
              <p className="text-xs mt-1">Add some expenses to see the trends</p>
            </div>
          )}
        </div>
      </div>

      {/* Monthly Trends Chart */}
      {monthlyTrends.length > 1 && (
        <div className="bg-dark-card/50 backdrop-blur-sm rounded-lg p-4 sm:p-5 shadow-lg border border-dark-border/50">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-2.5 sm:mb-3">
            <h3 className="text-sm font-bold text-white mb-1 sm:mb-0">Monthly Trends</h3>
            <div className="text-xs text-dark-text-secondary">
              Income vs Expenses over time
            </div>
          </div>
          <div className="h-52 sm:h-60 lg:h-64 xl:h-72 chart-container">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyTrends} margin={{ top: 10, right: 15, bottom: 10, left: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#374151" opacity={0.3} />
                <XAxis 
                  dataKey="month" 
                  stroke="#9CA3AF" 
                  tickFormatter={(value) => new Date(value).toLocaleDateString('en-US', { month: 'short', year: '2-digit' })}
                  fontSize={10}
                  height={40}
                />
                <YAxis 
                  stroke="#9CA3AF" 
                  tickFormatter={(val) => formatCurrency(val, currency)}
                  fontSize={10}
                  width={60}
                />
                <Tooltip 
                  formatter={(value: number) => [formatCurrency(value, currency), 'Amount']} 
                  labelFormatter={(label) => new Date(label).toLocaleDateString('en-US', { 
                    year: 'numeric', 
                    month: 'long' 
                  })}
                  contentStyle={{ 
                    backgroundColor: '#1F2937', 
                    border: '1px solid #374151',
                    borderRadius: '6px',
                    fontSize: '12px'
                  }}
                />
                <Bar dataKey="income" name="Income" fill="#10B981" radius={[3, 3, 0, 0]} />
                <Bar dataKey="expenses" name="Expenses" fill="#EF4444" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Needs vs Wants Chart */}
      {needsWantsFilter === 'all' && needsWantsBreakdown.total > 0 && (
        <div className="bg-dark-card/50 backdrop-blur-sm rounded-lg p-4 sm:p-5 shadow-lg border border-dark-border/50">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-2.5 sm:mb-3">
            <h3 className="text-sm font-bold text-white mb-1 sm:mb-0">Needs vs Wants Distribution</h3>
            <div className="text-xs text-dark-text-secondary">
              Total: {formatCurrency(needsWantsBreakdown.total, currency)}
            </div>
          </div>
          <div className="h-52 sm:h-60 lg:h-64 xl:h-72 chart-container">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={[
                    { name: 'Needs', value: needsWantsBreakdown.needs.total, color: '#3B82F6' },
                    { name: 'Wants', value: needsWantsBreakdown.wants.total, color: '#8B5CF6' }
                  ]}
                  cx="50%"
                  cy="50%"
                  labelLine={true}
                  label={({ name, percent }) => `${name} ${((percent || 0) * 100).toFixed(0)}%`}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                >
                  <Cell fill="#3B82F6" />
                  <Cell fill="#8B5CF6" />
                </Pie>
                <Tooltip 
                  formatter={(value: number) => [formatCurrency(value, currency), 'Amount']} 
                  contentStyle={{ 
                    backgroundColor: '#1F2937', 
                    border: '1px solid #374151',
                    borderRadius: '6px',
                    fontSize: '12px'
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Needs vs Wants Trends Chart */}
      {needsWantsFilter === 'all' && (
        <div className="bg-dark-card/50 backdrop-blur-sm rounded-lg p-4 sm:p-5 shadow-lg border border-dark-border/50">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-2.5 sm:mb-3">
            <h3 className="text-sm font-bold text-white mb-1 sm:mb-0">Needs vs Wants Trends</h3>
            <div className="text-xs text-dark-text-secondary">
              Spending breakdown over time
            </div>
          </div>
          <div className="h-52 sm:h-60 lg:h-64 xl:h-72 chart-container">
            {(() => {
              // Calculate needs vs wants trends over time
              const trendsData: { [key: string]: { needs: number; wants: number } } = {};
              
              spending.forEach(expense => {
                const date = new Date(expense.date);
                let key: string;
                
                switch (chartView) {
                  case 'daily':
                    key = date.toISOString().split('T')[0];
                    break;
                  case 'weekly':
                    const weekStart = new Date(date);
                    weekStart.setDate(date.getDate() - date.getDay());
                    key = weekStart.toISOString().split('T')[0];
                    break;
                  case 'monthly':
                    key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
                    break;
                  default:
                    key = date.toISOString().split('T')[0];
                }
                
                if (!trendsData[key]) {
                  trendsData[key] = { needs: 0, wants: 0 };
                }
                
                if (expense.typeCategory === 'needs') {
                  trendsData[key].needs += expense.amount;
                } else if (expense.typeCategory === 'wants') {
                  trendsData[key].wants += expense.amount;
                }
              });

              const chartData = Object.entries(trendsData)
                .map(([date, data]) => ({ date, needs: data.needs, wants: data.wants }))
                .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

              return chartData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chartData} margin={{ top: 10, right: 15, bottom: 10, left: 10 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#374151" opacity={0.3} />
                    <XAxis 
                      dataKey="date" 
                      stroke="#9CA3AF" 
                      tickFormatter={(value) => {
                        if (chartView === 'daily') {
                          return new Date(value).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
                        } else if (chartView === 'weekly') {
                          return new Date(value).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
                        } else {
                          return new Date(value).toLocaleDateString('en-US', { month: 'short', year: '2-digit' });
                        }
                      }}
                      fontSize={10}
                      height={40}
                    />
                    <YAxis 
                      stroke="#9CA3AF" 
                      tickFormatter={(val) => formatCurrency(val, currency)}
                      fontSize={10}
                      width={60}
                    />
                    <Tooltip 
                      formatter={(value: number, name: string) => [formatCurrency(value, currency), name === 'needs' ? 'Needs' : 'Wants']} 
                      labelFormatter={(label) => new Date(label).toLocaleDateString('en-US', { 
                        weekday: 'long', 
                        year: 'numeric', 
                        month: 'long', 
                        day: 'numeric' 
                      })}
                      contentStyle={{ 
                        backgroundColor: '#1F2937', 
                        border: '1px solid #374151',
                        borderRadius: '6px',
                        color: '#F9FAFB',
                        fontSize: '12px'
                      }}
                    />
                    <Area 
                      type="monotone" 
                      dataKey="needs" 
                      stackId="1"
                      stroke="#3B82F6" 
                      fill="#3B82F6" 
                      fillOpacity={0.6}
                      strokeWidth={2}
                    />
                    <Area 
                      type="monotone" 
                      dataKey="wants" 
                      stackId="1"
                      stroke="#8B5CF6" 
                      fill="#8B5CF6" 
                      fillOpacity={0.6}
                      strokeWidth={2}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex flex-col items-center justify-center h-full text-gray-400">
                  <svg className="w-10 h-10 sm:w-12 sm:h-12 mb-3 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                  </svg>
                  <p className="text-sm font-medium">No needs/wants data available</p>
                  <p className="text-xs mt-1">Add some expenses to see the trends</p>
                </div>
              );
            })()}
          </div>
        </div>
      )}

      {/* Enhanced Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-2.5 sm:gap-3">
        {/* Expenses Chart */}
        <div className="bg-dark-card/50 backdrop-blur-sm rounded-lg p-4 sm:p-5 shadow-lg border border-dark-border/50">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-2.5 sm:mb-3">
            <h3 className="text-sm font-bold text-white mb-1 sm:mb-0">Expenses by Category</h3>
            <div className="text-xs text-dark-text-secondary">
              Total: {formatCurrency(totalExpenses, currency)}
            </div>
          </div>
          <div className="h-52 sm:h-60 lg:h-64 xl:h-72 chart-container">
            {expenseChartData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={expenseChartData}
                    cx="50%"
                    cy="50%"
                    labelLine={true}
                    label={({ name, percent }) => `${name} ${((percent || 0) * 100).toFixed(0)}%`}
                    outerRadius={60}
                    fill="#8884d8"
                    dataKey="amount"
                  >
                    {expenseChartData.map((_, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip 
                    formatter={(value: number) => [formatCurrency(value, currency), 'Amount']} 
                    contentStyle={{ 
                      backgroundColor: '#1F2937', 
                      border: '1px solid #374151',
                      borderRadius: '6px',
                      fontSize: '12px'
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex flex-col items-center justify-center h-full text-gray-400">
                <svg className="w-10 h-10 sm:w-12 sm:h-12 mb-3 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                </svg>
                <p className="text-sm font-medium">No expense data available</p>
                <p className="text-xs mt-1">Add some expenses to see the analysis</p>
              </div>
            )}
          </div>
        </div>

        {/* Income Chart */}
        <div className="bg-dark-card/50 backdrop-blur-sm rounded-lg p-4 sm:p-5 shadow-lg border border-dark-border/50">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-2.5 sm:mb-3">
            <h3 className="text-sm font-bold text-white mb-1 sm:mb-0">Income by Category</h3>
            <div className="text-xs text-dark-text-secondary">
              Total: {formatCurrency(totalIncome, currency)}
            </div>
          </div>
          <div className="h-52 sm:h-60 lg:h-64 xl:h-72 chart-container">
            {incomeChartData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={incomeChartData}
                    cx="50%"
                    cy="50%"
                    labelLine={true}
                    label={({ name, percent }) => `${name} ${((percent || 0) * 100).toFixed(0)}%`}
                    outerRadius={60}
                    fill="#8884d8"
                    dataKey="amount"
                  >
                    {incomeChartData.map((_, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[(index + 3) % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip 
                    formatter={(value: number) => [formatCurrency(value, currency), 'Amount']} 
                    contentStyle={{ 
                      backgroundColor: '#1F2937', 
                      border: '1px solid #374151',
                      borderRadius: '6px',
                      fontSize: '12px'
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex flex-col items-center justify-center h-full text-gray-400">
                <svg className="w-10 h-10 sm:w-12 sm:h-12 mb-3 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1" />
                </svg>
                <p className="text-sm font-medium">No income data available</p>
                <p className="text-xs mt-1">Add some income transactions to see the analysis</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Financial Insights Section */}
      {(peakSpendingAnalysis || needsWantsFilter === 'all') && (
        <div className="bg-dark-card/50 backdrop-blur-sm rounded-lg p-4 sm:p-5 shadow-lg border border-dark-border/50">
          <h3 className="text-sm font-bold text-white mb-2.5 sm:mb-3">Financial Insights</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-3">
            {peakSpendingAnalysis && (
              <>
                <div className="bg-dark-bg/30 rounded-lg p-2.5 sm:p-3">
                  <h4 className="text-xs font-semibold text-dark-text-secondary mb-2">Peak Spending Day</h4>
                  <p className="text-base sm:text-lg font-bold text-white">{peakSpendingAnalysis.peakDay.day}</p>
                  <p className="text-sm text-dark-text-secondary">
                    {formatCurrency(peakSpendingAnalysis.peakDay.amount, currency)}
                  </p>
                </div>
                <div className="bg-dark-bg/30 rounded-lg p-2.5 sm:p-3">
                  <h4 className="text-xs font-semibold text-dark-text-secondary mb-2">Top Spending Category</h4>
                  <p className="text-base sm:text-lg font-bold text-white">{peakSpendingAnalysis.topCategory.name}</p>
                  <p className="text-sm text-dark-text-secondary">
                    {formatCurrency(peakSpendingAnalysis.topCategory.amount, currency)}
                  </p>
                </div>
                <div className="bg-dark-bg/30 rounded-lg p-2.5 sm:p-3">
                  <h4 className="text-xs font-semibold text-dark-text-secondary mb-2">Average Daily Spending</h4>
                  <p className="text-base sm:text-lg font-bold text-white">
                    {formatCurrency(peakSpendingAnalysis.averageDailySpending, currency)}
                  </p>
                  <p className="text-sm text-dark-text-secondary">Per active day</p>
                </div>
              </>
            )}
            {needsWantsFilter === 'all' && needsWantsBreakdown.total > 0 && (
              <>
                <div className="bg-dark-bg/30 rounded-lg p-2.5 sm:p-3">
                  <h4 className="text-xs font-semibold text-dark-text-secondary mb-2">Spending Balance</h4>
                  <p className="text-base sm:text-lg font-bold text-white">
                    {needsWantsBreakdown.needsPercentage > needsWantsBreakdown.wantsPercentage ? 'Needs Heavy' : 'Wants Heavy'}
                  </p>
                  <p className="text-sm text-dark-text-secondary">
                    {needsWantsBreakdown.needsPercentage.toFixed(1)}% needs, {needsWantsBreakdown.wantsPercentage.toFixed(1)}% wants
                  </p>
                </div>
                <div className="bg-dark-bg/30 rounded-lg p-2.5 sm:p-3">
                  <h4 className="text-xs font-semibold text-dark-text-secondary mb-2">Average Transaction</h4>
                  <p className="text-base sm:text-lg font-bold text-white">
                    {formatCurrency(needsWantsBreakdown.total / (needsWantsBreakdown.needs.count + needsWantsBreakdown.wants.count), currency)}
                  </p>
                  <p className="text-sm text-dark-text-secondary">Per expense</p>
                </div>
                <div className="bg-dark-bg/30 rounded-lg p-2.5 sm:p-3">
                  <h4 className="text-xs font-semibold text-dark-text-secondary mb-2">Savings Potential</h4>
                  <p className="text-base sm:text-lg font-bold text-white">
                    {needsWantsBreakdown.wantsPercentage > 30 ? 'High' : needsWantsBreakdown.wantsPercentage > 15 ? 'Medium' : 'Low'}
                  </p>
                  <p className="text-sm text-dark-text-secondary">
                    Based on wants spending ({needsWantsBreakdown.wantsPercentage.toFixed(1)}%)
                  </p>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );

  return (
    <div className="animate-fade-in space-y-4 lg:space-y-5">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3 sm:gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black text-white leading-tight">
            Financial Analysis 📊
          </h1>
          <p className="text-sm text-dark-text-secondary mt-1">
            Insights and trends from your financial data
          </p>
        </div>
        {selectedAccount !== 'all' && (
          <div className="text-xs text-dark-text-secondary bg-dark-card/50 px-3 py-2 rounded-lg border border-dark-border">
            Viewing: {accounts.find(a => a.id === selectedAccount)?.name || 'Unknown Account'}
          </div>
        )}
      </div>

      {renderAnalysis()}
    </div>
  );
};

export default Analysis;