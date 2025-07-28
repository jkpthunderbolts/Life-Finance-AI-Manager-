import React from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { Expense, Task } from '../types';
import { Tab } from '../constants';

const COLORS = ['#6366F1', '#818CF8', '#A5B4FC', '#C7D2FE', '#E0E7FF'];

const DashboardCard: React.FC<{ title: string; children: React.ReactNode, className?: string }> = ({ title, children, className }) => (
  <div className={`bg-dark-card rounded-xl p-6 shadow-lg flex flex-col ${className}`}>
    <h3 className="text-xl font-bold text-dark-text-primary mb-4">{title}</h3>
    {children}
  </div>
);

interface DashboardProps {
    tasks: Task[];
    expenses: Expense[];
    setActiveTab: (tab: Tab) => void;
    onAddExpenseClick: () => void;
}

const Dashboard: React.FC<DashboardProps> = ({tasks, expenses, setActiveTab, onAddExpenseClick}) => {
  const pendingTasks = tasks.filter(t => t.status === 'todo' || t.status === 'inprogress').slice(0, 5);

  const expenseChartData = expenses.reduce((acc, expense) => {
    const category = acc.find(item => item.name === expense.category);
    if (category) {
      category.amount += expense.amount;
    } else {
      acc.push({ name: expense.category, amount: expense.amount });
    }
    return acc;
  }, [] as {name: string, amount: number}[]);

  return (
    <div className="animate-fade-in">
      <div className="flex justify-between items-center mb-8">
        <h2 className="text-4xl font-extrabold text-white">Welcome Back!</h2>
        <button onClick={onAddExpenseClick} className="bg-brand-primary hover:bg-brand-secondary text-white font-bold py-2 px-4 rounded-lg transition-colors flex items-center gap-2">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M10 3a1 1 0 011 1v5h5a1 1 0 110 2h-5v5a1 1 0 11-2 0v-5H4a1 1 0 110-2h5V4a1 1 0 011-1z" clipRule="evenodd" /></svg>
            Add Expense
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <DashboardCard title="Upcoming Tasks" className="lg:col-span-2">
            <div className="flex-grow">
                {pendingTasks.length > 0 ? (
                    <ul className="space-y-3">
                        {pendingTasks.map(task => (
                             <li key={task.id} className="flex items-center justify-between p-3 bg-gray-800 rounded-lg">
                                <span className="text-dark-text-secondary">{task.text}</span>
                                <span className="text-sm font-medium text-yellow-400 capitalize">{task.status === 'inprogress' ? 'In Progress' : 'To Do'}</span>
                            </li>
                        ))}
                    </ul>
                ) : (
                    <div className="flex items-center justify-center h-full min-h-[200px]">
                        <p className="text-dark-text-secondary">No pending tasks. You're all caught up!</p>
                    </div>
                )}
            </div>
             <button onClick={() => setActiveTab(Tab.Tasks)} className="mt-4 w-full bg-dark-border hover:bg-brand-primary/50 text-white font-bold py-2 px-4 rounded-lg transition-colors">
                Go to Tasks
            </button>
        </DashboardCard>
        <DashboardCard title="Expense Overview" className="lg:col-span-2">
            <div className="h-80 -ml-4">
                {expenses.length > 0 ? (
                    <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={expenseChartData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                        <XAxis dataKey="name" stroke="#D1D5DB" tick={{fontSize: 12}} />
                        <YAxis stroke="#D1D5DB" tickFormatter={(value) => `₹${value}`} />
                        <Tooltip formatter={(value: number) => `₹${value.toFixed(2)}`} contentStyle={{ backgroundColor: '#1F2937', border: '1px solid #374151' }} cursor={{fill: 'rgba(165, 180, 252, 0.1)'}}/>
                        <Bar dataKey="amount">
                            {expenseChartData.map((entry, index) => (
                                <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                            ))}
                        </Bar>
                    </BarChart>
                    </ResponsiveContainer>
                ) : (
                     <div className="flex items-center justify-center h-full">
                        <p className="text-dark-text-secondary">No expense data yet. Add your first transaction!</p>
                    </div>
                )}
            </div>
        </DashboardCard>
      </div>
    </div>
  );
};

export default Dashboard;