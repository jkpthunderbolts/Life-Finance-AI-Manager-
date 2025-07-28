import React, { useState, useMemo } from 'react';
import { Account, Expense } from '../types';
import { getAccountAnalysis } from '../services/geminiService';
import { addDoc, collection, deleteDoc, doc, updateDoc, writeBatch } from 'firebase/firestore';
import { db } from '../services/firebase';
import { User } from 'firebase/auth';

const AccountModal: React.FC<{
    isOpen: boolean,
    onClose: () => void,
    onAddAccount: (account: Omit<Account, 'id'>) => void
}> = ({isOpen, onClose, onAddAccount}) => {
    const [name, setName] = useState('');
    const [balance, setBalance] = useState('');

    if (!isOpen) return null;

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if(!name || balance === '' || parseFloat(balance) < 0) {
            alert("Please provide a valid name and initial balance.");
            return;
        }
        onAddAccount({ name, balance: parseFloat(balance) });
        setName('');
        setBalance('');
        onClose();
    };

    return (
        <div className="fixed inset-0 bg-black bg-opacity-70 z-50 flex justify-center items-center" onClick={onClose}>
            <div className="bg-dark-card rounded-lg p-8 w-full max-w-md shadow-2xl" onClick={e => e.stopPropagation()}>
                <h2 className="text-2xl font-bold text-white mb-6">Add New Account</h2>
                <form onSubmit={handleSubmit} className="space-y-4">
                     <input type="text" placeholder="Account Name (e.g., Checking, Savings)" value={name} onChange={e => setName(e.target.value)} className="w-full bg-gray-800 border-2 border-dark-border rounded-lg p-3 text-dark-text-primary focus:outline-none focus:ring-2 focus:ring-brand-primary" required/>
                     <input type="number" placeholder="Initial Balance" value={balance} onChange={e => setBalance(e.target.value)} className="w-full bg-gray-800 border-2 border-dark-border rounded-lg p-3 text-dark-text-primary focus:outline-none focus:ring-2 focus:ring-brand-primary" required min="0" step="0.01"/>
                     <div className="flex justify-end gap-4 pt-4">
                        <button type="button" onClick={onClose} className="py-2 px-4 rounded-lg bg-dark-border text-white hover:bg-gray-600">Cancel</button>
                        <button type="submit" className="py-2 px-4 rounded-lg bg-brand-primary text-white hover:bg-brand-secondary">Add Account</button>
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
         <div className="fixed inset-0 bg-black bg-opacity-70 z-50 flex justify-center items-center" onClick={onClose}>
            <div className="bg-dark-card rounded-lg p-8 w-full max-w-md shadow-2xl" onClick={e => e.stopPropagation()}>
                <h2 className="text-2xl font-bold text-white mb-2">Modify Balance</h2>
                <p className="text-dark-text-secondary mb-6">For {account.name}</p>
                <form onSubmit={handleSubmit} className="space-y-4">
                    <input type="number" value={balance} onChange={e => setBalance(e.target.value)} className="w-full bg-gray-800 border-2 border-dark-border rounded-lg p-3 text-dark-text-primary focus:outline-none focus:ring-2 focus:ring-brand-primary" required min="0" step="0.01" />
                    <div className="flex justify-end gap-4 pt-4">
                        <button type="button" onClick={onClose} className="py-2 px-4 rounded-lg bg-dark-border text-white hover:bg-gray-600">Cancel</button>
                        <button type="submit" className="py-2 px-4 rounded-lg bg-brand-primary text-white hover:bg-brand-secondary">Save Changes</button>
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
        <div className="fixed inset-0 bg-black bg-opacity-70 z-50 flex justify-center items-center" onClick={onClose}>
            <div className="bg-dark-card rounded-lg p-8 w-full max-w-2xl shadow-2xl max-h-[90vh] flex flex-col" onClick={e => e.stopPropagation()}>
                <h2 className="text-2xl font-bold text-white mb-2">AI Analysis</h2>
                <p className="text-dark-text-secondary mb-6">For {accountName}</p>
                <div className="overflow-y-auto pr-4">
                    {isLoading ? (
                         <div className="flex items-center justify-center h-48">
                            <div className="w-8 h-8 border-4 border-brand-primary border-t-transparent rounded-full animate-spin"></div>
                         </div>
                    ) : (
                        <div className="prose prose-invert prose-sm md:prose-base max-w-none" dangerouslySetInnerHTML={{ __html: analysis.replace(/\n/g, '<br />') }} />
                    )}
                </div>
                 <button onClick={onClose} className="mt-6 w-full py-2 px-4 rounded-lg bg-brand-primary text-white hover:bg-brand-secondary">Close</button>
            </div>
        </div>
    )
}

