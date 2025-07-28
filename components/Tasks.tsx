import React, { useState } from 'react';
import { Task, TaskStatus } from '../types';
import { addDoc, collection, doc, updateDoc } from 'firebase/firestore';
import { db } from '../services/firebase';
import { User } from 'firebase/auth';

const TaskCard: React.FC<{ task: Task, onDragStart: (e: React.DragEvent, id: string) => void }> = ({ task, onDragStart }) => (
    <div
        draggable
        onDragStart={(e) => onDragStart(e, task.id)}
        className="bg-dark-card p-4 rounded-lg shadow-md cursor-grab active:cursor-grabbing mb-4"
    >
        <p className="text-dark-text-primary">{task.text}</p>
    </div>
);

const KanbanColumn: React.FC<{ 
    status: TaskStatus, 
    title: string, 
    tasks: Task[], 
    onDragStart: (e: React.DragEvent, id: string) => void,
    onDrop: (e: React.DragEvent, status: TaskStatus) => void,
    onDragOver: (e: React.DragEvent) => void
}> = ({ status, title, tasks, onDragStart, onDrop, onDragOver }) => (
    <div 
        className="bg-gray-800/50 rounded-xl p-4 w-full"
        onDrop={(e) => onDrop(e, status)}
        onDragOver={onDragOver}
    >
        <h3 className="text-lg font-bold text-white mb-4 border-b-2 border-dark-border pb-2 capitalize">{title} ({tasks.length})</h3>
        <div className="min-h-[200px]">
            {tasks.map(task => (
                <TaskCard key={task.id} task={task} onDragStart={onDragStart} />
            ))}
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
        <div className="animate-fade-in">
            <h2 className="text-4xl font-extrabold text-white mb-8">Kanban Board</h2>
            
            <form onSubmit={handleAddTask} className="flex gap-4 mb-8">
                <input
                    type="text"
                    value={newTask}
                    onChange={(e) => setNewTask(e.target.value)}
                    placeholder="Add a new task to 'To Do'..."
                    className="flex-grow bg-dark-card border-2 border-dark-border rounded-lg p-3 text-dark-text-primary focus:outline-none focus:ring-2 focus:ring-brand-primary transition"
                />
                <button type="submit" className="bg-brand-primary hover:bg-brand-secondary text-white font-bold py-3 px-6 rounded-lg transition-colors flex-shrink-0">
                    Add Task
                </button>
            </form>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {columns.map(status => (
                    <KanbanColumn
                        key={status}
                        status={status}
                        title={status === 'inprogress' ? 'In Progress' : status}
                        tasks={tasks.filter(t => t.status === status)}
                        onDragStart={handleDragStart}
                        onDrop={handleDrop}
                        onDragOver={handleDragOver}
                    />
                ))}
            </div>
        </div>
    );
};

export default Tasks;