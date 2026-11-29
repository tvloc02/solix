const Conversation = require('../../models/Conversation');
const ChatMessage = require('../../models/ChatMessage');
const aiEngine = require('./chatbot.ai');

module.exports = {
  sendMessage: async ({ conversationId, userId, sessionId, text, sender = 'customer' }) => {
    let conv;
    if (conversationId) {
      conv = await Conversation.findById(conversationId);
    }
    if (!conv && userId) {
      conv = await Conversation.findOne({ customer: userId, status: 'open' });
    }
    if (!conv) {
      conv = await Conversation.create({
        customer: userId || null,
        sessionId: sessionId || `session_${Date.now()}`,
        lastMessage: text
      });
    }

    // Save user message
    const userMsg = await ChatMessage.create({
      conversation: conv._id,
      sender: sender,
      senderUser: userId || null,
      text
    });

    // Generate AI Bot reply if customer sent
    let botMsg = null;
    if (sender === 'customer') {
      const aiResponse = await aiEngine.generateReply(text);
      botMsg = await ChatMessage.create({
        conversation: conv._id,
        sender: 'bot',
        text: aiResponse.reply,
        isAiGenerated: true,
        suggestions: aiResponse.suggestions || []
      });

      conv.lastMessage = aiResponse.reply;
      await conv.save();
    }

    return {
      conversationId: conv._id,
      userMessage: userMsg,
      botMessage: botMsg
    };
  },

  getHistory: async (conversationId) => {
    return await ChatMessage.find({ conversation: conversationId }).sort({ createdAt: 1 });
  },

  listConversations: async () => {
    return await Conversation.find()
      .populate('customer', 'name email phone avatar')
      .populate('assignedStaff', 'name email')
      .sort({ updatedAt: -1 });
  }
};
