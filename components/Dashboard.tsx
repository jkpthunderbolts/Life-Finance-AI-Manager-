import React from 'react';
import { User } from 'firebase/auth';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { Expense, Task, Account } from '../types';
import { Tab } from '../constants';
import { formatCurrency } from '../utils/currency';

const COLORS = ['#6366F1', '#818CF8', '#A5B4FC', '#C7D2FE', '#E0E7FF'];

const DashboardCard: React.FC<{ 
  title: string; 
  children: React.ReactNode; 
  className?: string;
  icon?: React.ReactNode;
}> = ({ title, children, className, icon }) => (
  <div className={`bg-dark-card/50 backdrop-blur-sm rounded-lg p-3 sm:p-4 shadow-lg border border-dark-border/50 flex flex-col min-h-0 hover:shadow-xl transition-all duration-300 ${className}`}>
    <div className="flex items-center space-x-2 mb-3">
      {icon && (
        <div className="p-1 bg-brand-primary/10 rounded-md">
          {icon}
        </div>
      )}
      <h3 className="text-base sm:text-lg font-bold text-white">{title}</h3>
    </div>
    {children}
  </div>
);

interface DashboardProps {
    tasks: Task[];
    expenses: Expense[];
    accounts: Account[];
    setActiveTab: (tab: Tab) => void;
    onAddExpenseClick: () => void;
    currency: string;
    user?: User;
}

