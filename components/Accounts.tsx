import React, { useState, useMemo } from 'react';
import { Account, Expense } from '../types';
import { getAccountAnalysis } from '../services/geminiService';
import { addDoc, collection, doc, updateDoc, writeBatch } from 'firebase/firestore';
import { db } from '../services/firebase';
import { User } from 'firebase/auth';
import { formatCurrency, getCurrencySymbol } from '../utils/currency';

const AccountModal: React.FC<{
    isOpen: boolean,
    onClose: () => void,
    onAddAccount: (account: Omit<Account, 'id'>) => void,
    currency?: string
}> = ({isOpen, onClose, onAddAccount, currency = 'INR'}) => {
    const [name, setName] = useState('');
    const [balance, setBalance] = useState('');

    if (!isOpen) return null;

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if(!name || balance === '' || parseFloat(balance) < 0) {
            alert("Please provide a valid name and initial balance.");
            return;
        }
        onAddAccount({ name, balance: parseFloat(balance), initialBalance: parseFloat(balance) });
        setName('');
        setBalance('');
        onClose();
    };

    return (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center z-50 p-0 sm:p-3" onClick={onClose}>
            <div className="bg-dark-card w-full sm:max-w-sm rounded-t-xl sm:rounded-xl shadow-2xl border-t border-dark-border sm:border max-h-screen overflow-y-auto" onClick={e => e.stopPropagation()}>
                <div className="sticky top-0 bg-dark-card/95 backdrop-blur-sm border-b border-dark-border px-3 py-2.5">
                    <div className="flex items-center justify-between">
                        <h2 className="text-base font-bold text-white">Add Account</h2>
                        <button 
                            onClick={onClose}
                            className="p-1.5 hover:bg-dark-border rounded-lg transition-all touch-manipulation"
                            aria-label="Close modal"
                        >
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-dark-text-secondary hover:text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                            </svg>
                        </button>
                    </div>
                </div>
                
                <form onSubmit={handleSubmit} className="p-3 space-y-3">{/* ...form content... */}
                    <div>
                        <label className="block text-xs font-semibold text-dark-text-primary uppercase tracking-wide mb-1.5">
                            Account Name *
                        </label>
                        <input 
                            type="text" 
                            placeholder="Checking, Savings, etc." 
                            value={name} 
                            onChange={e => setName(e.target.value)} 
                            className="w-full bg-dark-bg/50 border border-dark-border rounded-lg p-2.5 text-white placeholder-dark-text-secondary focus:outline-none focus:ring-2 focus:ring-brand-primary focus:border-brand-primary transition-all text-sm min-h-[40px]" 
                            required
                        />
                    </div>
                    
                    <div>
                        <label className="block text-xs font-semibold text-dark-text-primary uppercase tracking-wide mb-1.5">
                            Initial Balance ({getCurrencySymbol(currency)}) *
                        </label>
                        <input 
                            type="number" 
                            placeholder="0.00" 
                            value={balance} 
                            onChange={e => setBalance(e.target.value)} 
                            className="w-full bg-dark-bg/50 border border-dark-border rounded-lg p-2.5 text-white placeholder-dark-text-secondary focus:outline-none focus:ring-2 focus:ring-brand-primary focus:border-brand-primary transition-all text-sm min-h-[40px]" 
                            required 
                            min="0" 
                            step="0.01"
                        />
                    </div>
                    
                    <div className="flex gap-2 pt-3">
                        <button 
                            type="button" 
                            onClick={onClose} 
                            className="flex-1 px-3 py-2.5 bg-dark-border hover:bg-dark-border/70 text-white font-semibold rounded-lg transition-all min-h-[40px] touch-manipulation text-sm"
                        >
                            Cancel
                        </button>
                        <button 
                            type="submit" 
                            className="flex-1 px-3 py-2.5 bg-gradient-to-r from-brand-primary to-brand-secondary hover:from-brand-secondary hover:to-brand-primary text-white font-bold rounded-lg transition-all min-h-[40px] touch-manipulation shadow-lg text-sm"
                        >
                            Add Account
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}

