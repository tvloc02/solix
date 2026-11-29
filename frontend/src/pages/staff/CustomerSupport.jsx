import React, { useState, useEffect } from 'react';
import { chatbotApi } from '../../api/chatbot.api';
import Loading from '../../components/common/Loading';
import { formatDate } from '../../utils/formatDate';
import { MessageSquare, Send, User, Bot } from 'lucide-react';

const CustomerSupport = () => {
  const [conversations, setConversations] = useState([]);
  const [activeConv, setActiveConv] = useState(null);
  const [messages, setMessages] = useState([]);
  const [replyText, setReplyText] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    chatbotApi.getConversations()
      .then(res => {
        const list = res.data || [];
        setConversations(list);
        if (list.length > 0) {
          selectConversation(list[0]);
        }
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const selectConversation = async (conv) => {
    setActiveConv(conv);
    try {
      const res = await chatbotApi.getHistory(conv._id);
      setMessages(res.data || []);
    } catch (err) {
      console.error(err);
    }
  };

  const handleSendReply = async (e) => {
    e.preventDefault();
    if (!replyText.trim() || !activeConv) return;
    try {
      await chatbotApi.sendMessage({
        conversationId: activeConv._id,
        text: replyText,
        sender: 'staff'
      });
      setReplyText('');
      selectConversation(activeConv);
    } catch (err) {
      alert(err.message);
    }
  };

  if (loading) return <Loading text="Đang tải danh sách tin nhắn khách..." />;

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-extrabold text-white">Trung Tâm Trò Chuyện & Hỗ Trợ Khách Hàng</h1>
        <p className="text-xs text-slate-400 mt-1">Tiếp quản hội thoại khi khách hàng cần nhân viên tư vấn trực tiếp</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 h-[600px]">
        {/* Conversations List */}
        <div className="mgmt-card flex flex-col p-4 overflow-y-auto">
          <h3 className="text-xs font-bold uppercase tracking-wider text-pink-400 mb-3 pb-2 border-b border-white/5">
            Hội thoại gần đây ({conversations.length})
          </h3>
          <div className="space-y-2 flex-1">
            {conversations.map(c => (
              <div
                key={c._id}
                onClick={() => selectConversation(c)}
                className={`p-3 rounded-xl cursor-pointer transition-colors ${
                  activeConv?._id === c._id
                    ? 'bg-pink-600/20 border border-pink-500/40'
                    : 'bg-white/5 hover:bg-white/10 border border-white/5'
                }`}
              >
                <div className="flex justify-between items-center mb-1">
                  <span className="font-bold text-white text-xs">{c.customer?.name || c.customerName || 'Khách vãng lai'}</span>
                  <span className="text-[10px] text-slate-400">{formatDate(c.updatedAt, false)}</span>
                </div>
                <p className="text-[11px] text-slate-400 truncate">{c.lastMessage || 'Chưa có tin nhắn'}</p>
              </div>
            ))}
            {conversations.length === 0 && (
              <p className="text-xs text-slate-500 text-center py-10">Chưa có hội thoại nào</p>
            )}
          </div>
        </div>

        {/* Chat Thread */}
        <div className="md:col-span-2 mgmt-card flex flex-col p-4">
          <div className="pb-3 mb-4 border-b border-white/10 flex items-center justify-between">
            <span className="text-xs font-bold text-white">
              Đang trò chuyện với: <strong className="text-pink-400">{activeConv?.customer?.name || activeConv?.customerName || 'Khách hàng'}</strong>
            </span>
            <span className="badge badge-completed">Đang trực tuyến</span>
          </div>

          <div className="flex-1 overflow-y-auto space-y-3 pr-2 mb-4 text-xs">
            {messages.map(m => (
              <div key={m._id} className={`flex flex-col ${m.sender === 'staff' ? 'items-end' : 'items-start'}`}>
                <div
                  className={`max-w-[80%] rounded-2xl px-4 py-2.5 leading-relaxed ${
                    m.sender === 'staff'
                      ? 'bg-pink-600 text-white rounded-br-none shadow-md shadow-pink-600/30'
                      : m.sender === 'bot'
                      ? 'bg-white/10 text-slate-200 border border-white/10'
                      : 'bg-blue-600/30 text-white border border-blue-500/30 rounded-bl-none'
                  }`}
                >
                  <span className="text-[10px] block opacity-70 mb-0.5 font-bold uppercase font-mono">
                    {m.sender === 'staff' ? 'Bạn (Nhân viên)' : m.sender === 'bot' ? 'Solix Bot' : 'Khách hàng'}
                  </span>
                  {m.text}
                </div>
              </div>
            ))}
            {messages.length === 0 && (
              <div className="text-center text-xs text-slate-500 py-16">
                Chọn một hội thoại bên trái để xem và trả lời tin nhắn.
              </div>
            )}
          </div>

          <form onSubmit={handleSendReply} className="pt-3 border-t border-white/10 flex items-center gap-2">
            <input
              type="text"
              value={replyText}
              onChange={(e) => setReplyText(e.target.value)}
              placeholder="Nhập phản hồi cho khách..."
              className="flex-1 bg-slate-900 border border-white/10 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-slate-500 outline-none focus:border-pink-500"
            />
            <button
              type="submit"
              className="px-4 py-2.5 bg-pink-600 hover:bg-pink-500 text-white rounded-xl text-xs font-bold transition-colors flex items-center gap-1.5"
            >
              <Send className="w-3.5 h-3.5" /> Gửi
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default CustomerSupport;
