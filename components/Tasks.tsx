import React, { useState } from 'react';
import { Task, TaskStatus } from '../types';
import { addDoc, collection, doc, updateDoc, deleteDoc } from 'firebase/firestore';
import { db } from '../services/firebase';
import { User } from 'firebase/auth';

// Task Modal for editing/viewing details
const TaskModal: React.FC<{
    task: Task | null;
    isOpen: boolean;
    onClose: () => void;
    onSave: (taskData: Partial<Task>) => void;
    onDelete: (taskId: string) => void;
    onAddComment: (taskId: string, comment: string) => void;
}> = ({ task, isOpen, onClose, onSave, onDelete, onAddComment }) => {
    const [title, setTitle] = useState('');
    const [description, setDescription] = useState('');
    const [priority, setPriority] = useState<'low' | 'medium' | 'high'>('medium');
    const [newComment, setNewComment] = useState('');

    React.useEffect(() => {
        if (task) {
            setTitle(task.text);
            setDescription(task.description || '');
            setPriority(task.priority || 'medium');
        } else {
            setTitle('');
            setDescription('');
            setPriority('medium');
        }
    }, [task]);

    const handleSave = () => {
        if (title.trim()) {
            onSave({
                text: title,
                description: description,
                priority: priority,
                updatedAt: new Date().toISOString()
            });
            onClose();
        }
    };

    const handleAddComment = () => {
        if (newComment.trim() && task) {
            onAddComment(task.id, newComment);
            setNewComment('');
        }
    };

    const handleDelete = () => {
        if (task && window.confirm('Are you sure you want to delete this task?')) {
            onDelete(task.id);
            onClose();
        }
    };

    if (!isOpen) return null;

    const priorityColors = {
        low: 'text-green-400 bg-green-400/10 border-green-400/20',
        medium: 'text-yellow-400 bg-yellow-400/10 border-yellow-400/20',
        high: 'text-red-400 bg-red-400/10 border-red-400/20'
    };

    return (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-dark-card rounded-xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-hidden border border-dark-border">
                {/* Header */}
                <div className="flex items-center justify-between p-6 border-b border-dark-border">
                    <h2 className="text-xl font-bold text-white">
                        {task ? 'Edit Task' : 'New Task'}
                    </h2>
                    <button 
                        onClick={onClose}
                        className="p-2 hover:bg-dark-border/50 rounded-lg transition-colors"
                    >
                        <svg className="w-5 h-5 text-dark-text-secondary" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </button>
                </div>

                <div className="flex-1 overflow-y-auto p-6 space-y-6">
                    {/* Task Title */}
                    <div>
                        <label className="block text-sm font-medium text-white mb-2">Title *</label>
                        <input
                            type="text"
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                            className="w-full bg-dark-bg border border-dark-border rounded-lg p-3 text-white placeholder-dark-text-secondary focus:outline-none focus:ring-2 focus:ring-brand-primary focus:border-brand-primary"
                            placeholder="Enter task title..."
                            required
                        />
                    </div>

                    {/* Description */}
                    <div>
                        <label className="block text-sm font-medium text-white mb-2">Description</label>
                        <textarea
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            rows={3}
                            className="w-full bg-dark-bg border border-dark-border rounded-lg p-3 text-white placeholder-dark-text-secondary focus:outline-none focus:ring-2 focus:ring-brand-primary focus:border-brand-primary resize-none"
                            placeholder="Add a description..."
                        />
                    </div>

                    {/* Priority */}
                    <div>
                        <label className="block text-sm font-medium text-white mb-2">Priority</label>
                        <div className="flex gap-2">
                            {(['low', 'medium', 'high'] as const).map((p) => (
                                <button
                                    key={p}
                                    onClick={() => setPriority(p)}
                                    className={`px-3 py-2 rounded-lg text-sm font-medium border transition-all capitalize ${
                                        priority === p 
                                            ? priorityColors[p]
                                            : 'text-dark-text-secondary bg-dark-bg border-dark-border hover:border-dark-border/80'
                                    }`}
                                >
                                    {p}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Comments Section (only for existing tasks) */}
                    {task && (
                        <div>
                            <label className="block text-sm font-medium text-white mb-3">Comments</label>
                            
                            {/* Add Comment */}
                            <div className="flex gap-2 mb-4">
                                <input
                                    type="text"
                                    value={newComment}
                                    onChange={(e) => setNewComment(e.target.value)}
                                    className="flex-1 bg-dark-bg border border-dark-border rounded-lg p-2 text-white placeholder-dark-text-secondary focus:outline-none focus:ring-2 focus:ring-brand-primary focus:border-brand-primary text-sm"
                                    placeholder="Add a comment..."
                                    onKeyDown={(e) => e.key === 'Enter' && handleAddComment()}
                                />
                                <button
                                    onClick={handleAddComment}
                                    className="px-3 py-2 bg-brand-primary hover:bg-brand-secondary rounded-lg transition-colors text-sm font-medium text-white"
                                >
                                    Add
                                </button>
                            </div>

                            {/* Comments List */}
                            <div className="space-y-3 max-h-40 overflow-y-auto">
                                {task.comments && task.comments.length > 0 ? (
                                    task.comments.map((comment) => (
                                        <div key={comment.id} className="bg-dark-bg rounded-lg p-3 border border-dark-border">
                                            <div className="flex items-center justify-between mb-2">
                                                <span className="text-xs font-medium text-brand-primary">{comment.author}</span>
                                                <span className="text-xs text-dark-text-secondary">
                                                    {new Date(comment.createdAt).toLocaleDateString()}
                                                </span>
                                            </div>
                                            <p className="text-sm text-white">{comment.text}</p>
                                        </div>
                                    ))
                                ) : (
                                    <p className="text-sm text-dark-text-secondary text-center py-4">No comments yet</p>
                                )}
                            </div>
                        </div>
                    )}

                    {/* Task Info (for existing tasks) */}
                    {task && (
                        <div className="text-xs text-dark-text-secondary space-y-1">
                            <p>Created: {task.createdAt ? new Date(task.createdAt).toLocaleDateString() : 'Unknown'}</p>
                            <p>Updated: {task.updatedAt ? new Date(task.updatedAt).toLocaleDateString() : 'Unknown'}</p>
                        </div>
                    )}
                </div>

                {/* Footer */}
                <div className="flex items-center justify-between p-6 border-t border-dark-border">
                    <div>
                        {task && (
                            <button
                                onClick={handleDelete}
                                className="px-4 py-2 bg-red-500/20 hover:bg-red-500/30 text-red-400 rounded-lg transition-colors text-sm font-medium border border-red-500/20"
                            >
                                Delete Task
                            </button>
                        )}
                    </div>
                    <div className="flex gap-3">
                        <button
                            onClick={onClose}
                            className="px-4 py-2 bg-dark-border/50 hover:bg-dark-border text-white rounded-lg transition-colors text-sm font-medium"
                        >
                            Cancel
                        </button>
                        <button
                            onClick={handleSave}
                            className="px-4 py-2 bg-brand-primary hover:bg-brand-secondary text-white rounded-lg transition-colors text-sm font-medium"
                        >
                            {task ? 'Update' : 'Create'} Task
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

const TaskCard: React.FC<{ 
    task: Task; 
    onDragStart: (e: React.DragEvent, id: string) => void;
    onEdit: (task: Task) => void;
    onDelete: (taskId: string) => void;
}> = ({ task, onDragStart, onEdit, onDelete }) => {
    const priorityColors = {
        low: 'border-l-green-400',
        medium: 'border-l-yellow-400', 
        high: 'border-l-red-400'
    };

    const priorityDots = {
        low: 'bg-green-400',
        medium: 'bg-yellow-400',
        high: 'bg-red-400'
    };

    // Ensure task has default values for missing properties
    const safeTask = {
        ...task,
        priority: task.priority || 'medium',
        description: task.description || '',
        comments: task.comments || []
    };

    return (
        <div
            draggable
            onDragStart={(e) => onDragStart(e, task.id)}
            className={`bg-dark-card/80 backdrop-blur-sm p-3 rounded-lg shadow-lg cursor-grab active:cursor-grabbing mb-2 touch-manipulation hover:bg-dark-card transition-all duration-200 border border-dark-border/50 hover:border-brand-primary/30 hover:shadow-xl group border-l-4 ${priorityColors[safeTask.priority]}`}
        >
            <div className="flex items-start justify-between mb-2">
                <div className="flex-1 min-w-0">
                    <p className="text-dark-text-primary text-sm leading-relaxed group-hover:text-white transition-colors font-medium overflow-hidden">
                        {task.text}
                    </p>
                    {safeTask.description && (
                        <p className="text-dark-text-secondary text-xs mt-1 overflow-hidden text-ellipsis whitespace-nowrap">
                            {safeTask.description}
                        </p>
                    )}
                </div>
                <div className="flex items-center space-x-1">
                    <button
                        onClick={(e) => {
                            e.stopPropagation();
                            onEdit(task);
                        }}
                        className="p-1 opacity-0 group-hover:opacity-100 sm:opacity-100 hover:bg-dark-border/50 rounded transition-all text-dark-text-secondary hover:text-white"
                        title="Edit task"
                    >
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                        </svg>
                    </button>
                    <button
                        onClick={(e) => {
                            e.stopPropagation();
                            if (window.confirm('Are you sure you want to delete this task?')) {
                                onDelete(task.id);
                            }
                        }}
                        className="p-1 opacity-0 group-hover:opacity-100 sm:opacity-100 hover:bg-red-500/20 rounded transition-all text-dark-text-secondary hover:text-red-400"
                        title="Delete task"
                    >
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                    </button>
                </div>
            </div>
            
            <div className="flex items-center justify-between text-xs">
                <div className="flex items-center space-x-2">
                    <div className={`w-2 h-2 rounded-full ${priorityDots[safeTask.priority]}`}></div>
                    <span className="text-dark-text-secondary capitalize">{safeTask.priority}</span>
                </div>
                {safeTask.comments.length > 0 && (
                    <div className="flex items-center space-x-1 text-dark-text-secondary">
                        <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.418 8-9.89 8A9.863 9.863 0 015.228 19.98L3 21l1.02-2.228A9.863 9.863 0 013 12c0-5.472 4.478-10 10-10s10 4.528 10 10z" />
                        </svg>
                        <span>{safeTask.comments.length}</span>
                    </div>
                )}
            </div>
        </div>
    );
};

const KanbanColumn: React.FC<{ 
    status: TaskStatus, 
    title: string, 
    tasks: Task[], 
    onDragStart: (e: React.DragEvent, id: string) => void,
    onDrop: (e: React.DragEvent, status: TaskStatus) => void,
    onDragOver: (e: React.DragEvent) => void,
    onEdit: (task: Task) => void,
    onDelete: (taskId: string) => void,
    color: string
}> = ({ status, title, tasks, onDragStart, onDrop, onDragOver, onEdit, onDelete, color }) => (
    <div 
        className="bg-dark-card/50 backdrop-blur-sm rounded-lg p-4 sm:p-5 w-full min-h-0 flex flex-col border border-dark-border/50 hover:border-dark-border transition-all duration-300 shadow-lg"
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
                    <TaskCard key={task.id} task={task} onDragStart={onDragStart} onEdit={onEdit} onDelete={onDelete} />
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
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingTask, setEditingTask] = useState<Task | null>(null);

    const handleAddTask = async (e: React.FormEvent) => {
        e.preventDefault();
        if (newTask.trim() === '') return;
        
        const now = new Date().toISOString();
        const newTaskItem: Omit<Task, 'id'> = {
            text: newTask,
            status: 'todo',
            description: '',
            priority: 'medium',
            createdAt: now,
            updatedAt: now,
            comments: []
        };

        const tasksColRef = collection(db, `users/${user.uid}/tasks`);
        const newDocRef = await addDoc(tasksColRef, newTaskItem);
        setTasks(prev => [{ ...newTaskItem, id: newDocRef.id }, ...prev]);
        setNewTask('');
    };

    const handleEditTask = (task: Task) => {
        setEditingTask(task);
        setIsModalOpen(true);
    };

    const handleSaveTask = async (taskData: Partial<Task>) => {
        if (!editingTask) return;

        const updatedTask = { ...editingTask, ...taskData };
        
        // Update local state
        setTasks(prev => prev.map(task => 
            task.id === editingTask.id ? updatedTask : task
        ));

        // Update firestore
        const taskDocRef = doc(db, `users/${user.uid}/tasks`, editingTask.id);
        await updateDoc(taskDocRef, taskData);
    };

    const handleDeleteTask = async (taskId: string) => {
        // Remove from local state
        setTasks(prev => prev.filter(task => task.id !== taskId));

        // Delete from firestore
        const taskDocRef = doc(db, `users/${user.uid}/tasks`, taskId);
        await deleteDoc(taskDocRef);
    };

    const handleAddComment = async (taskId: string, commentText: string) => {
        const newComment = {
            id: Date.now().toString(),
            text: commentText,
            createdAt: new Date().toISOString(),
            author: user.displayName || user.email || 'User'
        };

        // Update local state
        setTasks(prev => prev.map(task => 
            task.id === taskId 
                ? { ...task, comments: [...(task.comments || []), newComment] }
                : task
        ));

        // Update firestore
        const taskDocRef = doc(db, `users/${user.uid}/tasks`, taskId);
        const task = tasks.find(t => t.id === taskId);
        if (task) {
            await updateDoc(taskDocRef, { 
                comments: [...(task.comments || []), newComment],
                updatedAt: new Date().toISOString()
            });
        }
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
            task.id === id ? { ...task, status: newStatus, updatedAt: new Date().toISOString() } : task
        ));

        // Update firestore
        const taskDocRef = doc(db, `users/${user.uid}/tasks`, id);
        await updateDoc(taskDocRef, { 
            status: newStatus,
            updatedAt: new Date().toISOString()
        });
    };
    
    const columns: TaskStatus[] = ['todo', 'inprogress', 'done'];

    return (
        <div className="animate-fade-in space-y-4 lg:space-y-5">
            {/* Task Modal */}
            <TaskModal
                task={editingTask}
                isOpen={isModalOpen}
                onClose={() => {
                    setIsModalOpen(false);
                    setEditingTask(null);
                }}
                onSave={handleSaveTask}
                onDelete={handleDeleteTask}
                onAddComment={handleAddComment}
            />

            {/* Page Header */}
            <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3 sm:gap-4">
                <div>
                    <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black text-white leading-tight">
                        Task Board 📋
                    </h1>
                    <p className="text-sm text-dark-text-secondary mt-1">
                        Organize and track your tasks efficiently
                    </p>
                </div>
            </div>
            
            {/* Add Task Form - Enhanced */}
            <div className="bg-dark-card/50 backdrop-blur-sm rounded-lg p-4 sm:p-5 shadow-lg border border-dark-border/50">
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
                            onEdit={handleEditTask}
                            onDelete={handleDeleteTask}
                            color={colors[index]}
                        />
                    );
                })}
            </div>

            
        </div>
    );
};

export default Tasks;