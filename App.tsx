import React, { useState, useEffect } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { collection, doc, getDocs, addDoc, deleteDoc, updateDoc, query, orderBy } from 'firebase/firestore';
import { auth, db } from './services/firebase';

import { TABS, Tab } from './constants';
import TabButton from './components/TabButton';
import Dashboard from './components/Dashboard';
import Wardrobe from './components/Wardrobe';
import Tasks from './components/Tasks';
import Planner from './components/Planner';
import Accounts from './components/Accounts';
import Transactions from './components/Transactions';
import Analysis from './components/Analysis';
import Settings from './components/Settings';
import ExpenseModal from './components/ExpenseModal';
import Login from './components/Login';
import LoadingSpinner from './components/LoadingSpinner';
import ErrorBoundary from './components/ErrorBoundary';

import { Expense, Account, Task, ClothingItem } from './types';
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
  const [wardrobe, setWardrobe] = useState<ClothingItem[]>([]);
  const [userImage, setUserImage] = useState<string>('');
  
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
      setWardrobe([]);
      setUserImage('');
      return;
    }

    const fetchData = async () => {
      try {
        setDataLoading(true);
        // User-specific collections
        const accountsQuery = query(collection(db, `users/${user.uid}/accounts`));
        const expensesQuery = query(collection(db, `users/${user.uid}/expenses`), orderBy('date', 'desc'));
        const tasksQuery = query(collection(db, `users/${user.uid}/tasks`));
        const wardrobeQuery = query(collection(db, `users/${user.uid}/wardrobe`));
        
        const [accountsSnap, expensesSnap, tasksSnap, wardrobeSnap] = await Promise.all([
            getDocs(accountsQuery),
            getDocs(expensesQuery),
            getDocs(tasksQuery),
            getDocs(wardrobeQuery),
        ]);
        
        setAccounts(accountsSnap.docs.map(doc => ({ ...doc.data(), id: doc.id } as Account)));
        setExpenses(expensesSnap.docs.map(doc => ({ ...doc.data(), id: doc.id } as Expense)));
        setTasks(tasksSnap.docs.map(doc => ({ ...doc.data(), id: doc.id } as Task)));
        setWardrobe(wardrobeSnap.docs.map(doc => ({ ...doc.data(), id: doc.id } as ClothingItem)));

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
    if(!user) return;
    const account = accounts.find(acc => acc.id === newExpenseData.accountId);
    if (!account) return;

    const newExpense: Omit<Expense, 'id'> = {
        ...newExpenseData,
        accountName: account.name,
    };
    
    const expenseColRef = collection(db, `users/${user.uid}/expenses`);
    const newDocRef = await addDoc(expenseColRef, newExpense);
    setExpenses(prev => [{ ...newExpense, id: newDocRef.id }, ...prev]);
    
    // Update account balance: add for income, subtract for expenses
    const accountDocRef = doc(db, `users/${user.uid}/accounts`, newExpenseData.accountId);
    const balanceChange = newExpenseData.type === 'received' ? newExpenseData.amount : -newExpenseData.amount;
    const newBalance = account.balance + balanceChange;
    await updateDoc(accountDocRef, { balance: newBalance });
    setAccounts(prev => prev.map(a => a.id === newExpenseData.accountId ? { ...a, balance: newBalance } : a));
  };

  const deleteExpense = async (id: string) => {
    if (!user || !window.confirm("Are you sure you want to delete this transaction?")) return;

    const expenseToDelete = expenses.find(exp => exp.id === id);
    if (!expenseToDelete) return;
    
    // Delete expense doc
    const expenseDocRef = doc(db, `users/${user.uid}/expenses`, id);
    await deleteDoc(expenseDocRef);
    setExpenses(prev => prev.filter(exp => exp.id !== id));

    // Reverse the transaction effect on account balance
    const accountDocRef = doc(db, `users/${user.uid}/accounts`, expenseToDelete.accountId);
    const account = accounts.find(acc => acc.id === expenseToDelete.accountId);
    if (account) {
        // Reverse the transaction: subtract income, add back expenses
        const balanceChange = expenseToDelete.type === 'received' ? -expenseToDelete.amount : expenseToDelete.amount;
        const newBalance = account.balance + balanceChange;
        await updateDoc(accountDocRef, { balance: newBalance });
        setAccounts(prev => prev.map(a => a.id === expenseToDelete.accountId ? { ...a, balance: newBalance } : a));
    }
  };

  const updateExpense = async (id: string, updatedExpenseData: Omit<Expense, 'id' | 'accountName'>) => {
    if (!user) return;
    
    const oldExpense = expenses.find(exp => exp.id === id);
    if (!oldExpense) return;
    
    const newAccount = accounts.find(acc => acc.id === updatedExpenseData.accountId);
    if (!newAccount) return;

    const updatedExpense: Omit<Expense, 'id'> = {
      ...updatedExpenseData,
      accountName: newAccount.name,
    };

    // Update expense document
    const expenseDocRef = doc(db, `users/${user.uid}/expenses`, id);
    await updateDoc(expenseDocRef, updatedExpense);
    setExpenses(prev => prev.map(exp => exp.id === id ? { ...updatedExpense, id } : exp));

    // Update account balances if necessary
    if (oldExpense.accountId !== updatedExpenseData.accountId || oldExpense.amount !== updatedExpenseData.amount || oldExpense.type !== updatedExpenseData.type) {
      // Revert old transaction effect
      const oldAccount = accounts.find(acc => acc.id === oldExpense.accountId);
      if (oldAccount) {
        const revertedBalance = oldExpense.type === 'paid' ? oldAccount.balance + oldExpense.amount : oldAccount.balance - oldExpense.amount;
        const oldAccountRef = doc(db, `users/${user.uid}/accounts`, oldExpense.accountId);
        await updateDoc(oldAccountRef, { balance: revertedBalance });
        setAccounts(prev => prev.map(a => a.id === oldExpense.accountId ? { ...a, balance: revertedBalance } : a));
      }

      // Apply new transaction effect
      const newBalance = updatedExpenseData.type === 'paid' ? newAccount.balance - updatedExpenseData.amount : newAccount.balance + updatedExpenseData.amount;
      const newAccountRef = doc(db, `users/${user.uid}/accounts`, updatedExpenseData.accountId);
      await updateDoc(newAccountRef, { balance: newBalance });
      setAccounts(prev => prev.map(a => a.id === updatedExpenseData.accountId ? { ...a, balance: newBalance } : a));
    }
  };

  const handleEditExpense = (expense: Expense) => {
    setEditingExpense(expense);
    setIsExpenseModalOpen(true);
  };

  const renderContent = () => {
    if (dataLoading) {
      return <div className="flex justify-center items-center h-full"><LoadingSpinner /></div>;
    }
    
    const currency = preferences?.currency || 'INR';
    
    switch (activeTab) {
      case Tab.Dashboard:
        return <Dashboard 
          tasks={tasks} 
          expenses={expenses} 
          accounts={accounts}
          currency={currency}
          setActiveTab={setActiveTab} 
          onAddExpenseClick={() => setIsExpenseModalOpen(true)} 
        />;
      case Tab.Accounts:
        return <Accounts user={user!} accounts={accounts} setAccounts={setAccounts} expenses={expenses} currency={currency} />;
      case Tab.Transactions:
        return <Transactions 
          expenses={expenses} 
          accounts={accounts}
          currency={currency}
          deleteExpense={deleteExpense} 
          onAddExpenseClick={() => setIsExpenseModalOpen(true)}
          onEditExpense={handleEditExpense}
        />;
      case Tab.Analysis:
        return <Analysis 
          user={user!} 
          expenses={expenses} 
          accounts={accounts}
          currency={currency}
        />;
      case Tab.Wardrobe:
        return <Wardrobe user={user!} wardrobe={wardrobe} setWardrobe={setWardrobe} />;
      case Tab.Tasks:
        return <Tasks user={user!} tasks={tasks} setTasks={setTasks}/>;
      case Tab.Planner:
        return <Planner allData={{accounts, expenses, tasks, wardrobe, userImage: !!userImage }}/>;
      case Tab.Settings:
        return <Settings user={user!} />;
      default:
        return <Dashboard 
          tasks={tasks} 
          expenses={expenses} 
          accounts={accounts}
          currency={currency}
          setActiveTab={setActiveTab} 
          onAddExpenseClick={() => setIsExpenseModalOpen(true)} 
        />;
    }
  };

  if (authLoading) {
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
        
        {/* Mobile Header - Enhanced */}
        <header className="lg:hidden bg-dark-card/95 backdrop-blur-sm border-b border-dark-border sticky top-0 z-30 shadow-lg">
          <div className="px-3 py-2 sm:px-4 sm:py-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <div className="p-1.5 bg-brand-primary/10 rounded-lg">
                  <svg className="w-5 h-5 text-brand-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                  </svg>
                </div>
                <div>
                  <h1 className="text-base sm:text-lg font-bold text-white">Shree</h1>
                  <p className="text-xs text-dark-text-secondary">Hi {user?.displayName || user?.email?.split('@')[0] || 'there'}! • {activeTab.replace(/([A-Z])/g, ' $1').trim()}</p>
                </div>
              </div>
              
              {/* User Actions - Mobile */}
              <div className="flex items-center space-x-1">
                {activeTab === Tab.Dashboard && (
                  <button 
                    onClick={() => setIsExpenseModalOpen(true)}
                    className="p-2 bg-brand-primary hover:bg-brand-secondary rounded-lg transition-colors touch-manipulation"
                    aria-label="Add Transaction"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                      <path fillRule="evenodd" d="M10 3a1 1 0 011 1v5h5a1 1 0 110 2h-5v5a1 1 0 11-2 0v-5H4a1 1 0 110-2h5V4a1 1 0 011-1z" clipRule="evenodd" />
                    </svg>
                  </button>
                )}
                <button 
                  onClick={() => auth.signOut()}
                  className="p-2 hover:bg-red-500/20 rounded-lg transition-colors touch-manipulation"
                  aria-label="Sign Out"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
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
          <nav className="lg:hidden fixed bottom-0 left-0 right-0 bg-dark-card/95 backdrop-blur-sm border-t border-dark-border z-30 shadow-2xl">
            <div className="px-2 py-1 sm:px-4 sm:py-2">
              <div className="flex justify-around items-center">
                {TABS.map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex flex-col items-center p-1.5 sm:p-2 rounded-lg transition-all duration-200 touch-manipulation min-w-0 flex-1 mx-0.5 ${
                      activeTab === tab.id 
                        ? 'text-brand-primary bg-brand-primary/15 shadow-lg transform scale-105' 
                        : 'text-dark-text-secondary hover:text-white hover:bg-dark-border/50'
                    }`}
                  >
                    <div className={`transition-transform duration-200 ${activeTab === tab.id ? 'scale-110' : ''}`}>
                      {tab.icon}
                    </div>
                    <span className="text-xs font-medium mt-0.5 truncate max-w-full">{tab.label}</span>
                  </button>
                ))}
              </div>
            </div>
            
            {/* Safe area for newer phones */}
            <div className="h-safe-area-inset-bottom bg-dark-card"></div>
          </nav>

          {/* Main Content - Enhanced */}
          <main className="flex-1 lg:ml-56 xl:ml-64 min-h-screen">
            <div className="p-3 sm:p-4 lg:p-5 xl:p-6 pb-24 sm:pb-28 lg:pb-6">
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