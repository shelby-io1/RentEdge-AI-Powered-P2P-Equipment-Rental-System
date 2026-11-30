import React, { useState } from 'react';
import { useLocation } from 'react-router-dom';
import { MessageSquare, X, Send, Bot, Lock, HelpCircle, ShieldAlert, ArrowRight } from 'lucide-react';

const ChatbotWidget = () => {
  const location = useLocation();
  const hideChatbotRoutes = ['/', '/login', '/signup', '/admin', '/admin-login', '/messages'];
  if (hideChatbotRoutes.includes(location.pathname)) return null;

  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([
    {
      sender: 'bot',
      text: 'Hi! I am your RentEdge assistant. I can help you list equipment, find rentals, understand payments, or resolve any issues. How can I help?'
    }
  ]);
  const [inputValue, setInputValue] = useState('');

  const quickQueries = [
    'How do I list an item?',
    'What if equipment is damaged?',
    'How does escrow work?',
    'Cancel a booking'
  ];

  const handleSendMessage = (text) => {
    const queryText = text || inputValue;
    if (!queryText.trim()) return;

    const userMsg = { sender: 'user', text: queryText };
    setMessages((prev) => [...prev, userMsg]);
    setInputValue('');

    // Generate instant response
    setTimeout(() => {
      let botReply = "I'm here to help! You can browse equipment on our home page or manage your rentals in the user dashboard.";
      
      const lower = queryText.toLowerCase();
      if (lower.includes('list')) {
        botReply = "To list gear, click 'List gear' in the navbar. Upload photos, set daily/weekly rates, select a category, and your listing will go live instantly!";
      } else if (lower.includes('escrow')) {
        botReply = "When you book, your payment is held securely in escrow. The owner receives the funds only AFTER you confirm the equipment was received in good condition.";
      } else if (lower.includes('damaged') || lower.includes('damage')) {
        botReply = "All rentals are covered by our security deposit hold and verified profile protection. Owners can claim damage disputes directly through the dashboard.";
      } else if (lower.includes('cancel')) {
        botReply = "You can cancel any booking request before the owner approves it for a 100% instant escrow refund via your dashboard.";
      }

      setMessages((prev) => [...prev, { sender: 'bot', text: botReply }]);
    }, 400);
  };

  return (
    <div className="fixed bottom-6 right-6 z-50">
      {!isOpen && (
        <button
          onClick={() => setIsOpen(true)}
          className="bg-indigo-600 hover:bg-indigo-700 text-white p-3.5 rounded-full shadow-xl flex items-center gap-2 font-medium text-xs transition-transform hover:scale-105"
        >
          <Bot className="w-5 h-5" />
          <span className="hidden sm:inline">Ask RentEdge AI</span>
        </button>
      )}

      {isOpen && (
        <div className="w-[calc(100vw-2rem)] sm:w-96 bg-white rounded-2xl shadow-2xl border border-gray-200 overflow-hidden flex flex-col h-[480px] max-h-[calc(100vh-6rem)]">
          
          {/* Header */}
          <div className="bg-indigo-600 text-white p-4 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center">
                <Bot className="w-5 h-5 text-white" />
              </div>
              <div>
                <h3 className="font-semibold text-sm leading-tight">RentEdge Assistant</h3>
                <p className="text-[10px] text-indigo-200 flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span> Online · replies instantly
                </p>
              </div>
            </div>
            <button
              onClick={() => setIsOpen(false)}
              className="text-white/80 hover:text-white p-1 rounded-lg hover:bg-white/10"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Messages Area */}
          <div className="flex-1 p-4 overflow-y-auto space-y-3 bg-gray-50 text-xs">
            {messages.map((msg, i) => (
              <div
                key={i}
                className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[80%] p-3 rounded-2xl ${
                    msg.sender === 'user'
                      ? 'bg-indigo-600 text-white rounded-br-none'
                      : 'bg-white border border-gray-200 text-gray-800 rounded-bl-none shadow-sm'
                  }`}
                >
                  {msg.text}
                </div>
              </div>
            ))}
          </div>

          {/* Quick Suggestions Chips */}
          <div className="px-3 py-2 bg-gray-100 border-t border-gray-200 flex gap-1.5 overflow-x-auto text-[10px]">
            {quickQueries.map((q, idx) => (
              <button
                key={idx}
                onClick={() => handleSendMessage(q)}
                className="whitespace-nowrap bg-white border border-gray-200 hover:border-indigo-400 text-gray-700 px-2.5 py-1 rounded-full shadow-2xs transition-colors"
              >
                {q}
              </button>
            ))}
          </div>

          {/* Input Box */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSendMessage();
            }}
            className="p-3 bg-white border-t border-gray-200 flex items-center gap-2"
          >
            <input
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder="Ask me anything about RentEdge..."
              className="flex-1 px-3 py-2 bg-gray-100 text-xs rounded-xl border border-transparent focus:border-indigo-400 focus:bg-white focus:outline-none"
            />
            <button
              type="submit"
              className="bg-indigo-600 hover:bg-indigo-700 text-white p-2 rounded-xl"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>

        </div>
      )}
    </div>
  );
};

export default ChatbotWidget;
