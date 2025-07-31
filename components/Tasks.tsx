import React, { useState } from 'react';
import { Task, TaskStatus } from '../types';
import { addDoc, collection, doc, updateDoc } from 'firebase/firestore';
import { db } from '../services/firebase';
import { User } from 'firebase/auth';

const TaskCard: React.FC<{ task: Task, onDragStart: (e: React.DragEvent, id: string) => void }> = ({ task, onDragStart }) => (
    <div
        draggable
        onDragStart={(e) => onDragStart(e, task.id)}
        className="bg-dark-card/80 backdrop-blur-sm p-4 sm:p-5 rounded-xl shadow-lg cursor-grab active:cursor-grabbing mb-3 sm:mb-4 touch-manipulation min-h-[60px] hover:bg-dark-card transition-all duration-200 border border-dark-border/50 hover:border-brand-primary/30 hover:shadow-xl group"
    >
        <p className="text-dark-text-primary text-sm sm:text-base leading-relaxed group-hover:text-white transition-colors">{task.text}</p>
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
        className="bg-dark-card/30 backdrop-blur-sm rounded-2xl p-4 sm:p-6 w-full min-h-0 flex flex-col border border-dark-border/50 hover:border-dark-border transition-all duration-300"
        onDrop={(e) => onDrop(e, status)}
        onDragOver={onDragOver}
    >
        <div className="flex items-center justify-between mb-4 sm:mb-6 pb-3 border-b border-dark-border/50">
            <div className="flex items-center space-x-3">
                <div className={`w-3 h-3 rounded-full ${color}`}></div>
                <h3 className="text-lg sm:text-xl font-bold text-white capitalize">{title}</h3>
            </div>
            <span className={`text-xs sm:text-sm px-3 py-1.5 rounded-full font-semibold text-white ${color.replace('bg-', 'bg-').replace('-500', '-500/20')}`}>
                {tasks.length}
            </span>
        </div>
        <div className="min-h-[250px] sm:min-h-[400px] flex-1 overflow-y-auto scrollbar-thin scrollbar-thumb-dark-border/50 scrollbar-track-transparent">
            {tasks.length > 0 ? (
                tasks.map(task => (
                    <TaskCard key={task.id} task={task} onDragStart={onDragStart} />
                ))
            ) : (
                <div className="flex flex-col items-center justify-center h-full text-center py-12">
                    <div className={`w-16 h-16 ${color.replace('bg-', 'bg-').replace('-500', '-500/20')} rounded-2xl flex items-center justify-center mb-4`}>
                        <svg xmlns="http://www.w3.org/2000/svg" className={`h-8 w-8 ${color.replace('bg-', 'text-')}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                        </svg>
                    </div>
                    <h4 className="text-white font-semibold mb-2">Drop tasks here</h4>
                    <p className="text-dark-text-secondary text-sm">Drag tasks to organize them</p>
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
        <div className="animate-fade-in space-y-6 lg:space-y-8">
            {/* Header Section */}
            <div className="text-center sm:text-left">
                <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black text-white mb-2">
                    Task Board 📋
                </h1>
                <p className="text-dark-text-secondary text-sm sm:text-base lg:text-lg">
                    Organize your tasks with drag & drop
                </p>
            </div>
            
            {/* Add Task Form - Enhanced */}
            <div className="bg-dark-card/50 backdrop-blur-sm rounded-2xl p-6 sm:p-8 shadow-lg border border-dark-border/50">
                <div className="flex items-center space-x-3 mb-6">
                    <div className="p-2 bg-brand-primary/10 rounded-xl">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-brand-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                        </svg>
                    </div>
                    <h3 className="text-xl font-bold text-white">Add New Task</h3>
                </div>
                <form onSubmit={handleAddTask} className="flex flex-col sm:flex-row gap-4">
                    <input
                        type="text"
                        value={newTask}
                        onChange={(e) => setNewTask(e.target.value)}
                        placeholder="What needs to be done?"
                        className="flex-1 bg-dark-bg/50 border-2 border-dark-border rounded-xl p-4 text-white placeholder-dark-text-secondary focus:outline-none focus:ring-2 focus:ring-brand-primary focus:border-brand-primary transition-all text-base min-h-[52px] backdrop-blur-sm"
                        required
                    />
                    <button 
                        type="submit" 
                        className="bg-gradient-to-r from-brand-primary to-brand-secondary hover:from-brand-secondary hover:to-brand-primary text-white font-bold py-3 px-6 rounded-xl transition-all duration-300 flex-shrink-0 min-h-[52px] touch-manipulation flex items-center justify-center gap-2 shadow-lg hover:shadow-xl transform hover:scale-105"
                    >
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                        </svg>
                        <span className="hidden sm:inline">Add Task</span>
                        <span className="sm:hidden">Add</span>
                    </button>
                </form>
            </div>
            
            {/* Kanban Columns - Responsive Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6 auto-rows-fr">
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
            <div className="mt-6 sm:mt-8 p-4 bg-brand-primary/10 border border-brand-primary/20 rounded-lg lg:hidden">
                <div className="flex items-start gap-3">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-brand-light mt-0.5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <div>
                        <p className="text-brand-light text-sm font-medium mb-1">Mobile Tip</p>
                        <p className="text-dark-text-secondary text-sm">
                            Drag and drop tasks between columns to update their status. On mobile, touch and hold to drag.
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Tasks;