const Dashboard: React.FC<DashboardProps> = ({tasks, expenses, accounts, setActiveTab, onAddExpenseClick, currency, user}) => {
  const pendingTasks = tasks.filter(t => t.status === 'todo' || t.status === 'inprogress').slice(0, 5);
  const completedTasksCount = tasks.filter(t => t.status === 'done').length;
  const totalTasks = tasks.length;
  
  // Calculate net worth: sum of all initial balances + all income - all expenses
  const totalInitialBalances = accounts.reduce((sum, account) => sum + account.balance, 0);
  const totalIncome = expenses.filter(expense => expense.type === 'received').reduce((sum, expense) => sum + expense.amount, 0);
  const totalExpenses = expenses.filter(expense => expense.type === 'paid').reduce((sum, expense) => sum + expense.amount, 0);
  const netWorth = totalInitialBalances + totalIncome - totalExpenses;
  
  const thisMonthExpenses = expenses.filter(expense => {
    const expenseDate = new Date(expense.date);
    const currentDate = new Date();
    return expenseDate.getMonth() === currentDate.getMonth() && 
           expenseDate.getFullYear() === currentDate.getFullYear() &&
           expense.type === 'paid';
  }).reduce((sum, expense) => sum + expense.amount, 0);

  const expenseChartData = expenses.filter(expense => expense.type === 'paid').reduce((acc, expense) => {
    const category = acc.find(item => item.name === expense.category);
    if (category) {
      category.amount += expense.amount;
    } else {
      acc.push({ name: expense.category, amount: expense.amount });
    }
    return acc;
  }, [] as {name: string, amount: number}[]).slice(0, 6);

  const taskCompletionRate = totalTasks > 0 ? Math.round((completedTasksCount / totalTasks) * 100) : 0;

  return (
    <div className="animate-fade-in space-y-3 lg:space-y-4">
      {/* Header Section - Enhanced */}
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-3 sm:gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black text-white">
            Welcome back, {user?.displayName || user?.email?.split('@')[0] || 'there'}! 👋
          </h1>
          <p className="text-dark-text-secondary text-xs sm:text-sm lg:text-base">
            {new Date().toLocaleDateString('en-US', { 
              weekday: 'long', 
              year: 'numeric', 
              month: 'long', 
              day: 'numeric' 
            })}
          </p>
        </div>
        
        {/* Quick Actions */}
        <div className="flex flex-col sm:flex-row gap-2">
          <button 
            onClick={onAddExpenseClick} 
            className="bg-gradient-to-r from-brand-primary to-brand-secondary hover:from-brand-secondary hover:to-brand-primary text-white font-bold py-2.5 px-4 sm:px-5 rounded-xl transition-all duration-300 flex items-center justify-center gap-2 text-sm min-h-[40px] touch-manipulation shadow-lg hover:shadow-xl transform hover:scale-105"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 flex-shrink-0" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M10 3a1 1 0 011 1v5h5a1 1 0 110 2h-5v5a1 1 0 11-2 0v-5H4a1 1 0 110-2h5V4a1 1 0 011-1z" clipRule="evenodd" />
            </svg>
            <span className="whitespace-nowrap">Add Transaction</span>
          </button>
        </div>
      </div>

      {/* Quick Stats - Compact */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-3">
        <div className="bg-gradient-to-br from-blue-500/10 to-blue-600/10 border border-blue-500/20 rounded-lg p-2.5 sm:p-3">
          <div className="flex items-center space-x-1.5 sm:space-x-2">
            <div className="p-1 bg-blue-500/20 rounded-md">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3 sm:h-4 sm:w-4 text-blue-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs text-dark-text-secondary truncate">Tasks Done</p>
              <p className="text-sm sm:text-base font-bold text-white">{completedTasksCount}</p>
            </div>
          </div>
        </div>

        <div className="bg-gradient-to-br from-green-500/10 to-green-600/10 border border-green-500/20 rounded-lg p-2.5 sm:p-3">
          <div className="flex items-center space-x-1.5 sm:space-x-2">
            <div className="p-1 bg-green-500/20 rounded-md">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3 sm:h-4 sm:w-4 text-green-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
              </svg>
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs text-dark-text-secondary truncate">Completion</p>
              <p className="text-sm sm:text-base font-bold text-white">{taskCompletionRate}%</p>
            </div>
          </div>
        </div>

        <div className="bg-gradient-to-br from-purple-500/10 to-purple-600/10 border border-purple-500/20 rounded-lg p-2.5 sm:p-3">
          <div className="flex items-center space-x-1.5 sm:space-x-2">
            <div className="p-1 bg-purple-500/20 rounded-md">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3 sm:h-4 sm:w-4 text-purple-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1" />
              </svg>
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs text-dark-text-secondary truncate">Net Worth</p>
              <p className="text-sm sm:text-base font-bold text-white truncate">{formatCurrency(netWorth, currency)}</p>
            </div>
          </div>
        </div>

        <div className="bg-gradient-to-br from-orange-500/10 to-orange-600/10 border border-orange-500/20 rounded-lg p-2.5 sm:p-3">
          <div className="flex items-center space-x-1.5 sm:space-x-2">
            <div className="p-1 bg-orange-500/20 rounded-md">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3 sm:h-4 sm:w-4 text-orange-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
              </svg>
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs text-dark-text-secondary truncate">This Month</p>
              <p className="text-sm sm:text-base font-bold text-white truncate">{formatCurrency(thisMonthExpenses, currency)}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content Grid - Enhanced Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 lg:gap-4">
        {/* Tasks Section */}
        <DashboardCard 
          title="Upcoming Tasks" 
          className="order-1 lg:order-1"
          icon={
            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-brand-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          }
        >
          <div className="flex-grow min-h-0">
            {pendingTasks.length > 0 ? (
              <div className="space-y-2 max-h-72 overflow-y-auto scrollbar-thin scrollbar-thumb-dark-border scrollbar-track-transparent">
                {pendingTasks.map(task => (
                  <div key={task.id} className="flex items-center justify-between p-3 bg-dark-bg/30 rounded-lg hover:bg-dark-bg/50 transition-all duration-200 touch-manipulation group border border-dark-border/30">
                    <span className="text-dark-text-secondary pr-2 flex-1 text-sm group-hover:text-white transition-colors overflow-hidden">{task.text}</span>
                    <span className={`text-xs font-medium px-2 py-1 rounded-full flex-shrink-0 ${
                      task.status === 'inprogress' 
                        ? 'text-blue-400 bg-blue-400/10 border border-blue-400/20' 
                        : 'text-yellow-400 bg-yellow-400/10 border border-yellow-400/20'
                    }`}>
                      {task.status === 'inprogress' ? 'In Progress' : 'To Do'}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex items-center justify-center h-full min-h-[200px]">
                <div className="text-center">
                  <div className="w-16 h-16 mx-auto mb-4 bg-gradient-to-br from-brand-primary/20 to-brand-secondary/20 rounded-xl flex items-center justify-center">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 text-brand-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </div>
                  <h3 className="text-base font-semibold text-white mb-1">All caught up!</h3>
                  <p className="text-dark-text-secondary text-sm">No pending tasks. Great job!</p>
                </div>
              </div>
            )}
          </div>
          
          <button 
            onClick={() => setActiveTab(Tab.Tasks)} 
            className="mt-4 w-full bg-gradient-to-r from-dark-border to-dark-border/50 hover:from-brand-primary/50 hover:to-brand-secondary/50 text-white font-semibold py-2.5 px-3 rounded-lg transition-all duration-300 text-sm touch-manipulation hover:shadow-lg transform hover:scale-[1.02]"
          >
            Manage Tasks
          </button>
        </DashboardCard>

        {/* Expense Overview Section */}
        <DashboardCard 
          title="Expense Overview" 
          className="order-2 lg:order-2"
          icon={
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-brand-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
            </svg>
          }
        >
          <div className="h-72 -mx-2 sm:-mx-4">
            {expenses.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={expenseChartData} margin={{ top: 15, right: 15, bottom: 50, left: 15 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#374151" opacity={0.3} />
                  <XAxis 
                    dataKey="name" 
                    stroke="#9CA3AF" 
                    tick={{ fontSize: 11, fill: '#9CA3AF' }}
                    angle={-45}
                    textAnchor="end"
                    height={50}
                  />
                  <YAxis 
                    stroke="#9CA3AF" 
                    tick={{ fontSize: 11, fill: '#9CA3AF' }}
                    tickFormatter={(value) => formatCurrency(value, currency)}
                  />
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: '#1F2937', 
                      border: '1px solid #374151',
                      borderRadius: '8px',
                      color: '#F9FAFB',
                      fontSize: '13px',
                      fontWeight: '500'
                    }}
                    formatter={(value: number) => [formatCurrency(value, currency), 'Amount']}
                    labelStyle={{ color: '#D1D5DB' }}
                  />
                  <Bar dataKey="amount" radius={[6, 6, 0, 0]}>
                    {expenseChartData.map((_, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-full">
                <div className="text-center">
                  <div className="w-16 h-16 mx-auto mb-4 bg-gradient-to-br from-brand-primary/20 to-brand-secondary/20 rounded-xl flex items-center justify-center">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 text-brand-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                    </svg>
                  </div>
                  <h3 className="text-base font-semibold text-white mb-2">No Expenses Yet</h3>
                  <p className="text-dark-text-secondary text-sm mb-3">Start tracking your expenses to see insights</p>
                  <button 
                    onClick={onAddExpenseClick}
                    className="bg-brand-primary hover:bg-brand-secondary text-white font-semibold py-2 px-3 rounded-lg transition-colors text-sm"
                  >
                    Add First Expense
                  </button>
                </div>
              </div>
            )}
          </div>
          
          <button 
            onClick={() => setActiveTab(Tab.Analysis)} 
            className="mt-4 w-full bg-gradient-to-r from-dark-border to-dark-border/50 hover:from-brand-primary/50 hover:to-brand-secondary/50 text-white font-semibold py-2.5 px-3 rounded-lg transition-all duration-300 text-sm touch-manipulation hover:shadow-lg transform hover:scale-[1.02]"
          >
            View Analysis
          </button>
        </DashboardCard>
      </div>
    </div>
  );
};

export default Dashboard;