const ModifyBalanceModal: React.FC<{
    isOpen: boolean,
    onClose: () => void,
    onSave: (newBalance: number) => void,
    account: Account
}> = ({ isOpen, onClose, onSave, account }) => {
    const [balance, setBalance] = useState(account.balance.toString());
    
    if (!isOpen) return null;

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (balance === '' || parseFloat(balance) < 0) {
            alert('Please enter a valid balance.');
            return;
        }
        onSave(parseFloat(balance));
        onClose();
    };
    
    return (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center z-50 p-0 sm:p-3" onClick={onClose}>
            <div className="bg-dark-card w-full sm:max-w-sm rounded-t-xl sm:rounded-xl shadow-2xl border-t border-dark-border sm:border max-h-screen overflow-y-auto" onClick={e => e.stopPropagation()}>
                <div className="sticky top-0 bg-dark-card/95 backdrop-blur-sm border-b border-dark-border px-3 py-2.5">
                    <div className="flex items-center justify-between">
                        <h2 className="text-base font-bold text-white">Modify Balance</h2>
                        <button 
                            onClick={onClose}
                            className="p-1.5 hover:bg-dark-border rounded-lg transition-all touch-manipulation"
                            aria-label="Close modal"
                        >
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-dark-text-secondary hover:text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                            </svg>
                        </button>
                    </div>
                    <p className="text-xs text-dark-text-secondary">For {account.name}</p>
                </div>
                
                <form onSubmit={handleSubmit} className="p-3 space-y-3">
                    <div>
                        <label className="block text-xs font-semibold text-dark-text-primary uppercase tracking-wide mb-1.5">
                            New Balance
                        </label>
                        <input 
                            type="number" 
                            value={balance} 
                            onChange={e => setBalance(e.target.value)} 
                            className="w-full bg-dark-bg/50 border border-dark-border rounded-lg p-2.5 text-white focus:outline-none focus:ring-2 focus:ring-brand-primary focus:border-brand-primary transition-all text-sm min-h-[40px]" 
                            required 
                            min="0" 
                            step="0.01" 
                        />
                    </div>
                    
                    <div className="flex gap-2 pt-3">
                        <button 
                            type="button" 
                            onClick={onClose} 
                            className="flex-1 px-3 py-2.5 bg-dark-border hover:bg-dark-border/70 text-white font-semibold rounded-lg transition-all min-h-[40px] touch-manipulation text-sm"
                        >
                            Cancel
                        </button>
                        <button 
                            type="submit" 
                            className="flex-1 px-3 py-2.5 bg-brand-primary hover:bg-brand-secondary text-white font-bold rounded-lg transition-all min-h-[40px] touch-manipulation text-sm"
                        >
                            Save Changes
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

const AnalysisModal: React.FC<{
    isOpen: boolean,
    onClose: () => void,
    analysis: string,
    isLoading: boolean,
    accountName: string
}> = ({ isOpen, onClose, analysis, isLoading, accountName }) => {
    if (!isOpen) return null;
    return (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center z-50 p-0 sm:p-3" onClick={onClose}>
            <div className="bg-dark-card w-full sm:max-w-2xl rounded-t-xl sm:rounded-xl shadow-2xl border-t border-dark-border sm:border max-h-[90vh] flex flex-col" onClick={e => e.stopPropagation()}>
                <div className="sticky top-0 bg-dark-card/95 backdrop-blur-sm border-b border-dark-border px-3 py-2.5">
                    <div className="flex items-center justify-between">
                        <h2 className="text-base font-bold text-white">Shree Analysis</h2>
                        <button 
                            onClick={onClose}
                            className="p-1.5 hover:bg-dark-border rounded-lg transition-all touch-manipulation"
                            aria-label="Close modal"
                        >
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-dark-text-secondary hover:text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                            </svg>
                        </button>
                    </div>
                    <p className="text-xs text-dark-text-secondary">For {accountName}</p>
                </div>
                
                <div className="overflow-y-auto p-3 flex-1">
                    {isLoading ? (
                        <div className="flex items-center justify-center h-32">
                            <div className="w-6 h-6 border-4 border-brand-primary border-t-transparent rounded-full animate-spin"></div>
                        </div>
                    ) : (
                        <div className="prose prose-invert prose-sm max-w-none text-sm" dangerouslySetInnerHTML={{ __html: analysis.replace(/\n/g, '<br />') }} />
                    )}
                </div>
                
                <div className="border-t border-dark-border p-3">
                    <button onClick={onClose} className="w-full py-2.5 px-3 rounded-lg bg-brand-primary text-white hover:bg-brand-secondary transition-all text-sm min-h-[40px] touch-manipulation">Close</button>
                </div>
            </div>
        </div>
    )
}

interface AccountsProps {
    user: User;
    accounts: Account[];
    setAccounts: (accounts: Account[] | ((prev: Account[]) => Account[])) => void;
    expenses: Expense[];
    currency?: string;
}

const Accounts: React.FC<AccountsProps> = ({ user, accounts, setAccounts, expenses, currency = 'INR' }) => {
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [modifyingAccount, setModifyingAccount] = useState<Account | null>(null);
    const [analyzingAccount, setAnalyzingAccount] = useState<Account | null>(null);
    const [analysisResult, setAnalysisResult] = useState('');
    const [isAnalysisLoading, setIsAnalysisLoading] = useState(false);

    const addAccount = async (newAccountData: Omit<Account, 'id'>) => {
        const accountsColRef = collection(db, `users/${user.uid}/accounts`);
        const newDocRef = await addDoc(accountsColRef, newAccountData);
        setAccounts(prev => [...prev, { ...newAccountData, id: newDocRef.id }]);
    };

    const deleteAccount = async (id: string) => {
        if (window.confirm("Are you sure? This will also delete all transactions associated with this account.")) {
            // Firestore batch write
            const batch = writeBatch(db);
            // Delete account
            const accountDocRef = doc(db, `users/${user.uid}/accounts`, id);
            batch.delete(accountDocRef);
            // Delete associated expenses
            const associatedExpenses = expenses.filter(e => e.accountId === id);
            associatedExpenses.forEach(exp => {
                const expenseDocRef = doc(db, `users/${user.uid}/expenses`, exp.id);
                batch.delete(expenseDocRef);
            });
            await batch.commit();

            // Update state
            setAccounts(accounts.filter(acc => acc.id !== id));
        }
    };
    
    const handleModifyBalance = async (newBalance: number) => {
        if (!modifyingAccount) return;
        
        const accountDocRef = doc(db, `users/${user.uid}/accounts`, modifyingAccount.id);
        await updateDoc(accountDocRef, { balance: newBalance });
        
        setAccounts(accounts.map(acc => acc.id === modifyingAccount.id ? { ...acc, balance: newBalance } : acc));
    };
    
    const handleAnalyze = async (account: Account) => {
        setAnalyzingAccount(account);
        setIsAnalysisLoading(true);
        try {
            const relevantExpenses = expenses.filter(e => e.accountId === account.id);
            const result = await getAccountAnalysis(account, relevantExpenses);
            setAnalysisResult(result);
        } catch (e) {
            const err = e as Error;
            setAnalysisResult(`Failed to get analysis: ${err.message}`);
        } finally {
            setIsAnalysisLoading(false);
        }
    };

    const setDefaultAccount = async (accountId: string) => {
        try {
            // First, remove default flag from all accounts
            const batch = writeBatch(db);
            accounts.forEach(account => {
                if (account.isDefault) {
                    const accountDocRef = doc(db, `users/${user.uid}/accounts`, account.id);
                    batch.update(accountDocRef, { isDefault: false });
                }
            });
            
            // Set the selected account as default
            const selectedAccountDocRef = doc(db, `users/${user.uid}/accounts`, accountId);
            batch.update(selectedAccountDocRef, { isDefault: true });
            
            await batch.commit();
            
            // Update local state
            setAccounts(prev => prev.map(acc => ({
                ...acc,
                isDefault: acc.id === accountId
            })));
        } catch (error) {
            console.error("Error setting default account:", error);
            alert("Failed to set default account. Please try again.");
        }
    };

    const totalBalance = useMemo(() => accounts.reduce((sum, acc) => sum + acc.balance, 0), [accounts]);

    return (
        <div className="animate-fade-in space-y-4 lg:space-y-5">
            <AccountModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} onAddAccount={addAccount} currency={currency} />
            {modifyingAccount && <ModifyBalanceModal isOpen={!!modifyingAccount} onClose={() => setModifyingAccount(null)} onSave={handleModifyBalance} account={modifyingAccount}/>}
            {analyzingAccount && <AnalysisModal isOpen={!!analyzingAccount} onClose={() => setAnalyzingAccount(null)} analysis={analysisResult} isLoading={isAnalysisLoading} accountName={analyzingAccount.name} />}
            
            {/* Page Header */}
            <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3 sm:gap-4">
                <div>
                    <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black text-white leading-tight">
                        My Accounts 💳
                    </h1>
                    <p className="text-sm text-dark-text-secondary mt-1">
                        Manage your financial accounts and balances
                    </p>
                </div>
                <button 
                    onClick={() => setIsModalOpen(true)} 
                    className="bg-gradient-to-r from-brand-primary to-brand-secondary hover:from-brand-secondary hover:to-brand-primary text-white font-bold py-2.5 px-4 sm:px-5 rounded-xl transition-all duration-300 flex items-center justify-center gap-2 text-sm min-h-[44px] touch-manipulation shadow-lg hover:shadow-xl transform hover:scale-105 active:scale-95"
                >
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 flex-shrink-0" viewBox="0 0 20 20" fill="currentColor">
                        <path fillRule="evenodd" d="M10 3a1 1 0 011 1v5h5a1 1 0 110 2h-5v5a1 1 0 11-2 0v-5H4a1 1 0 110-2h5V4a1 1 0 011-1z" clipRule="evenodd" />
                    </svg>
                    <span className="whitespace-nowrap">Add Account</span>
                </button>
            </div>

            <div className="bg-dark-card/50 backdrop-blur-sm rounded-lg p-4 sm:p-5 shadow-lg border border-dark-border/50">
                <h3 className="text-xs font-semibold text-dark-text-secondary mb-1 uppercase tracking-wide">Total Balance</h3>
                <p className="text-lg sm:text-xl lg:text-2xl font-bold text-white">{formatCurrency(totalBalance, currency)}</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {accounts.map(account => (
                    <div key={account.id} className={`bg-dark-card/50 backdrop-blur-sm rounded-lg p-4 sm:p-5 shadow-lg border border-dark-border/50 flex flex-col justify-between group hover:bg-dark-card/60 transition-all ${account.isDefault ? 'ring-2 ring-brand-primary/50' : ''}`}>
                        <div className="flex justify-between items-start">
                             <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-2">
                                    <p className="text-sm sm:text-base font-bold text-white truncate">{account.name}</p>
                                    {account.isDefault && (
                                        <span className="inline-flex items-center px-1.5 py-0.5 rounded-full text-xs font-medium bg-brand-primary/20 text-brand-primary border border-brand-primary/30">
                                            Default
                                        </span>
                                    )}
                                </div>
                                <p className="text-xs sm:text-sm font-semibold text-brand-light mt-0.5">{formatCurrency(account.balance, currency)}</p>
                            </div>
                            <button onClick={() => deleteAccount(account.id)} className="text-gray-500 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity p-1 touch-manipulation ml-2">
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm4 0a1 1 0 012 0v6a1 1 0 11-2 0V8z" clipRule="evenodd" /></svg>
                            </button>
                        </div>
                        <div className="flex gap-1.5 mt-2.5 pt-2.5 border-t border-dark-border">
                             <button onClick={() => setModifyingAccount(account)} className="flex-1 text-xs py-2 px-3 rounded-lg bg-dark-border/50 hover:bg-dark-border text-white transition-all duration-200 touch-manipulation">Modify</button>
                             <button onClick={() => handleAnalyze(account)} className="flex-1 text-xs py-2 px-3 rounded-lg bg-indigo-500/20 hover:bg-indigo-500/30 text-indigo-400 border border-indigo-500/30 transition-all duration-200 touch-manipulation">Analyze</button>
                             {!account.isDefault && (
                                <button onClick={() => setDefaultAccount(account.id)} className="flex-1 text-xs py-2 px-3 rounded-lg bg-brand-primary/20 hover:bg-brand-primary/30 text-brand-primary border border-brand-primary/30 transition-all duration-200 touch-manipulation">Set Default</button>
                             )}
                        </div>
                    </div>
                ))}
                {accounts.length === 0 && (
                    <div className="sm:col-span-2 lg:col-span-3 text-center py-6 bg-dark-card/30 rounded-lg">
                        <p className="text-dark-text-secondary text-sm">No accounts found. Click 'Add Account' to get started.</p>
                    </div>
                )}
            </div>
        </div>
    );
};

export default Accounts;