import React, { useState, useEffect, useRef, useContext } from 'react';
import { AuthContext, API_URL } from '../context/AuthContext';
import { Send, Dumbbell, Sparkles, AlertCircle, RefreshCw } from 'lucide-react';

const SUGGESTIONS = [
  "How can I hit my step goal?",
  "Explain my current BMI category",
  "Give me a Telangana protein dinner idea",
  "How do streaks work?"
];

export default function Chatbot() {
  const { getHeaders } = useContext(AuthContext);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [fetchingHistory, setFetchingHistory] = useState(true);
  const [error, setError] = useState(null);
  
  const chatEndRef = useRef(null);

  const fetchChatHistory = async () => {
    try {
      const res = await fetch(`${API_URL}/ai/history`, {
        headers: getHeaders()
      });
      if (res.ok) {
        const data = await res.json();
        setMessages(data);
      }
    } catch (err) {
      console.error('Error fetching chat history', err);
    } finally {
      setFetchingHistory(false);
    }
  };

  useEffect(() => {
    fetchChatHistory();
  }, []);

  const scrollToBottom = () => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, loading]);

  const handleSend = async (messageText) => {
    if (!messageText.trim()) return;
    
    // Add user message locally
    const userMsg = { _id: Date.now(), sender: 'user', message: messageText };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setLoading(true);
    setError(null);

    try {
      const res = await fetch(`${API_URL}/ai/chat`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({ message: messageText })
      });

      if (res.ok) {
        const data = await res.json();
        const aiMsg = { _id: Date.now() + 1, sender: 'ai', message: data.message };
        setMessages(prev => [...prev, aiMsg]);
      } else {
        throw new Error('Failed to get coach reply');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const onSubmit = (e) => {
    e.preventDefault();
    handleSend(input);
  };

  if (fetchingHistory) {
    return (
      <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center bg-gray-50 dark:bg-darkBg text-gray-900 dark:text-white">
        <div className="flex flex-col items-center space-y-4">
          <RefreshCw className="w-12 h-12 text-cyan-500 animate-spin" />
          <span className="text-lg font-semibold tracking-wider">Connecting to AI Fitness Coach...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-gray-50 dark:bg-darkBg transition-colors duration-300 flex flex-col relative">
      
      {/* Background glow effects */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-cyan-500/5 rounded-full blur-3xl pointer-events-none"></div>
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-emerald-500/5 rounded-full blur-3xl pointer-events-none"></div>

      {/* Main chat section */}
      <div className="flex-1 max-w-4xl w-full mx-auto px-4 py-6 flex flex-col space-y-4 z-10 overflow-hidden h-full">
        
        {/* Coach header profile info */}
        <div className="flex items-center space-x-3 glass-panel-light dark:glass-panel p-4 rounded-2xl border border-gray-200/50 dark:border-gray-800/50 shadow-md">
          <div className="bg-gradient-to-br from-cyan-500 to-emerald-500 p-2.5 rounded-xl text-white shadow-lg shadow-cyan-500/10">
            <Dumbbell className="w-5 h-5 animate-bounce" />
          </div>
          <div>
            <h3 className="font-extrabold text-sm flex items-center space-x-1.5">
              <span>FitMate AI Coach</span>
              <Sparkles className="w-3.5 h-3.5 text-cyan-400 fill-cyan-400 animate-pulse" />
            </h3>
            <span className="text-[10px] text-emerald-500 font-semibold uppercase tracking-wider block">Active Online</span>
          </div>
        </div>

        {/* Message Container Area */}
        <div className="flex-1 glass-panel-light dark:glass-panel border border-gray-200/50 dark:border-gray-800/50 rounded-2xl p-4 overflow-y-auto space-y-4 shadow-inner min-h-[300px]">
          {messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center p-8 space-y-4 text-gray-400">
              <Dumbbell className="w-12 h-12 text-gray-300 dark:text-gray-700 animate-pulse" />
              <div className="space-y-1 max-w-sm">
                <p className="font-bold text-sm">Start a conversation with your FitMate Coach!</p>
                <p className="text-xs text-gray-500">Ask about custom Telangana diet tips, workouts, hydration, streaks, or general health guidelines.</p>
              </div>
            </div>
          ) : (
            messages.map((msg) => {
              const isUser = msg.sender === 'user';
              return (
                <div
                  key={msg._id}
                  className={`flex ${isUser ? 'justify-end' : 'justify-start'} animate-fadeIn`}
                >
                  <div
                    className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-sm shadow-md border ${
                      isUser
                        ? 'bg-gradient-to-r from-cyan-500 to-emerald-500 text-white border-transparent'
                        : 'bg-white/90 dark:bg-gray-900/90 text-gray-800 dark:text-gray-200 border-gray-200 dark:border-gray-850'
                    }`}
                  >
                    <p className="whitespace-pre-wrap leading-relaxed">{msg.message}</p>
                  </div>
                </div>
              );
            })
          )}

          {/* typing animation */}
          {loading && (
            <div className="flex justify-start animate-pulse">
              <div className="bg-white/90 dark:bg-gray-900/90 border border-gray-200 dark:border-gray-800 rounded-2xl px-4 py-3 text-sm flex space-x-1 items-center">
                <div className="w-2.5 h-2.5 bg-cyan-500 rounded-full animate-bounce"></div>
                <div className="w-2.5 h-2.5 bg-emerald-500 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                <div className="w-2.5 h-2.5 bg-cyan-500 rounded-full animate-bounce" style={{ animationDelay: '0.4s' }}></div>
              </div>
            </div>
          )}

          {error && (
            <div className="flex items-center justify-center space-x-2 bg-rose-500/10 border border-rose-500/30 text-rose-500 p-3 rounded-xl text-xs">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div ref={chatEndRef} />
        </div>

        {/* Suggestion Chips */}
        {messages.length === 0 && (
          <div className="flex flex-wrap gap-2 justify-center">
            {SUGGESTIONS.map((s, idx) => (
              <button
                key={idx}
                onClick={() => handleSend(s)}
                className="text-xs px-3.5 py-2 rounded-xl bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-600 dark:text-cyan-400 border border-cyan-500/20 hover:scale-[1.02] active:scale-95 transition-all font-semibold"
              >
                {s}
              </button>
            ))}
          </div>
        )}

        {/* Text Input Panel */}
        <form onSubmit={onSubmit} className="flex gap-2 items-center">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Type your fitness or diet query..."
            className="flex-1 px-4 py-3.5 rounded-2xl border border-gray-300 dark:border-gray-800 bg-white/70 dark:bg-black/20 text-gray-950 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-cyan-500 text-sm shadow-md transition-all"
            disabled={loading}
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="p-3.5 bg-gradient-to-r from-cyan-500 to-emerald-500 hover:from-cyan-600 hover:to-emerald-600 text-white rounded-2xl shadow-lg shadow-cyan-500/20 transition-all hover:scale-105 active:scale-95 disabled:opacity-40"
          >
            <Send className="w-5 h-5" />
          </button>
        </form>

      </div>
    </div>
  );
}
