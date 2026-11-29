import React, { useState, useEffect, useRef } from 'react';
import { MessageSquare, X, Send, Bot, User, Sparkles } from 'lucide-react';
import { chatbotApi } from '../../api/chatbot.api';

const ChatWidget = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([
    {
      id: 1,
      sender: 'bot',
      text: 'Kính chào Quý khách! Em là Chuyên viên tư vấn Quà tặng Solix Gifts. Quý khách đang tìm giỏ quà Tết, hộp quà tất niên doanh nghiệp theo ngân sách hay cần hỗ trợ tra cứu đơn quà biếu nào ạ?',
      suggestions: ['Giỏ quà Tết cao cấp', 'Hộp quà tất niên doanh nghiệp', 'Rượu vang & Yến sào', 'Tra cứu mã đơn quà']
    }
  ]);
  const [inputText, setInputText] = useState('');
  const [loading, setLoading] = useState(false);
  const [conversationId, setConversationId] = useState(null);
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    if (isOpen) scrollToBottom();
  }, [messages, isOpen]);

  const handleSend = async (textToSend) => {
    const text = textToSend || inputText;
    if (!text.trim() || loading) return;

    const userMsg = { id: Date.now(), sender: 'customer', text };
    setMessages(prev => [...prev, userMsg]);
    setInputText('');
    setLoading(true);

    try {
      const res = await chatbotApi.sendMessage({
        conversationId,
        text,
        sender: 'customer'
      });

      if (res.data) {
        if (res.data.conversationId) setConversationId(res.data.conversationId);
        if (res.data.botMessage) {
          setMessages(prev => [
            ...prev,
            {
              id: res.data.botMessage._id || Date.now() + 1,
              sender: 'bot',
              text: res.data.botMessage.text,
              suggestions: res.data.botMessage.suggestions || []
            }
          ]);
        }
      }
    } catch {
      setMessages(prev => [
        ...prev,
        {
          id: Date.now() + 2,
          sender: 'bot',
          text: 'Dạ hệ thống chatbot đang bận chút xíu, bạn có thể gọi hotline 1900 888 999 để được hỗ trợ tức thì nhé!'
        }
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="chat-widget-fab"
        title="Chat với Trợ lý Solix"
      >
        {isOpen ? <X className="w-6 h-6" /> : <MessageSquare className="w-6 h-6" />}
      </button>

      {isOpen && (
        <div className="chat-popup animate-fadeIn">
          {/* Header */}
          <div className="px-4 py-3 bg-[#731328] text-[#FDEFD6] flex items-center justify-between border-b border-[#FDEFD6]/20">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-[#FDEFD6]/15 flex items-center justify-center">
                <Bot className="w-5 h-5 text-[#FDEFD6]" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-[#FDEFD6] flex items-center gap-1">
                  Solix Gift Advisor <Sparkles className="w-3.5 h-3.5 text-[#FDEFD6]" />
                </h4>
                <span className="text-[10px] text-[#FDEFD6]/80">Tư vấn quà biếu & quà Tết trực tuyến</span>
              </div>
            </div>
            <button onClick={() => setIsOpen(false)} className="text-[#FDEFD6]/80 hover:text-white p-1">
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Messages */}
          <div className="flex-1 p-4 overflow-y-auto space-y-3 text-xs bg-[#FFF9ED]">
            {messages.map((m) => (
              <div key={m.id} className={`flex flex-col ${m.sender === 'customer' ? 'items-end' : 'items-start'}`}>
                <div
                  className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 leading-relaxed whitespace-pre-line shadow-sm ${
                    m.sender === 'customer'
                      ? 'bg-[#731328] text-[#FDEFD6] rounded-br-none font-medium'
                      : 'bg-white text-[#2A1016] rounded-bl-none border border-[#F3DCB7]'
                  }`}
                >
                  {m.text}
                </div>

                {/* Suggestions pill */}
                {m.suggestions && m.suggestions.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {m.suggestions.map((s, idx) => (
                      <button
                        key={idx}
                        onClick={() => handleSend(s)}
                        className="px-2.5 py-1 rounded-full bg-[#FDEFD6] hover:bg-[#F3DCB7] text-[#731328] border border-[#731328]/30 text-[11px] font-semibold transition-colors"
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}
            {loading && (
              <div className="flex items-center gap-1.5 text-[#731328] text-xs font-medium">
                <div className="w-2 h-2 rounded-full bg-[#731328] animate-ping" />
                <span>Solix đang tìm kiếm set quà phù hợp...</span>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Input Box */}
          <form
            onSubmit={(e) => { e.preventDefault(); handleSend(); }}
            className="p-3 border-t border-[#F3DCB7] bg-[#FFF9ED] flex items-center gap-2"
          >
            <input
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder="Tư vấn ngân sách quà, mã đơn SLX-..."
              className="flex-1 bg-white border border-[#F3DCB7] rounded-xl px-3 py-2 text-xs text-[#2A1016] placeholder-[#8C6D62] outline-none focus:border-[#731328]"
            />
            <button
              type="submit"
              disabled={loading || !inputText.trim()}
              className="w-8 h-8 rounded-xl bg-[#731328] hover:bg-[#8C1A33] disabled:opacity-40 text-[#FDEFD6] flex items-center justify-center transition-colors shadow-sm"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>
        </div>
      )}
    </>
  );
};

export default ChatWidget;