interface AccountsProps {
    user: User;
    accounts: Account[];
    setAccounts: (accounts: Account[] | ((prev: Account[]) => Account[])) => void;
    expenses: Expense[];
}

const Accounts: React.FC<AccountsProps> = ({ user, accounts, setAccounts, expenses }) => {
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

    const totalBalance = useMemo(() => accounts.reduce((sum, acc) => sum + acc.balance, 0), [accounts]);

    return (
        <div className="animate-fade-in">
            <AccountModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} onAddAccount={addAccount} />
            {modifyingAccount && <ModifyBalanceModal isOpen={!!modifyingAccount} onClose={() => setModifyingAccount(null)} onSave={handleModifyBalance} account={modifyingAccount}/>}
            {analyzingAccount && <AnalysisModal isOpen={!!analyzingAccount} onClose={() => setAnalyzingAccount(null)} analysis={analysisResult} isLoading={isAnalysisLoading} accountName={analyzingAccount.name} />}
            
            <div className="flex justify-between items-center mb-8">
                <h2 className="text-4xl font-extrabold text-white">My Accounts</h2>
                <button onClick={() => setIsModalOpen(true)} className="bg-brand-primary hover:bg-brand-secondary text-white font-bold py-2 px-4 rounded-lg transition-colors flex items-center gap-2">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M10 3a1 1 0 011 1v5h5a1 1 0 110 2h-5v5a1 1 0 11-2 0v-5H4a1 1 0 110-2h5V4a1 1 0 011-1z" clipRule="evenodd" /></svg>
                    Add New Account
                </button>
            </div>

            <div className="bg-dark-card rounded-xl p-6 shadow-lg mb-8">
                <h3 className="text-xl font-bold text-dark-text-secondary">Total Balance</h3>
                <p className="text-4xl font-bold text-white mt-2">₹{totalBalance.toFixed(2)}</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {accounts.map(account => (
                    <div key={account.id} className="bg-dark-card rounded-lg p-6 shadow-lg flex flex-col justify-between group">
                        <div className="flex justify-between items-start">
                             <div>
                                <p className="text-2xl font-bold text-white">{account.name}</p>
                                <p className="text-xl font-semibold text-brand-light mt-2">₹{account.balance.toFixed(2)}</p>
                            </div>
                            <button onClick={() => deleteAccount(account.id)} className="text-gray-500 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity">
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm4 0a1 1 0 012 0v6a1 1 0 11-2 0V8z" clipRule="evenodd" /></svg>
                            </button>
                        </div>
                        <div className="flex gap-2 mt-4 pt-4 border-t border-dark-border">
                             <button onClick={() => setModifyingAccount(account)} className="w-full text-sm py-2 px-3 rounded-md bg-dark-border hover:bg-gray-600 transition-colors">Modify Balance</button>
                             <button onClick={() => handleAnalyze(account)} className="w-full text-sm py-2 px-3 rounded-md bg-indigo-600 hover:bg-indigo-700 transition-colors">Analyze Account</button>
                        </div>
                    </div>
                ))}
                {accounts.length === 0 && (
                    <div className="md:col-span-2 lg:col-span-3 text-center py-16 bg-dark-card rounded-lg">
                        <p className="text-dark-text-secondary">No accounts found. Click 'Add New Account' to get started.</p>
                    </div>
                )}
            </div>
        </div>
    );
};

export default Accounts;