import React from 'react';
import { User } from 'firebase/auth';
import { PieChart, Pie, Tooltip, ResponsiveContainer, Cell } from 'recharts';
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
  <div className={`bg-dark-card/50 backdrop-blur-sm rounded-lg p-2.5 sm:p-3 lg:p-4 shadow-lg border border-dark-border/50 flex flex-col min-h-0 hover:shadow-xl transition-all duration-300 ${className}`}>
    <div className="flex items-center space-x-2 mb-2.5 sm:mb-3">
      {icon && (
        <div className="p-1 sm:p-1.5 bg-brand-primary/10 rounded-md">
          {icon}
        </div>
      )}
      <h3 className="text-sm sm:text-base lg:text-lg font-bold text-white">{title}</h3>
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
  
  // Calculate net worth: just the total balance from all accounts
  const totalBalance = accounts.reduce((sum, account) => sum + account.balance, 0);
  
  // Helper function to parse dates more robustly
  const parseDate = (dateString: string): Date | null => {
    try {
      // Handle different date formats
      let date: Date;
      
      // Try parsing as ISO string first
      date = new Date(dateString);
      
      // If that fails, try other common formats
      if (isNaN(date.getTime())) {
        // Try parsing as MM/DD/YYYY or similar
        const parts = dateString.split(/[\/\-]/);
        if (parts.length === 3) {
          // Assume format is MM/DD/YYYY or YYYY-MM-DD
          if (parts[0].length === 4) {
            // YYYY-MM-DD format
            date = new Date(parseInt(parts[0]), parseInt(parts[1]) - 1, parseInt(parts[2]));
          } else {
            // MM/DD/YYYY format
            date = new Date(parseInt(parts[2]), parseInt(parts[0]) - 1, parseInt(parts[1]));
          }
        }
      }
      
      // Final validation
      if (isNaN(date.getTime())) {
        return null;
      }
      
      return date;
    } catch (error) {
      console.error('Error parsing date:', dateString, error);
      return null;
    }
  };

  // Helper function to check if a date is in the current month
  const isInCurrentMonth = (dateString: string): boolean => {
    const expenseDate = parseDate(dateString);
    if (!expenseDate) return false;
    
    const currentDate = new Date();
    const currentMonth = currentDate.getMonth();
    const currentYear = currentDate.getFullYear();
    
    return expenseDate.getMonth() === currentMonth && 
           expenseDate.getFullYear() === currentYear;
  };

  // Calculate current month expenses
  const currentMonthExpenses = expenses.filter(expense => 
    isInCurrentMonth(expense.date) && expense.type === 'paid'
  );
  const totalCurrentMonthExpenses = currentMonthExpenses.reduce((sum, expense) => sum + expense.amount, 0);
  
  // Calculate current month income
  const currentMonthIncome = expenses.filter(expense => 
    isInCurrentMonth(expense.date) && expense.type === 'received'
  );
  const totalCurrentMonthIncome = currentMonthIncome.reduce((sum, expense) => sum + expense.amount, 0);
  
  // Calculate total days in current month
  const getTotalDaysInMonth = () => {
    const now = new Date();
    const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    return endOfMonth.getDate(); // Total days in month (28, 30, or 31)
  };
  
  // Calculate days elapsed in current month
  const getCurrentMonthProgress = () => {
    const now = new Date();
    const currentDay = now.getDate();
    const totalDaysInMonth = getTotalDaysInMonth();
    
    return Math.min(currentDay, totalDaysInMonth);
  };
  
  const totalDaysInMonth = getTotalDaysInMonth();
  const daysElapsed = getCurrentMonthProgress();
  
  // Calculate averages:
  // - Expense: for days that have passed (more realistic current spending)
  // - Income: for complete month (better monthly projection)
  const averageDailyExpense = daysElapsed > 0 ? totalCurrentMonthExpenses / daysElapsed : 0;
  const averageDailyIncome = totalDaysInMonth > 0 ? totalCurrentMonthIncome / totalDaysInMonth : 0;
  


  // Use the already calculated current month expenses
  const thisMonthExpenses = totalCurrentMonthExpenses;

  const expenseChartData = expenses.filter(expense => expense.type === 'paid').reduce((acc, expense) => {
    const category = acc.find(item => item.name === expense.category);
    if (category) {
      category.amount += expense.amount;
    } else {
      acc.push({ name: expense.category, amount: expense.amount });
    }
    return acc;
  }, [] as {name: string, amount: number}[]).slice(0, 6);

  return (
    <div className="animate-fade-in space-y-4 lg:space-y-5">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3 sm:gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black text-white leading-tight">
            Welcome back, {user?.displayName || user?.email?.split('@')[0] || 'there'}! 👋
          </h1>
          <p className="text-sm text-dark-text-secondary mt-1">
            {new Date().toLocaleDateString('en-US', { 
              weekday: 'long', 
              year: 'numeric', 
              month: 'long', 
              day: 'numeric' 
            })}
          </p>
        </div>
        
        {/* Quick Actions */}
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

      {/* Quick Stats - Mobile Optimized Grid */}
      <div className="grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-4">
        <div className="bg-gradient-to-br from-red-500/20 to-red-600/10 border border-red-500/20 rounded-lg p-2.5 sm:p-3 shadow-md backdrop-blur-sm">
          <div className="flex items-center space-x-1.5 sm:space-x-2">
            <div className="p-1 sm:p-1.5 bg-red-500/20 rounded-md flex-shrink-0">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3 sm:h-4 sm:w-4 text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1" />
              </svg>
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs text-dark-text-secondary truncate">Avg Daily Expense</p>
              <p className="text-sm sm:text-base font-bold text-white truncate">{formatCurrency(averageDailyExpense, currency)}</p>
              <p className="text-xs text-red-200/70">({daysElapsed} days)</p>
            </div>
          </div>
        </div>

        <div className="bg-gradient-to-br from-green-500/20 to-green-600/10 border border-green-500/20 rounded-lg p-2.5 sm:p-3 shadow-md backdrop-blur-sm">
          <div className="flex items-center space-x-1.5 sm:space-x-2">
            <div className="p-1 sm:p-1.5 bg-green-500/20 rounded-md flex-shrink-0">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3 sm:h-4 sm:w-4 text-green-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
              </svg>
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs text-dark-text-secondary truncate">Avg Daily Income</p>
              <p className="text-sm sm:text-base font-bold text-white truncate">{formatCurrency(averageDailyIncome, currency)}</p>
              <p className="text-xs text-green-200/70">({totalDaysInMonth} days)</p>
            </div>
          </div>
        </div>

        <div className="bg-gradient-to-br from-purple-500/20 to-purple-600/10 border border-purple-500/20 rounded-lg p-2.5 sm:p-3 shadow-md backdrop-blur-sm">
          <div className="flex items-center space-x-1.5 sm:space-x-2">
            <div className="p-1 sm:p-1.5 bg-purple-500/20 rounded-md flex-shrink-0">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3 sm:h-4 sm:w-4 text-purple-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1" />
              </svg>
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs text-dark-text-secondary truncate">Total Balance</p>
              <p className="text-sm sm:text-base font-bold text-white truncate">{formatCurrency(totalBalance, currency)}</p>
            </div>
          </div>
        </div>

        <div className="bg-gradient-to-br from-orange-500/20 to-orange-600/10 border border-orange-500/20 rounded-lg p-2.5 sm:p-3 shadow-md backdrop-blur-sm">
          <div className="flex items-center space-x-1.5 sm:space-x-2">
            <div className="p-1 sm:p-1.5 bg-orange-500/20 rounded-md flex-shrink-0">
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

      {/* Main Content Grid - Mobile Optimized */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-2.5 sm:gap-3 lg:gap-4">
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
              <div className="space-y-2 max-h-48 sm:max-h-56 lg:max-h-72 overflow-y-auto scrollbar-thin scrollbar-thumb-dark-border scrollbar-track-transparent">
                {pendingTasks.map(task => (
                  <div key={task.id} className="flex items-center justify-between p-2.5 sm:p-3 bg-dark-bg/30 rounded-lg hover:bg-dark-bg/50 transition-all duration-200 touch-manipulation group border border-dark-border/30">
                    <span className="text-dark-text-secondary pr-2 flex-1 text-xs sm:text-sm group-hover:text-white transition-colors overflow-hidden">{task.text}</span>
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
              <div className="flex items-center justify-center h-full min-h-[160px] sm:min-h-[180px] lg:min-h-[200px]">
                <div className="text-center">
                  <div className="w-12 h-12 sm:w-16 sm:h-16 mx-auto mb-3 sm:mb-4 bg-gradient-to-br from-brand-primary/20 to-brand-secondary/20 rounded-xl flex items-center justify-center">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 sm:h-8 sm:w-8 text-brand-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </div>
                  <h3 className="text-sm sm:text-base font-semibold text-white mb-1">All caught up!</h3>
                  <p className="text-dark-text-secondary text-xs sm:text-sm">No pending tasks. Great job!</p>
                </div>
              </div>
            )}
          </div>
          
          <button 
            onClick={() => setActiveTab(Tab.Tasks)} 
            className="mt-3 sm:mt-4 w-full bg-gradient-to-r from-dark-border to-dark-border/50 hover:from-brand-primary/50 hover:to-brand-secondary/50 text-white font-semibold py-2 sm:py-2.5 px-3 rounded-lg transition-all duration-300 text-sm touch-manipulation hover:shadow-lg transform hover:scale-[1.02] active:scale-[0.98]"
          >
            Manage Tasks
          </button>
        </DashboardCard>

        {/* Expense Overview Section */}
        <DashboardCard 
          title="Expense Overview" 
          className="order-2 lg:order-2"
          icon={
            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 sm:h-5 sm:w-5 text-brand-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
            </svg>
          }
        >
          <div className="h-52 sm:h-60 lg:h-72 -mx-2 sm:-mx-3 lg:-mx-4 chart-container">
            {expenses.length > 0 ? (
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
                      borderRadius: '8px',
                      color: '#F9FAFB',
                      fontSize: '12px',
                      fontWeight: '500'
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-full">
                <div className="text-center">
                  <div className="w-12 h-12 sm:w-16 sm:h-16 mx-auto mb-3 sm:mb-4 bg-gradient-to-br from-brand-primary/20 to-brand-secondary/20 rounded-xl flex items-center justify-center">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 sm:h-8 sm:w-8 text-brand-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                    </svg>
                  </div>
                  <h3 className="text-sm sm:text-base font-semibold text-white mb-2">No Expenses Yet</h3>
                  <p className="text-dark-text-secondary text-xs sm:text-sm mb-3">Start tracking your expenses to see insights</p>
                  <button 
                    onClick={onAddExpenseClick}
                    className="bg-brand-primary hover:bg-brand-secondary text-white font-semibold py-2 px-3 rounded-lg transition-colors text-sm active:scale-95"
                  >
                    Add First Expense
                  </button>
                </div>
              </div>
            )}
          </div>
          
          <button 
            onClick={() => setActiveTab(Tab.Analysis)} 
            className="mt-3 sm:mt-4 w-full bg-gradient-to-r from-dark-border to-dark-border/50 hover:from-brand-primary/50 hover:to-brand-secondary/50 text-white font-semibold py-2 sm:py-2.5 px-3 rounded-lg transition-all duration-300 text-sm touch-manipulation hover:shadow-lg transform hover:scale-[1.02] active:scale-[0.98]"
          >
            View Analysis
          </button>
        </DashboardCard>
      </div>
    </div>
  );
};

export default Dashboard;
