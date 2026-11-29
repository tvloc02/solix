import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { Send, MessageSquare, X, RefreshCw, Loader, Upload, FileText, Trash2, Database } from 'lucide-react';
import { apiMethods } from '../../services/api';

const AIChatWidget = ({ isAdmin = false }) => {
    const [isOpen, setIsOpen] = useState(false);
    const [messages, setMessages] = useState([]);
    const [input, setInput] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [isConfirmingClear, setIsConfirmingClear] = useState(false);
    const [sessionId, setSessionId] = useState(null);
    const [showKnowledgePanel, setShowKnowledgePanel] = useState(false);
    const [knowledgeList, setKnowledgeList] = useState([]);

    const messagesEndRef = useRef(null);
    const fileInputRef = useRef(null);

    const CHATBOT_SESSION_ID_KEY = 'chatbotSessionId';
    const CHATBOT_SESSIONS_KEY = 'chatbotSessions';

    useEffect(() => {
        if (typeof window !== 'undefined') {
            const storedSessionId = localStorage.getItem(CHATBOT_SESSION_ID_KEY);
            let storedSessions = [];

            const storedSessionsRaw = localStorage.getItem(CHATBOT_SESSIONS_KEY);
            if (storedSessionsRaw) {
                try {
                    storedSessions = JSON.parse(storedSessionsRaw) || [];
                } catch {
                    storedSessions = [];
                }
            }

            if (storedSessionId) {
                setSessionId(storedSessionId);

                if (!storedSessions.find(s => s.id === storedSessionId)) {
                    storedSessions.push({
                        id: storedSessionId,
                        title: 'Đoạn chat hiện tại',
                        lastUpdated: new Date().toISOString(),
                    });
                }
            } else {
                const newId = `session-${Date.now()}`;
                setSessionId(newId);
                localStorage.setItem(CHATBOT_SESSION_ID_KEY, newId);

                storedSessions.push({
                    id: newId,
                    title: 'Đoạn chat mới',
                    lastUpdated: new Date().toISOString(),
                });
            }

            localStorage.setItem(CHATBOT_SESSIONS_KEY, JSON.stringify(storedSessions));
        }
    }, []);

    useEffect(() => {
        const loadChatHistory = async () => {
            if (!isOpen || !sessionId) return;
            try {
                const response = await apiMethods.aiChat.getChatHistory(sessionId);
                const history = response.data?.history || [];

                if (!Array.isArray(history)) {
                    setMessages([]);
                    return;
                }

                const mapped = [];
                history.forEach((item) => {
                    if (item.user_message) {
                        mapped.push({
                            id: `${item._id || ''}-u-${mapped.length}-${Date.now()}`,
                            text: item.user_message,
                            sender: 'user',
                            timestamp: item.timestamp || new Date().toISOString(),
                        });
                    }
                    if (item.bot_reply) {
                        mapped.push({
                            id: `${item._id || ''}-b-${mapped.length}-${Date.now()}`,
                            text: item.bot_reply,
                            sender: 'bot',
                            timestamp: item.timestamp || new Date().toISOString(),
                        });
                    }

                    if (!item.user_message && !item.bot_reply && (item.content || item.message)) {
                        mapped.push({
                            id: `${item._id || ''}-m-${mapped.length}-${Date.now()}`,
                            text: item.content || item.message || '',
                            sender: item.role === 'user' || item.sender === 'user' ? 'user' : 'bot',
                            timestamp: item.timestamp || new Date().toISOString(),
                        });
                    }
                });

                setMessages(mapped);
            } catch (error) {
                console.error('Error loading chat history:', error);
            }
        };

        loadChatHistory();
    }, [isOpen, sessionId]);

    useEffect(() => {
        scrollToBottom();
    }, [messages]);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    };

    const handleInputChange = (e) => {
        setInput(e.target.value);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!input.trim()) return;

        const userMessage = {
            id: Date.now(),
            text: input,
            sender: 'user',
            timestamp: new Date().toISOString(),
        };

        setMessages((prev) => [...prev, userMessage]);
        setInput('');
        setIsLoading(true);

        if (typeof window !== 'undefined' && sessionId) {
            try {
                const sessionsRaw = localStorage.getItem(CHATBOT_SESSIONS_KEY);
                const sessions = sessionsRaw ? (JSON.parse(sessionsRaw) || []) : [];

                const updated = [...sessions];
                const idx = updated.findIndex(s => s.id === sessionId);
                const newTitle = userMessage.text.length > 40 ? `${userMessage.text.slice(0, 40)}...` : userMessage.text;
                const nextStamp = userMessage.timestamp;

                if (idx >= 0) {
                    if (!updated[idx].title || updated[idx].title === 'Đoạn chat mới' || updated[idx].title === 'Đoạn chat hiện tại') {
                        updated[idx] = { ...updated[idx], title: newTitle, lastUpdated: nextStamp };
                    } else {
                        updated[idx] = { ...updated[idx], lastUpdated: nextStamp };
                    }
                } else {
                    updated.unshift({ id: sessionId, title: newTitle, lastUpdated: nextStamp });
                }

                localStorage.setItem(CHATBOT_SESSIONS_KEY, JSON.stringify(updated));
            } catch (storageError) {
                console.error('Failed to update chat sessions:', storageError);
            }
        }

        try {
            const response = await apiMethods.aiChat.sendMessage({
                message: userMessage.text,
                session_id: sessionId,
            });

            const botMessage = {
                id: Date.now() + 1,
                text: response.data.reply || 'Xin lỗi, tôi không thể trả lời ngay lúc này.',
                sender: 'bot',
                timestamp: new Date().toISOString(),
            };

            setMessages((prev) => [...prev, botMessage]);
        } catch (error) {
            console.error('Chat error:', error);
            const errorMessage = {
                id: Date.now() + 1,
                text: 'Có lỗi xảy ra khi kết nối với máy chủ.',
                sender: 'bot',
                isError: true,
                timestamp: new Date().toISOString(),
            };
            setMessages((prev) => [...prev, errorMessage]);
        } finally {
            setIsLoading(false);
        }
    };

    const handleClearHistory = () => {
        setMessages([]);
        setIsConfirmingClear(false);
        if (sessionId) {
            apiMethods.aiChat.clearHistory(sessionId).catch((error) => {
                console.error('Error clearing chat history:', error);
            });
        }
    };

    const toggleChat = () => {
        setIsOpen(!isOpen);
    };

    return (
        <div className="fixed bottom-6 right-6 z-[9999] font-sans">
            {/* Toggle Button */}
            {!isOpen && (
                <button
                    onClick={toggleChat}
                    className="w-14 h-14 bg-blue-600 hover:bg-blue-700 text-white rounded-full shadow-lg flex items-center justify-center transition-all duration-300 hover:scale-110 focus:outline-none focus:ring-4 focus:ring-blue-500/30"
                >
                    <MessageSquare size={28} />
                </button>
            )}

            {/* Chat Window */}
            {isOpen && (
                <div className={`flex flex-col bg-white dark:bg-slate-900 w-[380px] h-[600px] max-h-[80vh] rounded-2xl shadow-2xl border border-gray-200 dark:border-white/40 overflow-hidden transition-all duration-300 animate-in fade-in slide-in-from-bottom-10`}>
                    
                    {/* Header */}
                    <div className="bg-blue-600 dark:bg-slate-800 p-4 flex justify-between items-center text-white shadow-md z-10">
                        <div className="flex items-center gap-3">
                            <div className="w-8 h-8 bg-white/20 rounded-lg flex items-center justify-center backdrop-blur-sm">
                                <MessageSquare size={18} />
                            </div>
                            <div>
                                <h3 className="font-bold text-sm">Trợ lý ảo AI</h3>
                                <p className="text-xs text-blue-100 dark:text-slate-400 flex items-center gap-1">
                                    <span className="w-1.5 h-1.5 bg-green-400 rounded-full animate-pulse"></span>
                                    Sẵn sàng hỗ trợ
                                </p>
                            </div>
                        </div>
                        <div className="flex items-center gap-1">
                            {isAdmin && (
                                <button
                                    onClick={() => setShowKnowledgePanel(!showKnowledgePanel)}
                                    className="p-2 hover:bg-white/10 rounded-lg transition-colors"
                                    title="Knowledge Base"
                                >
                                    <Database size={18} />
                                </button>
                            )}
                            <button
                                onClick={() => setIsConfirmingClear(true)}
                                className="p-2 hover:bg-white/10 rounded-lg transition-colors"
                                title="Xóa lịch sử"
                            >
                                <RefreshCw size={18} />
                            </button>
                            <button
                                onClick={toggleChat}
                                className="p-2 hover:bg-white/10 rounded-lg transition-colors"
                            >
                                <X size={20} />
                            </button>
                        </div>
                    </div>

                    {/* Knowledge Panel (Admin Only) */}
                    {isAdmin && showKnowledgePanel && (
                        <div className="bg-gray-50 dark:bg-slate-950 p-4 border-b border-gray-200 dark:border-white/40 max-h-40 overflow-y-auto">
                            <div className="flex justify-between items-center mb-2">
                                <h4 className="text-xs font-bold text-gray-500 dark:text-slate-400 uppercase">Knowledge Base</h4>
                                <button className="text-blue-600 dark:text-blue-400 text-xs hover:underline flex items-center gap-1">
                                    <Upload size={12} /> Upload
                                </button>
                            </div>
                            {knowledgeList.length === 0 ? (
                                <p className="text-xs text-gray-400 dark:text-slate-500 italic">Chưa có tài liệu nào.</p>
                            ) : (
                                <ul className="space-y-1">
                                    {knowledgeList.map((file, index) => (
                                        <li key={index} className="flex items-center gap-2 text-xs text-gray-700 dark:text-slate-300">
                                            <FileText size={12} /> {file.name}
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </div>
                    )}

                    {/* Messages Area */}
                    <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-gray-50 dark:bg-slate-950/50 custom-scrollbar">
                        {messages.length === 0 && (
                            <div className="flex flex-col items-center justify-center h-full text-center p-6 opacity-60">
                                <div className="w-16 h-16 bg-blue-100 dark:bg-blue-500/10 rounded-full flex items-center justify-center mb-4">
                                    <MessageSquare className="w-8 h-8 text-blue-600 dark:text-blue-400" />
                                </div>
                                <h4 className="text-gray-900 dark:text-slate-200 font-semibold mb-1">Xin chào!</h4>
                                <p className="text-sm text-gray-500 dark:text-slate-400">Tôi có thể giúp gì cho bạn về hệ thống quản lý minh chứng?</p>
                            </div>
                        )}
                        
                        {messages.map((msg) => (
                            <div
                                key={msg.id}
                                className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}
                            >
                                <div
                                    className={`max-w-[85%] rounded-2xl p-3.5 text-sm shadow-sm ${
                                        msg.sender === 'user'
                                            ? 'bg-blue-600 text-white rounded-br-none'
                                            : 'bg-white dark:bg-slate-800 dark:text-slate-200 border border-gray-100 dark:border-white/5 rounded-bl-none text-gray-800'
                                    } ${msg.isError ? 'bg-red-50 dark:bg-red-500/10 border-red-200 dark:border-red-500/20 text-red-600 dark:text-red-400' : ''}`}
                                >
                                    <p className="leading-relaxed whitespace-pre-wrap">{msg.text}</p>
                                    <span className={`text-[10px] mt-1 block opacity-70 ${msg.sender === 'user' ? 'text-blue-100' : 'text-gray-400 dark:text-slate-500'}`}>
                                        {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                    </span>
                                </div>
                            </div>
                        ))}
                        {isLoading && (
                            <div className="flex justify-start">
                                <div className="bg-white dark:bg-slate-800 border border-gray-100 dark:border-white/5 rounded-2xl rounded-bl-none p-4 shadow-sm flex items-center gap-2">
                                    <span className="w-2 h-2 bg-blue-600 dark:bg-blue-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></span>
                                    <span className="w-2 h-2 bg-blue-600 dark:bg-blue-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></span>
                                    <span className="w-2 h-2 bg-blue-600 dark:bg-blue-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></span>
                                </div>
                            </div>
                        )}
                        <div ref={messagesEndRef} />
                    </div>

                    {/* Input Area */}
                    <form onSubmit={handleSubmit} className="p-3 bg-white dark:bg-slate-900 border-t border-gray-100 dark:border-white/40">
                        <div className="relative flex items-end gap-2 bg-gray-100 dark:bg-slate-950 rounded-xl p-2 border border-transparent focus-within:border-blue-500/30 focus-within:bg-white dark:focus-within:bg-slate-900 transition-all">
                            <textarea
                                value={input}
                                onChange={handleInputChange}
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter' && !e.shiftKey) {
                                        e.preventDefault();
                                        handleSubmit(e);
                                    }
                                }}
                                placeholder="Nhập câu hỏi..."
                                className="w-full bg-transparent border-none focus:ring-0 text-sm text-gray-900 dark:text-slate-100 placeholder-gray-400 dark:placeholder-slate-500 resize-none max-h-32 py-2 pl-2"
                                rows={1}
                                style={{ minHeight: '40px' }}
                            />
                            <button
                                type="submit"
                                className={`p-2 rounded-lg mb-0.5 transition-all ${
                                    input.trim() 
                                        ? 'bg-blue-600 text-white shadow-md hover:bg-blue-700' 
                                        : 'bg-gray-200 dark:bg-slate-800 text-gray-400 dark:text-slate-500 cursor-not-allowed'
                                }`}
                                disabled={isLoading || !input.trim()}
                            >
                                <Send size={18} />
                            </button>
                        </div>
                    </form>
                </div>
            )}

            {/* Clear History Confirmation Modal */}
            {isConfirmingClear && (
                <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[10000] flex items-center justify-center p-4">
                    <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 max-w-sm w-full shadow-2xl border border-gray-200 dark:border-white/40 animate-in fade-in zoom-in duration-200">
                        <div className="w-12 h-12 bg-red-100 dark:bg-red-500/10 rounded-full flex items-center justify-center mb-4 mx-auto">
                            <Trash2 className="w-6 h-6 text-red-600 dark:text-red-400" />
                        </div>
                        <h4 className="text-lg font-bold mb-2 text-center text-gray-900 dark:text-slate-100">Xóa lịch sử chat?</h4>
                        <p className="text-gray-600 dark:text-slate-400 text-center mb-6 text-sm">
                            Hành động này sẽ xóa toàn bộ cuộc trò chuyện hiện tại và không thể hoàn tác.
                        </p>
                        <div className="flex justify-center space-x-3">
                            <button
                                onClick={() => setIsConfirmingClear(false)}
                                className="px-5 py-2.5 bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-slate-300 rounded-xl hover:bg-gray-200 dark:hover:bg-slate-700 font-medium text-sm transition-colors"
                            >
                                Hủy
                            </button>
                            <button
                                onClick={handleClearHistory}
                                className="px-5 py-2.5 bg-red-600 text-white rounded-xl hover:bg-red-700 font-medium text-sm shadow-lg shadow-red-500/30 transition-colors"
                            >
                                Xóa ngay
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default AIChatWidget;