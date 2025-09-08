import React, { useState, useEffect } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { collection, doc, getDocs, addDoc, deleteDoc, updateDoc, query, orderBy } from 'firebase/firestore';
import { auth, db } from './services/firebase';

import { TABS, Tab } from './constants';
import TabButton from './components/TabButton';
import Dashboard from './components/Dashboard';
import Tasks from './components/Tasks';
import Accounts from './components/Accounts';
import Transactions from './components/Transactions';
import Analysis from './components/Analysis';
import Settings from './components/Settings';
import ExpenseModal from './components/ExpenseModal';
import Login from './components/Login';
import LoadingSpinner from './components/LoadingSpinner';
import ErrorBoundary from './components/ErrorBoundary';

import { Expense, Account, Task } from './types';
import { useUserPreferences } from './hooks/useUserPreferences';

const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<Tab>(Tab.Dashboard);
  const [isExpenseModalOpen, setIsExpenseModalOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  
  // App State
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [dataLoading, setDataLoading] = useState(true);

  // User preferences
  const { preferences } = useUserPreferences(user);

  // Data State
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  
  // Auth listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthLoading(false);
    });
    return () => unsubscribe();
  }, []);

  // Data fetcher
  useEffect(() => {
    if (!user) {
      setDataLoading(false);
      // Clear data on logout
      setAccounts([]);
      setExpenses([]);
      setTasks([]);
      return;
    }

    const fetchData = async () => {
      try {
        setDataLoading(true);
        // User-specific collections
        const accountsQuery = query(collection(db, `users/${user.uid}/accounts`));
        const expensesQuery = query(collection(db, `users/${user.uid}/expenses`), orderBy('date', 'desc'));
        const tasksQuery = query(collection(db, `users/${user.uid}/tasks`));
        
        const [accountsSnap, expensesSnap, tasksSnap] = await Promise.all([
            getDocs(accountsQuery),
            getDocs(expensesQuery),
            getDocs(tasksQuery),
        ]);
        
        setAccounts(accountsSnap.docs.map(doc => {
          const data = doc.data();
          return { 
            ...data, 
            id: doc.id,
            isDefault: data.isDefault || false
          } as Account;
        }));
        setExpenses(expensesSnap.docs.map(doc => {
          const data = doc.data();
          return { 
            ...data, 
            id: doc.id,
            typeCategory: data.typeCategory || 'needs' // Default to 'needs' for existing expenses
          } as Expense;
        }));
        setTasks(tasksSnap.docs.map(doc => {
          const data = doc.data();
          return { 
            ...data, 
            id: doc.id,
            priority: data.priority || 'medium',
            description: data.description || '',
            createdAt: data.createdAt || new Date().toISOString(),
            updatedAt: data.updatedAt || new Date().toISOString(),
            comments: data.comments || []
          } as Task;
        }));

      } catch (error) {
        console.error("Error fetching data from Firestore:", error);
      } finally {
        setDataLoading(false);
      }
    };
    
    fetchData();
  }, [user]);

  // Data mutation functions
  const addExpense = async (newExpenseData: Omit<Expense, 'id' | 'accountName'>) => {
    if (!user) return;
    
    try {
      const account = accounts.find(acc => acc.id === newExpenseData.accountId);
      const expenseData = {
        ...newExpenseData,
        accountName: account?.name || 'Unknown Account'
      };
      
      const docRef = await addDoc(collection(db, `users/${user.uid}/expenses`), expenseData);
      const newExpense = { ...expenseData, id: docRef.id };
      
      setExpenses(prev => [newExpense, ...prev]);
      
      // Update account balance
      if (account) {
        const newBalance = newExpenseData.type === 'paid' 
          ? account.balance - newExpenseData.amount
          : account.balance + newExpenseData.amount;
        
        await updateDoc(doc(db, `users/${user.uid}/accounts`, account.id), {
          balance: newBalance
        });
        
        setAccounts(prev => prev.map(acc => 
          acc.id === account.id ? { ...acc, balance: newBalance } : acc
        ));
      }
      
      setIsExpenseModalOpen(false);
      setEditingExpense(null);
    } catch (error) {
      console.error("Error adding expense:", error);
    }
  };

  const updateExpense = async (expenseId: string, updatedData: Partial<Expense>) => {
    if (!user) return;
    
    try {
      const expense = expenses.find(exp => exp.id === expenseId);
      if (!expense) return;
      
      // Update expense
      await updateDoc(doc(db, `users/${user.uid}/expenses`, expenseId), updatedData);
      
      // Update local state
      setExpenses(prev => prev.map(exp => 
        exp.id === expenseId ? { ...exp, ...updatedData } : exp
      ));
      
      // Handle account balance changes if amount or type changed
      if (updatedData.amount !== undefined || updatedData.type !== undefined) {
        const account = accounts.find(acc => acc.id === expense.accountId);
        if (account) {
          let balanceChange = 0;
          
          // Remove old expense impact
          if (expense.type === 'paid') {
            balanceChange += expense.amount;
          } else {
            balanceChange -= expense.amount;
          }
          
          // Add new expense impact
          const newType = updatedData.type || expense.type;
          const newAmount = updatedData.amount || expense.amount;
          
          if (newType === 'paid') {
            balanceChange -= newAmount;
          } else {
            balanceChange += newAmount;
          }
          
          const newBalance = account.balance + balanceChange;
          
          await updateDoc(doc(db, `users/${user.uid}/accounts`, account.id), {
            balance: newBalance
          });
          
          setAccounts(prev => prev.map(acc => 
            acc.id === account.id ? { ...acc, balance: newBalance } : acc
          ));
        }
      }
      
      setIsExpenseModalOpen(false);
      setEditingExpense(null);
    } catch (error) {
      console.error("Error updating expense:", error);
    }
  };

  const deleteExpense = async (expenseId: string) => {
    if (!user) return;
    
    try {
      const expense = expenses.find(exp => exp.id === expenseId);
      if (!expense) return;
      
      // Delete expense
      await deleteDoc(doc(db, `users/${user.uid}/expenses`, expenseId));
      
      // Update local state
      setExpenses(prev => prev.filter(exp => exp.id !== expenseId));
      
      // Update account balance
      const account = accounts.find(acc => acc.id === expense.accountId);
      if (account) {
        const newBalance = expense.type === 'paid' 
          ? account.balance + expense.amount
          : account.balance - expense.amount;
        
        await updateDoc(doc(db, `users/${user.uid}/accounts`, account.id), {
          balance: newBalance
        });
        
        setAccounts(prev => prev.map(acc => 
          acc.id === account.id ? { ...acc, balance: newBalance } : acc
        ));
      }
    } catch (error) {
      console.error("Error deleting expense:", error);
    }
  };



  const renderContent = () => {
    if (!user) return null;
    
    switch (activeTab) {
      case Tab.Dashboard:
        return (
          <Dashboard
            tasks={tasks}
            expenses={expenses}
            accounts={accounts}
            setActiveTab={setActiveTab}
            onAddExpenseClick={() => setIsExpenseModalOpen(true)}
            currency={preferences?.currency || 'INR'}
            user={user}
          />
        );
      case Tab.Tasks:
        return (
          <Tasks
            user={user}
            tasks={tasks}
            setTasks={setTasks}
          />
        );
      case Tab.Accounts:
        return (
          <Accounts
            user={user}
            accounts={accounts}
            setAccounts={setAccounts}
            expenses={expenses}
            currency={preferences?.currency || 'INR'}
          />
        );
      case Tab.Transactions:
        return (
          <Transactions
            expenses={expenses}
            deleteExpense={deleteExpense}
            onAddExpenseClick={() => setIsExpenseModalOpen(true)}
            onEditExpense={(expense) => {
              setEditingExpense(expense);
              setIsExpenseModalOpen(true);
            }}
            currency={preferences?.currency || 'INR'}
            accounts={accounts}
          />
        );
      case Tab.Analysis:
        return (
          <Analysis
            user={user}
            expenses={expenses}
            accounts={accounts}
            currency={preferences?.currency || 'INR'}
          />
        );
      case Tab.Settings:
        return (
          <Settings
            user={user}
          />
        );
      default:
        return <Dashboard
          tasks={tasks}
          expenses={expenses}
          accounts={accounts}
          setActiveTab={setActiveTab}
          onAddExpenseClick={() => setIsExpenseModalOpen(true)}
          currency={preferences?.currency || 'INR'}
          user={user}
        />;
    }
  };

  if (authLoading || dataLoading) {
    return <div className="flex justify-center items-center min-h-screen"><LoadingSpinner /></div>;
  }

  if (!user) {
    return <Login />;
  }

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-dark-bg text-dark-text-primary font-sans overflow-x-hidden">
        <ExpenseModal 
          isOpen={isExpenseModalOpen}
          onClose={() => {
            setIsExpenseModalOpen(false);
            setEditingExpense(null);
          }}
          onAddExpense={addExpense}
          onUpdateExpense={updateExpense}
          editingExpense={editingExpense}
          accounts={accounts}
          currency={preferences?.currency || 'INR'}
        />
        
        {/* Header - Mobile Only */}
        <header className="lg:hidden bg-dark-card/50 backdrop-blur-sm border-b border-dark-border sticky top-0 z-10">
          <div className="px-2.5 sm:px-3 lg:px-4 xl:px-5 py-2.5 sm:py-3 lg:py-4">
            <div className="flex items-center justify-between">
              {/* Logo and Title - Mobile Optimized */}
              <div className="flex items-center space-x-2 sm:space-x-3">
                <div className="p-1.5 sm:p-2 bg-brand-primary/10 rounded-lg">
                  <svg className="w-5 h-5 sm:w-6 sm:h-6 text-brand-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                  </svg>
                </div>
                <div className="hidden sm:block">
                  <h1 className="text-lg xl:text-xl font-bold text-white">Shree</h1>
                  <p className="text-xs text-dark-text-secondary">Life Manager</p>
                </div>
                <div className="sm:hidden">
                  <h1 className="text-base font-bold text-white">Shree</h1>
                </div>
              </div>
              
              {/* User Menu - Mobile Optimized */}
              <div className="flex items-center space-x-2 sm:space-x-3">
                <div className="hidden sm:flex items-center space-x-2">
                  <span className="text-sm text-dark-text-secondary">
                    {user?.displayName || user?.email?.split('@')[0] || 'User'}
                  </span>
                </div>
                <button 
                  onClick={() => auth.signOut()} 
                  className="p-1.5 sm:p-2 bg-red-500/10 hover:bg-red-500/20 text-red-400 rounded-lg transition-all duration-200 touch-manipulation active:scale-95"
                  title="Sign Out"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 sm:h-5 sm:w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                  </svg>
                </button>
              </div>
            </div>
          </div>
        </header>

        <div className="flex min-h-screen">
          {/* Desktop Sidebar - Enhanced */}
          <aside className="hidden lg:flex w-56 xl:w-64 bg-dark-card flex-col border-r border-dark-border fixed h-full z-20 shadow-xl">
            {/* Sidebar Header */}
            <div className="p-4 xl:p-5 border-b border-dark-border">
              <div className="flex items-center space-x-3">
                <div className="p-2 bg-brand-primary/10 rounded-xl">
                  <svg className="w-6 h-6 text-brand-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                  </svg>
                </div>
                <div>
                  <h1 className="text-lg xl:text-xl font-bold text-white">Shree</h1>
                  <p className="text-xs text-dark-text-secondary">Life Manager</p>
                </div>
              </div>
            </div>

            {/* Navigation */}
            <nav className="flex-1 overflow-y-auto py-4 px-3 xl:px-4">
              <div className="space-y-1">
                {TABS.map((tab) => (
                  <TabButton
                    key={tab.id}
                    label={tab.label}
                    icon={tab.icon}
                    isActive={activeTab === tab.id}
                    onClick={() => setActiveTab(tab.id)}
                  />
                ))}
              </div>
            </nav>

            {/* Sidebar Footer */}
            <div className="p-3 xl:p-4 border-t border-dark-border">
              <button 
                onClick={() => auth.signOut()} 
                className="w-full flex items-center space-x-2 p-2.5 xl:p-3 rounded-lg transition-all duration-200 text-dark-text-secondary hover:bg-red-500/10 hover:text-red-400 group"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 group-hover:scale-110 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                </svg>
                <span className="font-semibold text-sm">Sign Out</span>
              </button>
            </div>
          </aside>

          {/* Mobile Bottom Navigation - Enhanced */}
          <nav className="lg:hidden fixed bottom-0 left-0 right-0 bg-dark-card/95 backdrop-blur-sm border-t border-dark-border z-30 shadow-2xl mobile-nav">
            <div className="px-2 py-3 sm:px-3 sm:py-4">
              <div className="flex justify-around items-center">
                {TABS.map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex flex-col items-center p-2 sm:p-3 rounded-lg transition-all duration-200 touch-manipulation min-w-0 flex-1 mx-1 ${
                      activeTab === tab.id 
                        ? 'text-brand-primary bg-brand-primary/15 shadow-lg transform scale-105' 
                        : 'text-dark-text-secondary hover:text-white hover:bg-dark-border/50'
                    }`}
                  >
                    <div className={`transition-transform duration-200 ${activeTab === tab.id ? 'scale-110' : ''}`}>
                      {tab.icon}
                    </div>
                  </button>
                ))}
              </div>
            </div>
            
            {/* Safe area for newer phones */}
            <div className="h-safe-area-inset-bottom bg-dark-card"></div>
          </nav>

          {/* Main Content - Enhanced Mobile */}
          <main className="flex-1 lg:ml-56 xl:ml-64 min-h-screen">
            <div className="p-2.5 sm:p-3 lg:p-4 xl:p-5 pb-20 sm:pb-24 lg:pb-6">
              <div className="max-w-7xl mx-auto">
                <ErrorBoundary>
                  {renderContent()}
                </ErrorBoundary>
              </div>
            </div>
          </main>
        </div>
      </div>
    </ErrorBoundary>
  );
};

export default App;