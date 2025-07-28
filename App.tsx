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

const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<Tab>(Tab.Dashboard);
  const [isExpenseModalOpen, setIsExpenseModalOpen] = useState(false);
  
  // App State
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [dataLoading, setDataLoading] = useState(true);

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
    
    // Update account balance
    const accountDocRef = doc(db, `users/${user.uid}/accounts`, newExpenseData.accountId);
    const newBalance = account.balance - newExpenseData.amount;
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

    // Refund account balance
    const accountDocRef = doc(db, `users/${user.uid}/accounts`, expenseToDelete.accountId);
    const account = accounts.find(acc => acc.id === expenseToDelete.accountId);
    if (account) {
        const newBalance = account.balance + expenseToDelete.amount;
        await updateDoc(accountDocRef, { balance: newBalance });
        setAccounts(prev => prev.map(a => a.id === expenseToDelete.accountId ? { ...a, balance: newBalance } : a));
    }
  };

  const renderContent = () => {
    if (dataLoading) {
      return <div className="flex justify-center items-center h-full"><LoadingSpinner /></div>;
    }
    switch (activeTab) {
      case Tab.Dashboard:
        return <Dashboard tasks={tasks} expenses={expenses} setActiveTab={setActiveTab} onAddExpenseClick={() => setIsExpenseModalOpen(true)} />;
      case Tab.Accounts:
        return <Accounts user={user!} accounts={accounts} setAccounts={setAccounts} expenses={expenses} />;
      case Tab.Transactions:
        return <Transactions expenses={expenses} deleteExpense={deleteExpense} onAddExpenseClick={() => setIsExpenseModalOpen(true)} />;
      case Tab.Analysis:
        return <Analysis user={user!} expenses={expenses} />;
      case Tab.Wardrobe:
        return <Wardrobe user={user!} wardrobe={wardrobe} setWardrobe={setWardrobe} />;
      case Tab.Tasks:
        return <Tasks user={user!} tasks={tasks} setTasks={setTasks}/>;
      case Tab.Planner:
        return <Planner allData={{accounts, expenses, tasks, wardrobe, userImage: !!userImage }}/>;
      case Tab.Settings:
        return <Settings user={user!} />;
      default:
        return <Dashboard tasks={tasks} expenses={expenses} setActiveTab={setActiveTab} onAddExpenseClick={() => setIsExpenseModalOpen(true)} />;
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
      <div className="min-h-screen bg-dark-bg text-dark-text-primary font-sans flex">
        <ExpenseModal 
          isOpen={isExpenseModalOpen}
          onClose={() => setIsExpenseModalOpen(false)}
          onAddExpense={addExpense}
          accounts={accounts}
        />
        <nav className="w-20 lg:w-64 bg-dark-card flex flex-col border-r border-dark-border fixed h-full z-10">
          <div className="p-4">
            <div className="flex items-center justify-center lg:justify-start w-full mb-10">
               <svg className="w-10 h-10 text-brand-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
              </svg>
              <h1 className="hidden lg:block ml-3 text-2xl font-bold text-white">Manager</h1>
            </div>
          </div>
          <div className="flex-1 overflow-y-auto px-4 pb-4">
            <div className="flex flex-col space-y-2 w-full">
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
          </div>
          <div className="p-4 border-t border-dark-border">
            <button onClick={() => auth.signOut()} className="w-full flex items-center p-3 rounded-lg transition-colors duration-200 text-dark-text-secondary hover:bg-red-500/50 hover:text-white">
               <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
              </svg>
              <span className="hidden lg:inline ml-4 font-semibold">Sign Out</span>
            </button>
          </div>
        </nav>
        <main className="flex-1 ml-20 lg:ml-64 p-6 lg:p-10 overflow-auto">
          <ErrorBoundary>
            {renderContent()}
          </ErrorBoundary>
        </main>
      </div>
    </ErrorBoundary>
  );
};

export default App;