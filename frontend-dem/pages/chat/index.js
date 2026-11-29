import { useState, useEffect, useRef } from 'react'
import { useAuth } from '../../contexts/AuthContext'
import Layout from '../../components/common/Layout'
import Loading from '../../components/common/Loading'
import {
    Send, RefreshCw, Loader2, Clock, Trash2, Brain, Menu, Plus, MessageSquare
} from 'lucide-react'
import toast from 'react-hot-toast'
import { apiMethods } from '../../services/api'
import { confirmModal } from '../../components/common/ConfirmModal'

// --- TRANG CHÍNH ---
export default function ChatbotPage() {
    const { user, isLoading } = useAuth()

    const [messages, setMessages] = useState([])
    const [input, setInput] = useState('')
    const [chatLoading, setChatLoading] = useState(false)
    const [sessionId, setSessionId] = useState(null)
    const [showTypingIndicator, setShowTypingIndicator] = useState(false)
    const [historyLoading, setHistoryLoading] = useState(false)
    const [chatSessions, setChatSessions] = useState([])
    const [showHistory, setShowHistory] = useState(true)

    const [aiMeta, setAiMeta] = useState(null)

    const messagesEndRef = useRef(null)

    useEffect(() => {
        if (typeof window !== 'undefined') {
            const storedSessionsRaw = localStorage.getItem('chatbotSessions')
            let storedSessions = []
            if (storedSessionsRaw) {
                try {
                    storedSessions = JSON.parse(storedSessionsRaw) || []
                } catch {
                    storedSessions = []
                }
            }

            const storedSessionId = localStorage.getItem('chatbotSessionId')
            if (storedSessionId) {
                setSessionId(storedSessionId)

                if (!storedSessions.find(s => s.id === storedSessionId)) {
                    storedSessions.push({
                        id: storedSessionId,
                        title: 'Đoạn chat hiện tại',
                        lastUpdated: new Date().toISOString(),
                    })
                }
            } else {
                const newId = `session-${Date.now()}`
                setSessionId(newId)
                localStorage.setItem('chatbotSessionId', newId)

                storedSessions.push({
                    id: newId,
                    title: 'Đoạn chat mới',
                    lastUpdated: new Date().toISOString(),
                })
            }

            setChatSessions(storedSessions)
            localStorage.setItem('chatbotSessions', JSON.stringify(storedSessions))
        }
    }, [])

    useEffect(() => {
        const loadChatHistory = async () => {
            if (!sessionId) return
            setHistoryLoading(true)
            try {
                const response = await apiMethods.aiChat.getChatHistory(sessionId)
                const history = response.data?.history || []

                if (Array.isArray(history)) {
                    const mapped = []

                    history.forEach((item) => {
                        if (item.user_message) {
                            mapped.push({
                                role: 'user',
                                content: item.user_message,
                                timestamp: item.timestamp || new Date().toISOString(),
                            })
                        }
                        if (item.bot_reply) {
                            mapped.push({
                                role: 'bot',
                                content: item.bot_reply,
                                timestamp: item.timestamp || new Date().toISOString(),
                            })
                        }

                        if (!item.user_message && !item.bot_reply && (item.content || item.message)) {
                            mapped.push({
                                role: item.role || (item.sender === 'user' ? 'user' : 'bot'),
                                content: item.content || item.message || '',
                                timestamp: item.timestamp || new Date().toISOString(),
                            })
                        }
                    })

                    setMessages(mapped)
                }
            } catch (error) {
                console.error('Error loading chat history:', error)
            } finally {
                setHistoryLoading(false)
            }
        }

        loadChatHistory()
    }, [sessionId])

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
    }, [messages, showTypingIndicator])

    const breadcrumbItems = [
        { name: 'AI Assistant', icon: Brain }
    ]

    const handleSendMessage = async (e) => {
        e.preventDefault()
        const userMessage = input.trim()
        if (!userMessage || !sessionId) return

        const newMessage = {
            role: 'user',
            content: userMessage,
            timestamp: new Date().toISOString()
        }
        setMessages(prev => [...prev, newMessage])
        setChatSessions(prev => {
            const updated = [...prev]
            const idx = updated.findIndex(s => s.id === sessionId)
            const newTitle = userMessage.length > 40 ? `${userMessage.slice(0, 40)}...` : userMessage
            if (idx >= 0) {
                if (!updated[idx].title || updated[idx].title === 'Đoạn chat mới' || updated[idx].title === 'Đoạn chat hiện tại') {
                    updated[idx] = {
                        ...updated[idx],
                        title: newTitle,
                        lastUpdated: newMessage.timestamp,
                    }
                } else {
                    updated[idx] = {
                        ...updated[idx],
                        lastUpdated: newMessage.timestamp,
                    }
                }
            }
            if (typeof window !== 'undefined') {
                localStorage.setItem('chatbotSessions', JSON.stringify(updated))
            }
            return updated
        })

        setInput('')
        setChatLoading(true)
        setShowTypingIndicator(true)

        try {
            const response = await apiMethods.aiChat.sendMessage({
                message: userMessage,
                session_id: sessionId
            })

            const botReply = response.data.reply || "Xin lỗi, tôi không nhận được phản hồi."
            if (response.data?.meta) {
                setAiMeta(response.data.meta)
            }

            setTimeout(() => {
                const botMessage = {
                    role: 'bot',
                    content: botReply,
                    timestamp: new Date().toISOString()
                }
                setMessages(prev => [...prev, botMessage])
                setShowTypingIndicator(false)
            }, 500)

        } catch (error) {
            const errorMessage = error.response?.data?.reply || "Lỗi kết nối tới AI service."
            setMessages(prev => [...prev, {
                role: 'error',
                content: errorMessage,
                timestamp: new Date().toISOString()
            }])
            setShowTypingIndicator(false)
        } finally {
            setChatLoading(false)
        }
    }

    const handleClearHistory = async () => {
        if (!sessionId) {
            setMessages([])
            return
        }

        try {
            await apiMethods.aiChat.clearHistory(sessionId)
            setMessages([])
            toast.success("Đã xóa nội dung đoạn chat hiện tại")
        } catch (error) {
            console.error('Error clearing chat history:', error)
            toast.error("Lỗi khi xóa lịch sử")
        }
    }

    const handleNewChat = () => {
        const newId = `session-${Date.now()}`
        const createdAt = new Date().toISOString()

        setSessionId(newId)
        setMessages([])

        setChatSessions(prev => {
            const updated = [
                {
                    id: newId,
                    title: 'Đoạn chat mới',
                    lastUpdated: createdAt,
                },
                ...prev,
            ]
            if (typeof window !== 'undefined') {
                localStorage.setItem('chatbotSessions', JSON.stringify(updated))
            }
            return updated
        })

        if (typeof window !== 'undefined') {
            localStorage.setItem('chatbotSessionId', newId)
        }
    }

    const handleSelectSession = (id) => {
        if (id === sessionId) return
        setMessages([])
        setSessionId(id)
        if (typeof window !== 'undefined') {
            localStorage.setItem('chatbotSessionId', id)
        }
    }

    const handleDeleteSession = async (e, id) => {
        e.stopPropagation();
        const confirmed = await confirmModal({
            title: 'Xác nhận xóa hội thoại',
            message: 'Bạn có chắc chắn muốn xóa đoạn hội thoại này? Lịch sử cuộc trò chuyện sẽ bị xóa.',
            confirmText: 'Xóa hội thoại',
            type: 'danger'
        });
        if (!confirmed) return;

        const newSessions = chatSessions.filter(s => s.id !== id);
        setChatSessions(newSessions);
        if (typeof window !== 'undefined') {
            localStorage.setItem('chatbotSessions', JSON.stringify(newSessions));
        }

        if (id === sessionId) {
            if (newSessions.length > 0) {
                handleSelectSession(newSessions[0].id);
            } else {
                handleNewChat();
            }
        }
    }

    const getAiLabel = () => {
        const model = String(aiMeta?.model || '').trim()
        if (!model) return 'AI Assistant'
        const lowered = model.toLowerCase()
        if (lowered.includes('gpt') || lowered.includes('openai')) return `ChatGPT (${model})`
        if (lowered.includes('gemini')) return `Gemini (${model})`
        return model
    }

    const renderInline = (text) => {
        const raw = String(text || '')
        const parts = raw.split(/(\*\*[^*]+\*\*)/g)
        return parts.map((part, idx) => {
            if (part.startsWith('**') && part.endsWith('**')) {
                return <strong key={idx} className="font-bold">{part.slice(2, -2)}</strong>
            }
            return <span key={idx}>{part}</span>
        })
    }

    const renderBotMessage = (text) => {
        const lines = String(text || '').split('\n')
            .filter(line => !String(line || '').trimStart().startsWith('Nguồn:'))
        return (
            <div className="space-y-2 leading-relaxed">
                {lines.map((line, idx) => {
                    const trimmed = line.trimEnd()
                    if (!trimmed) return <div key={idx} className="h-2" />

                    const heading = trimmed.match(/^(#{1,3})\s+(.*)$/)
                    if (heading) {
                        const level = heading[1].length
                        const content = heading[2]
                        const cls = level === 1 ? 'text-base font-extrabold uppercase' : 'text-sm font-bold'
                        return <div key={idx} className={cls}>{renderInline(content)}</div>
                    }

                    const bullet = trimmed.match(/^[-*]\s+(.*)$/)
                    if (bullet) {
                        return (
                            <div key={idx} className="flex gap-2">
                                <span className="mt-[6px] h-1.5 w-1.5 rounded-full bg-gray-500 shrink-0" />
                                <div className="flex-1">{renderInline(bullet[1])}</div>
                            </div>
                        )
                    }

                    return <div key={idx} className="whitespace-pre-wrap">{renderInline(trimmed)}</div>
                })}
            </div>
        )
    }

    const formatTime = (isoString) => {
        try {
            return new Date(isoString).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })
        } catch {
            return ''
        }
    }

    const formatHistoryTime = (isoString) => {
        try {
            const d = new Date(isoString)
            const time = d.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })
            const date = d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' })
            return `${time} ${date}`
        } catch {
            return ''
        }
    }

    if (isLoading) {
        return <Loading fullScreen message="Đang tải AI Assistant" />
    }

    return (
        <Layout title="" breadcrumbItems={breadcrumbItems}>
            {/* Điều chỉnh chiều cao cố định để nội dung không bị tràn màn hình.
               h-[calc(100vh-16rem)] giúp trừ đi chiều cao header/breadcrumb và chừa khoảng trống cho footer.
            */}
            <div className="h-[calc(100vh-16rem)] flex gap-6 overflow-hidden">
                {/* LEFT SIDEBAR - HISTORY */}
                {showHistory && (
                    <div className="w-80 flex-shrink-0 flex flex-col min-h-0 bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-white/40 overflow-hidden animate-in slide-in-from-left duration-300">
                        <div className="p-4 border-b border-gray-100 dark:border-white/40 bg-gray-50 dark:bg-slate-800 flex items-center justify-between">
                            <h3 className="font-bold text-gray-700 dark:text-slate-200 flex items-center gap-2">
                                <Clock className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                                Lịch sử Chat
                            </h3>
                            <button
                                onClick={handleNewChat}
                                className="p-2 bg-blue-100 dark:bg-blue-500/10 text-blue-700 dark:text-blue-300 rounded-lg hover:bg-blue-200 dark:hover:bg-blue-500/20 transition-all"
                                title="Tạo đoạn chat mới"
                            >
                                <Plus className="w-4 h-4" />
                            </button>
                        </div>

                        <div className="flex-1 overflow-y-auto p-3 space-y-2 custom-scrollbar">
                            {chatSessions.length === 0 ? (
                                <div className="text-center py-8 text-gray-400 dark:text-slate-500 text-sm">
                                    Chưa có hội thoại nào
                                </div>
                            ) : (
                                chatSessions
                                    .slice()
                                    .sort((a, b) => new Date(b.lastUpdated) - new Date(a.lastUpdated))
                                    .map((session) => (
                                        <div
                                            key={session.id}
                                            onClick={() => handleSelectSession(session.id)}
                                            className={`group relative p-3 rounded-xl cursor-pointer transition-all border ${
                                                session.id === sessionId
                                                    ? 'bg-blue-50 dark:bg-blue-500/10 border-blue-200 dark:border-blue-500/30 shadow-sm'
                                                    : 'bg-white dark:bg-slate-950 border-transparent hover:bg-gray-50 dark:hover:bg-white/5 hover:border-gray-200 dark:hover:border-white/10'
                                            }`}
                                        >
                                            <div className="flex items-start gap-3">
                                                <div className={`mt-1 p-1.5 rounded-lg ${session.id === sessionId ? 'bg-blue-200 dark:bg-blue-500/20 text-blue-700 dark:text-blue-300' : 'bg-gray-100 dark:bg-white/10 text-gray-500 dark:text-slate-400'}`}>
                                                    <MessageSquare className="w-4 h-4" />
                                                </div>
                                                <div className="flex-1 min-w-0">
                                                    <p className={`text-sm font-medium truncate ${session.id === sessionId ? 'text-blue-900 dark:text-blue-100' : 'text-gray-700 dark:text-slate-300'}`}>
                                                        {session.title || 'Đoạn chat mới'}
                                                    </p>
                                                    <p className="text-[10px] text-gray-400 dark:text-slate-500 mt-1">
                                                        {formatHistoryTime(session.lastUpdated)}
                                                    </p>
                                                </div>
                                                <button
                                                    onClick={(e) => handleDeleteSession(e, session.id)}
                                                    className="absolute right-2 top-3 p-1.5 text-gray-400 dark:text-slate-500 hover:text-red-500 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-500/10 rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                                                    title="Xóa đoạn chat"
                                                >
                                                    <Trash2 className="w-3.5 h-3.5" />
                                                </button>
                                            </div>
                                        </div>
                                    ))
                            )}
                        </div>
                    </div>
                )}
                {/* RIGHT MAIN CHAT AREA */}
                <div className="flex-1 flex flex-col min-h-0 bg-white dark:bg-slate-900 rounded-2xl overflow-hidden border border-gray-200 dark:border-white/40 relative">
                    {/* Chat Header */}
                    <div className="h-16 border-b border-gray-100 dark:border-white/40 flex items-center justify-between px-6 bg-white dark:bg-slate-900 shrink-0">
                        <div className="flex items-center gap-3">
                            <button
                                onClick={() => setShowHistory(prev => !prev)}
                                className={`p-2 rounded-lg transition-colors ${showHistory ? 'bg-blue-50 dark:bg-blue-500/10 text-blue-600 dark:text-blue-400' : 'text-gray-400 dark:text-slate-500 hover:bg-gray-100 dark:hover:bg-white/5'}`}
                                title={showHistory ? "Ẩn lịch sử" : "Hiện lịch sử"}
                            >
                                <Menu className="w-5 h-5" />
                            </button>
                            <div className="flex flex-col">
                                <h2 className="text-lg font-bold text-gray-800 dark:text-slate-100 flex items-center gap-2">
                                    <Brain className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                                    AI Assistant
                                </h2>
                                <span className="text-xs text-gray-500 dark:text-slate-400">Hỏi đáp thông minh về minh chứng</span>
                            </div>
                        </div>
                        <div className="flex items-center gap-2">
                            <button
                                onClick={handleClearHistory}
                                className="p-2 text-gray-400 dark:text-slate-500 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-500/10 rounded-lg transition-all"
                                title="Xóa nội dung chat hiện tại"
                            >
                                <Trash2 className="w-5 h-5" />
                            </button>
                        </div>
                    </div>

                    {/* Chat Messages */}
                    <div className="flex-1 min-h-0 overflow-y-auto p-6 space-y-6 bg-[#fafafa] dark:bg-[#0f172a]">
                        {messages.length === 0 ? (
                            <div className="h-full flex flex-col items-center justify-center text-center p-8">
                                <div className="w-20 h-20 bg-blue-100 dark:bg-blue-500/10 rounded-full flex items-center justify-center mb-6 animate-bounce-slow">
                                    <Brain className="w-10 h-10 text-blue-600 dark:text-blue-400" />
                                </div>
                                <h3 className="text-2xl font-bold text-gray-800 dark:text-slate-100 mb-2">Xin chào!</h3>
                                <p className="text-gray-500 dark:text-slate-400 max-w-md">
                                    Tôi là trợ lý ảo hỗ trợ bạn tra cứu thông tin minh chứng. Hãy đặt câu hỏi bất kỳ liên quan đến dữ liệu hệ thống.
                                </p>
                            </div>
                        ) : (
                            messages.map((msg, index) => (
                                <div key={index} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'} animate-in fade-in slide-in-from-bottom-2 duration-300`}>
                                    <div className={`max-w-[85%] lg:max-w-[75%] rounded-2xl p-4 shadow-sm ${
                                        msg.role === 'user'
                                            ? 'bg-blue-600 text-white rounded-br-none'
                                            : msg.role === 'error'
                                                ? 'bg-red-50 dark:bg-red-500/10 text-red-700 dark:text-red-400 border border-red-200 dark:border-red-500/30 rounded-bl-none'
                                                : 'bg-white dark:bg-slate-800 border border-gray-200 dark:border-white/40 text-gray-800 dark:text-slate-200 rounded-bl-none'
                                    }`}>
                                        {msg.role === 'bot' && (
                                            <div className="flex items-center gap-2 mb-2 pb-2 border-b border-gray-100 dark:border-white/40">
                                                <Brain className="w-4 h-4 text-blue-500 dark:text-blue-400" />
                                                <span className="text-xs font-bold text-blue-600 dark:text-blue-400">{getAiLabel()}</span>
                                            </div>
                                        )}
                                        <div className={`text-sm leading-relaxed ${msg.role === 'bot' ? 'prose prose-sm dark:prose-invert max-w-none' : ''}`}>
                                            {msg.role === 'bot' ? renderBotMessage(msg.content) : msg.content}
                                        </div>
                                        <div className={`text-[10px] mt-2 text-right ${msg.role === 'user' ? 'text-blue-200' : 'text-gray-400 dark:text-slate-500'}`}>
                                            {formatTime(msg.timestamp)}
                                        </div>
                                    </div>
                                </div>
                            ))
                        )}
                        {showTypingIndicator && (
                            <div className="flex justify-start">
                                <div className="bg-white dark:bg-slate-800 border border-gray-200 dark:border-white/40 rounded-2xl rounded-bl-none p-4 shadow-sm flex items-center gap-2">
                                    <div className="flex space-x-1">
                                        <div className="w-2 h-2 bg-blue-400 rounded-full animate-bounce" style={{animationDelay: '0ms'}}></div>
                                        <div className="w-2 h-2 bg-blue-400 rounded-full animate-bounce" style={{animationDelay: '150ms'}}></div>
                                        <div className="w-2 h-2 bg-blue-400 rounded-full animate-bounce" style={{animationDelay: '300ms'}}></div>
                                    </div>
                                    <span className="text-xs text-gray-500 dark:text-slate-400 font-medium">Đang suy nghĩ...</span>
                                </div>
                            </div>
                        )}
                        <div ref={messagesEndRef} />
                    </div>

                    {/* Input Area */}
                    <div className="p-4 bg-white dark:bg-slate-900 border-t border-gray-100 dark:border-white/40 shrink-0">
                        <form onSubmit={handleSendMessage} className="relative flex items-center gap-2">
                            <input
                                type="text"
                                value={input}
                                onChange={(e) => setInput(e.target.value)}
                                placeholder="Nhập câu hỏi của bạn..."
                                className="flex-1 bg-gray-50 dark:bg-slate-950 text-gray-800 dark:text-slate-200 border-none rounded-xl px-5 py-4 focus:ring-2 focus:ring-blue-100 dark:focus:ring-blue-500/20 focus:bg-white dark:focus:bg-slate-950 transition-all outline-none shadow-inner"
                                disabled={chatLoading}
                            />
                            <button
                                type="submit"
                                disabled={chatLoading || !input.trim()}
                                className="absolute right-2 p-2.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:hover:bg-blue-600 transition-all shadow-md hover:shadow-lg"
                            >
                                {chatLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Send className="w-5 h-5" />}
                            </button>
                        </form>
                    </div>
                </div>
            </div>

            <style jsx>{`
                .custom-scrollbar::-webkit-scrollbar {
                    width: 4px;
                }
                .custom-scrollbar::-webkit-scrollbar-track {
                    background: transparent;
                }
                .custom-scrollbar::-webkit-scrollbar-thumb {
                    background: #e2e8f0;
                    border-radius: 20px;
                }
                .custom-scrollbar:hover::-webkit-scrollbar-thumb {
                    background: #cbd5e1;
                }
            `}</style>
        </Layout>
    )
}