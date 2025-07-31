import React, { useState, useEffect, useRef } from 'react';
import { ChatMessage } from '../types';
import { sendMessageToPlanner } from '../services/geminiService';

// Check for browser support for SpeechRecognition
const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
const recognition = SpeechRecognition ? new SpeechRecognition() : null;
if (recognition) {
    recognition.continuous = false;
    recognition.lang = 'en-US';
    recognition.interimResults = false;
}

const Planner: React.FC<{ allData: object }> = ({ allData }) => {
    const [messages, setMessages] = useState<ChatMessage[]>(() => {
        const saved = sessionStorage.getItem('plannerChat');
        return saved ? JSON.parse(saved) : [];
    });
    const [input, setInput] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [isListening, setIsListening] = useState(false);
    const messagesEndRef = useRef<null | HTMLDivElement>(null);

    useEffect(() => {
        sessionStorage.setItem('plannerChat', JSON.stringify(messages));
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);

    const handleSendMessage = async (messageText: string) => {
        if (messageText.trim() === '' || isLoading) return;

        const userMessage: ChatMessage = { id: Date.now().toString(), role: 'user', text: messageText };
        setMessages(prev => [...prev, userMessage]);
        setInput('');
        setIsLoading(true);

        const history = messages.filter(m => m.role === 'user' || m.role === 'model');

        try {
            const stream = await sendMessageToPlanner(messageText, history, allData);
            let firstChunk = true;
            
            for await (const chunk of stream) {
                const chunkText = chunk.text;
                if (firstChunk) {
                    const modelMessage: ChatMessage = { id: (Date.now() + 1).toString(), role: 'model', text: chunkText || '' };
                    setMessages(prev => [...prev, modelMessage]);
                    firstChunk = false;
                } else {
                    setMessages(prev => prev.map((msg, index) => 
                        index === prev.length - 1 ? { ...msg, text: msg.text + (chunkText || '') } : msg
                    ));
                }
            }
        } catch (error) {
            console.error("Error sending message:", error);
            const errorMessage: ChatMessage = { id: (Date.now() + 1).toString(), role: 'model', text: "Sorry, I couldn't connect to the AI. Please check your connection or API key." };
            setMessages(prev => [...prev, errorMessage]);
        } finally {
            setIsLoading(false);
        }
    };
    
    const toggleListen = () => {
        if (!recognition) return;

        if (isListening) {
            recognition.stop();
            setIsListening(false);
        } else {
            recognition.start();
            setIsListening(true);
            recognition.onresult = (event: any) => {
                const transcript = event.results[0][0].transcript;
                setInput(transcript);
                setIsListening(false);
                handleSendMessage(transcript);
            };
            recognition.onerror = (event: any) => {
                console.error('Speech recognition error', event.error);
                setIsListening(false);
            };
        }
    };

    return (
        <div className="animate-fade-in flex flex-col h-[calc(100vh-5rem)] lg:h-[calc(100vh-6rem)] max-w-4xl mx-auto pb-safe">
            {/* Header */}
            <div className="text-center mb-4">
                <div className="flex items-center justify-center gap-2 mb-3">
                    <div className="w-10 h-10 bg-gradient-to-br from-purple-500 to-pink-500 rounded-lg flex items-center justify-center shadow-lg">
                        <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                        </svg>
                    </div>
                    <div>
                        <h2 className="text-xl lg:text-2xl font-extrabold text-white">AI Planner</h2>
                        <p className="text-xs lg:text-sm text-gray-400">Your intelligent life assistant</p>
                    </div>
                </div>
                <p className="text-gray-300 max-w-2xl mx-auto leading-relaxed text-sm">
                    Ask me anything about your tasks, expenses, wardrobe, or get personalized recommendations. 
                    {recognition && " Try voice commands too!"}
                </p>
            </div>
            
            {/* Chat Container */}
            <div className="flex-grow bg-dark-card/80 backdrop-blur-sm border border-gray-700/50 rounded-xl shadow-xl overflow-hidden flex flex-col">
                {/* Messages Area */}
                <div className="flex-grow p-3 lg:p-4 overflow-y-auto custom-scrollbar">
                    <div className="space-y-3">
                        {messages.length === 0 && (
                            <div className="flex flex-col items-center justify-center h-full text-gray-400 py-8">
                                <div className="w-16 h-16 bg-gradient-to-br from-gray-700 to-gray-800 rounded-full flex items-center justify-center mb-4">
                                    <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                                    </svg>
                                </div>
                                <h3 className="text-lg font-semibold text-white mb-2">Start a conversation</h3>
                                <p className="text-center mb-4 max-w-sm text-sm">Ask me about your data, get insights, or request planning help!</p>
                                
                                {/* Quick Actions */}
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 w-full max-w-md">
                                    <button 
                                        onClick={() => handleSendMessage("What are my top expenses this month?")}
                                        className="p-2.5 bg-gray-800/50 hover:bg-gray-700/50 border border-gray-600/30 rounded-lg text-left transition-all duration-200 group"
                                    >
                                        <div className="flex items-center gap-2">
                                            <div className="w-6 h-6 bg-green-500/20 rounded-md flex items-center justify-center">
                                                <svg className="w-3 h-3 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1" />
                                                </svg>
                                            </div>
                                            <div>
                                                <p className="text-xs font-medium text-white group-hover:text-brand-primary transition-colors">Expense Analysis</p>
                                            </div>
                                        </div>
                                    </button>
                                    
                                    <button 
                                        onClick={() => handleSendMessage("What tasks should I prioritize today?")}
                                        className="p-2.5 bg-gray-800/50 hover:bg-gray-700/50 border border-gray-600/30 rounded-lg text-left transition-all duration-200 group"
                                    >
                                        <div className="flex items-center gap-2">
                                            <div className="w-6 h-6 bg-blue-500/20 rounded-md flex items-center justify-center">
                                                <svg className="w-3 h-3 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
                                                </svg>
                                            </div>
                                            <div>
                                                <p className="text-xs font-medium text-white group-hover:text-brand-primary transition-colors">Task Planning</p>
                                            </div>
                                        </div>
                                    </button>
                                </div>
                            </div>
                        )}
                        
                        {messages.map((msg, index) => (
                            <div key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'} animate-fade-in`} style={{animationDelay: `${index * 50}ms`}}>
                                <div className={`max-w-[85%] sm:max-w-lg lg:max-w-xl px-3 py-2 rounded-xl shadow-lg ${
                                    msg.role === 'user' 
                                        ? 'bg-gradient-to-r from-brand-primary to-brand-secondary text-white ml-3' 
                                        : 'bg-gray-800/80 border border-gray-700/50 text-gray-100 mr-3 backdrop-blur-sm'
                                }`}>
                                    {msg.role === 'model' && (
                                        <div className="flex items-center gap-1.5 mb-1.5 pb-1.5 border-b border-gray-600/30">
                                            <div className="w-5 h-5 bg-gradient-to-br from-purple-500 to-pink-500 rounded-full flex items-center justify-center">
                                                <svg className="w-2.5 h-2.5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                                                </svg>
                                            </div>
                                            <span className="text-xs font-medium text-gray-400">AI Assistant</span>
                                        </div>
                                    )}
                                    <p className="whitespace-pre-wrap leading-relaxed text-sm">{msg.text}</p>
                                </div>
                            </div>
                        ))}
                        
                        {isLoading && (
                            <div className="flex justify-start animate-fade-in">
                                <div className="max-w-lg px-3 py-2 rounded-xl bg-gray-800/80 border border-gray-700/50 backdrop-blur-sm mr-3">
                                    <div className="flex items-center gap-1.5 mb-1.5 pb-1.5 border-b border-gray-600/30">
                                        <div className="w-5 h-5 bg-gradient-to-br from-purple-500 to-pink-500 rounded-full flex items-center justify-center">
                                            <svg className="w-2.5 h-2.5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                                            </svg>
                                        </div>
                                        <span className="text-xs font-medium text-gray-400">AI Assistant</span>
                                    </div>
                                    <div className="flex items-center space-x-1">
                                        <div className="w-1.5 h-1.5 rounded-full bg-purple-400 animate-bounce" style={{animationDelay: '0ms'}}></div>
                                        <div className="w-1.5 h-1.5 rounded-full bg-purple-400 animate-bounce" style={{animationDelay: '150ms'}}></div>
                                        <div className="w-1.5 h-1.5 rounded-full bg-purple-400 animate-bounce" style={{animationDelay: '300ms'}}></div>
                                        <span className="text-xs text-gray-400 ml-1.5">Thinking...</span>
                                    </div>
                                </div>
                            </div>
                        )}
                        <div ref={messagesEndRef} />
                    </div>
                </div>

                {/* Input Area */}
                <div className="border-t border-gray-700/50 p-3 lg:p-4 bg-gray-800/30 backdrop-blur-sm">
                    <form onSubmit={(e) => { e.preventDefault(); handleSendMessage(input); }} className="flex gap-2">
                        <div className="flex-grow relative">
                            <input
                                type="text"
                                value={input}
                                onChange={(e) => setInput(e.target.value)}
                                placeholder={isListening ? "🎤 Listening..." : "Ask your AI assistant anything..."}
                                className="w-full bg-gray-800/80 border border-gray-600/50 rounded-lg py-2.5 px-3 pr-10 text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-brand-primary focus:border-transparent transition-all duration-200 text-sm"
                                disabled={isLoading}
                            />
                            {recognition && (
                                <button 
                                    type="button" 
                                    onClick={toggleListen} 
                                    disabled={isLoading}
                                    className={`absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-md transition-all duration-200 ${
                                        isListening 
                                            ? 'bg-red-500 hover:bg-red-600 text-white animate-pulse' 
                                            : 'bg-gray-700 hover:bg-gray-600 text-gray-300'
                                    } disabled:opacity-50 disabled:cursor-not-allowed`}
                                >
                                    <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-14 0m7 10v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
                                    </svg>
                                </button>
                            )}
                        </div>
                        <button 
                            type="submit" 
                            disabled={isLoading || !input.trim()} 
                            className="bg-gradient-to-r from-brand-primary to-brand-secondary hover:from-brand-secondary hover:to-brand-primary text-white font-semibold py-2.5 px-4 rounded-lg transition-all duration-200 shadow-lg hover:shadow-xl disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none flex items-center gap-1.5"
                        >
                            {isLoading ? (
                                <div className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                            ) : (
                                <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                                </svg>
                            )}
                            <span className="hidden sm:inline text-sm">Send</span>
                        </button>
                    </form>
                </div>
            </div>
        </div>
    );
};

export default Planner;