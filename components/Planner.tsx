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
                    const modelMessage: ChatMessage = { id: (Date.now() + 1).toString(), role: 'model', text: chunkText };
                    setMessages(prev => [...prev, modelMessage]);
                    firstChunk = false;
                } else {
                    setMessages(prev => prev.map((msg, index) => 
                        index === prev.length - 1 ? { ...msg, text: msg.text + chunkText } : msg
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
            recognition.onresult = (event) => {
                const transcript = event.results[0][0].transcript;
                setInput(transcript);
                setIsListening(false);
                handleSendMessage(transcript);
            };
            recognition.onerror = (event) => {
                console.error('Speech recognition error', event.error);
                setIsListening(false);
            };
        }
    };

    return (
        <div className="animate-fade-in flex flex-col h-[calc(100vh-80px)] max-w-4xl mx-auto">
            <h2 className="text-4xl font-extrabold text-white mb-4 text-center">AI Planner</h2>
            <p className="text-center text-dark-text-secondary mb-6">Ask me anything about your tasks, expenses, or wardrobe. Try voice commands!</p>
            
            <div className="flex-grow bg-dark-card rounded-xl shadow-lg p-4 overflow-y-auto flex flex-col space-y-4">
                {messages.length === 0 && (
                     <div className="flex flex-col items-center justify-center h-full text-dark-text-secondary">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-16 w-16 text-gray-600" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" /></svg>
                        <p className="mt-4 text-lg">Chat history is clear</p>
                        <p>Ask a question to begin!</p>
                     </div>
                )}
                {messages.map((msg) => (
                    <div key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                        <div className={`max-w-lg lg:max-w-xl px-4 py-3 rounded-2xl ${msg.role === 'user' ? 'bg-brand-primary text-white' : 'bg-gray-700 text-dark-text-primary'}`}>
                            <p className="whitespace-pre-wrap">{msg.text}</p>
                        </div>
                    </div>
                ))}
                {isLoading && (
                     <div className="flex justify-start">
                        <div className="max-w-lg lg:max-w-xl px-4 py-3 rounded-2xl bg-gray-700 text-dark-text-primary">
                            <div className="flex items-center space-x-2">
                                <div className="w-2 h-2 rounded-full bg-gray-400 animate-pulse"></div>
                                <div className="w-2 h-2 rounded-full bg-gray-400 animate-pulse [animation-delay:0.2s]"></div>
                                <div className="w-2 h-2 rounded-full bg-gray-400 animate-pulse [animation-delay:0.4s]"></div>
                            </div>
                        </div>
                    </div>
                )}
                <div ref={messagesEndRef} />
            </div>

            <form onSubmit={(e) => { e.preventDefault(); handleSendMessage(input); }} className="flex gap-4 mt-6">
                <input
                    type="text"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    placeholder={isListening ? "Listening..." : "Ask your AI assistant..."}
                    className="flex-grow bg-dark-card border-2 border-dark-border rounded-lg p-3 text-dark-text-primary focus:outline-none focus:ring-2 focus:ring-brand-primary transition"
                    disabled={isLoading}
                />
                 {recognition && (
                     <button type="button" onClick={toggleListen} disabled={isLoading} className={`p-3 rounded-lg transition-colors ${isListening ? 'bg-red-500' : 'bg-brand-primary hover:bg-brand-secondary'} text-white`}>
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-14 0m7 10v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" /></svg>
                    </button>
                 )}
                <button type="submit" disabled={isLoading || !input} className="bg-brand-primary hover:bg-brand-secondary text-white font-bold py-3 px-6 rounded-lg transition-colors flex-shrink-0 disabled:bg-gray-500 disabled:cursor-not-allowed">
                    Send
                </button>
            </form>
        </div>
    );
};

export default Planner;