import React, { useState } from 'react';
import { Task, TaskStatus } from '../types';
import { addDoc, collection, doc, updateDoc } from 'firebase/firestore';
import { db } from '../services/firebase';
import { User } from 'firebase/auth';

const TaskCard: React.FC<{ task: Task, onDragStart: (e: React.DragEvent, id: string) => void }> = ({ task, onDragStart }) => (
    <div
        draggable
        onDragStart={(e) => onDragStart(e, task.id)}
        className="bg-dark-card/80 backdrop-blur-sm p-2 rounded-md shadow-lg cursor-grab active:cursor-grabbing mb-1.5 sm:mb-2 touch-manipulation hover:bg-dark-card transition-all duration-200 border border-dark-border/50 hover:border-brand-primary/30 hover:shadow-xl group"
    >
        <p className="text-dark-text-primary text-xs sm:text-sm leading-relaxed group-hover:text-white transition-colors">{task.text}</p>
    </div>
);

const KanbanColumn: React.FC<{ 
    status: TaskStatus, 
    title: string, 
    tasks: Task[], 
    onDragStart: (e: React.DragEvent, id: string) => void,
    onDrop: (e: React.DragEvent, status: TaskStatus) => void,
    onDragOver: (e: React.DragEvent) => void,
    color: string
}> = ({ status, title, tasks, onDragStart, onDrop, onDragOver, color }) => (
    <div 
        className="bg-dark-card/30 backdrop-blur-sm rounded-lg p-2 sm:p-3 w-full min-h-0 flex flex-col border border-dark-border/50 hover:border-dark-border transition-all duration-300"
        onDrop={(e) => onDrop(e, status)}
        onDragOver={onDragOver}
    >
        <div className="flex items-center justify-between mb-2 sm:mb-3 pb-1.5 border-b border-dark-border/50">
            <div className="flex items-center space-x-1.5">
                <div className={`w-2 h-2 rounded-full ${color}`}></div>
                <h3 className="text-sm sm:text-base font-bold text-white capitalize">{title}</h3>
            </div>
            <span className={`text-xs px-1.5 py-0.5 rounded-full font-semibold text-white ${color.replace('bg-', 'bg-').replace('-500', '-500/20')}`}>
                {tasks.length}
            </span>
        </div>
        <div className="min-h-[150px] sm:min-h-[200px] flex-1 overflow-y-auto scrollbar-thin scrollbar-thumb-dark-border/50 scrollbar-track-transparent">
            {tasks.length > 0 ? (
                tasks.map(task => (
                    <TaskCard key={task.id} task={task} onDragStart={onDragStart} />
                ))
            ) : (
                <div className="flex flex-col items-center justify-center h-full text-center py-4">
                    <div className={`w-8 h-8 ${color.replace('bg-', 'bg-').replace('-500', '-500/20')} rounded-md flex items-center justify-center mb-2`}>
                        <svg xmlns="http://www.w3.org/2000/svg" className={`h-4 w-4 ${color.replace('bg-', 'text-')}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                        </svg>
                    </div>
                    <h4 className="text-white font-semibold mb-0.5 text-xs">Drop tasks here</h4>
                    <p className="text-dark-text-secondary text-xs">Drag tasks to organize</p>
                </div>
            )}
        </div>
    </div>
);

interface TasksProps {
    user: User;
    tasks: Task[];
    setTasks: (tasks: Task[] | ((prev: Task[]) => Task[])) => void;
}

const Tasks: React.FC<TasksProps> = ({ user, tasks, setTasks }) => {
    const [newTask, setNewTask] = useState('');

    const handleAddTask = async (e: React.FormEvent) => {
        e.preventDefault();
        if (newTask.trim() === '') return;
        
        const newTaskItem: Omit<Task, 'id'> = {
            text: newTask,
            status: 'todo',
        };

        const tasksColRef = collection(db, `users/${user.uid}/tasks`);
        const newDocRef = await addDoc(tasksColRef, newTaskItem);
        setTasks(prev => [{ ...newTaskItem, id: newDocRef.id }, ...prev]);
        setNewTask('');
    };
    
    const handleDragStart = (e: React.DragEvent, id: string) => {
        e.dataTransfer.setData("taskId", id);
    };

    const handleDragOver = (e: React.DragEvent) => {
        e.preventDefault(); // This is necessary to allow dropping
    };

    const handleDrop = async (e: React.DragEvent, newStatus: TaskStatus) => {
        const id = e.dataTransfer.getData("taskId");
        
        // Update local state immediately for better UX
        setTasks(prevTasks => prevTasks.map(task => 
            task.id === id ? { ...task, status: newStatus } : task
        ));

        // Update firestore
        const taskDocRef = doc(db, `users/${user.uid}/tasks`, id);
        await updateDoc(taskDocRef, { status: newStatus });
    };
    
    const columns: TaskStatus[] = ['todo', 'inprogress', 'done'];

    return (
        <div className="animate-fade-in space-y-4 lg:space-y-5">
            {/* Header Section */}
            <div className="text-center sm:text-left">
                <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black text-white mb-1">
                    Task Board 📋
                </h1>
                <p className="text-dark-text-secondary text-sm sm:text-base">
                    Organize your tasks with drag & drop
                </p>
            </div>
            
            {/* Add Task Form - Enhanced */}
            <div className="bg-dark-card/50 backdrop-blur-sm rounded-xl p-4 sm:p-5 shadow-lg border border-dark-border/50">
                <div className="flex items-center space-x-2 mb-4">
                    <div className="p-1.5 bg-brand-primary/10 rounded-lg">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-brand-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                        </svg>
                    </div>
                    <h3 className="text-lg font-bold text-white">Add New Task</h3>
                </div>
                <form onSubmit={handleAddTask} className="flex flex-col sm:flex-row gap-3">
                    <input
                        type="text"
                        value={newTask}
                        onChange={(e) => setNewTask(e.target.value)}
                        placeholder="What needs to be done?"
                        className="flex-1 bg-dark-bg/50 border-2 border-dark-border rounded-lg p-3 text-white placeholder-dark-text-secondary focus:outline-none focus:ring-2 focus:ring-brand-primary focus:border-brand-primary transition-all text-sm min-h-[44px] backdrop-blur-sm"
                        required
                    />
                    <button 
                        type="submit" 
                        className="bg-gradient-to-r from-brand-primary to-brand-secondary hover:from-brand-secondary hover:to-brand-primary text-white font-bold py-2.5 px-4 rounded-lg transition-all duration-300 flex-shrink-0 min-h-[44px] touch-manipulation flex items-center justify-center gap-1.5 shadow-lg hover:shadow-xl transform hover:scale-105"
                    >
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                        </svg>
                        <span className="hidden sm:inline">Add Task</span>
                        <span className="sm:hidden">Add</span>
                    </button>
                </form>
            </div>
            
            {/* Kanban Columns - Responsive Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4 auto-rows-fr">
                {columns.map((status, index) => {
                    const colors = ['bg-blue-500', 'bg-yellow-500', 'bg-green-500'];
                    return (
                        <KanbanColumn
                            key={status}
                            status={status}
                            title={status === 'inprogress' ? 'In Progress' : status === 'todo' ? 'To Do' : 'Done'}
                            tasks={tasks.filter(t => t.status === status)}
                            onDragStart={handleDragStart}
                            onDrop={handleDrop}
                            onDragOver={handleDragOver}
                            color={colors[index]}
                        />
                    );
                })}
            </div>

            {/* Mobile Instructions */}
            <div className="mt-4 sm:mt-5 p-3 bg-brand-primary/10 border border-brand-primary/20 rounded-lg lg:hidden">
                <div className="flex items-start gap-2">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-brand-light mt-0.5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <div>
                        <p className="text-brand-light text-xs font-medium mb-0.5">Mobile Tip</p>
                        <p className="text-dark-text-secondary text-xs">
                            Drag and drop tasks between columns to update their status. On mobile, touch and hold to drag.
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Tasks;