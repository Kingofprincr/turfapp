/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from 'react';
import { SupportMessage } from '../types';

interface ChatSupportProps {
  onClose: () => void;
}

export default function ChatSupport({ onClose }: ChatSupportProps) {
  const [messages, setMessages] = useState<SupportMessage[]>([
    {
      id: 'm-1',
      sender: 'assistant',
      text: "Hi there! I am your TurfTime Assistant. ⚽🎾\n\nHow can I help you today? I can help with:\n• Finding the best pitches\n• Answering amenities questions\n• Cancellation & refund policies\n• Giving you custom promo coupons!",
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    }
  ]);
  const [inputValue, setInputValue] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isTyping]);

  const handleSend = () => {
    if (!inputValue.trim()) return;

    const userMsg: SupportMessage = {
      id: `u-${Date.now()}`,
      sender: 'user',
      text: inputValue,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setMessages(prev => [...prev, userMsg]);
    setInputValue('');
    setIsTyping(true);

    // Simulate smart bot response
    setTimeout(() => {
      let replyText = "I'm looking into that for you! Our turfs like 'The Arena Green' in Jubilee Hills feature premium monofilament grass, high-intensity floodlights, and clean shower rooms. You can book directly using our app.";
      const query = inputValue.toLowerCase();

      if (query.includes('cancel') || query.includes('refund')) {
        replyText = "Our cancellation policy is highly flexible! You can cancel any booking up to 6 hours before your slot for a 100% refund. Cancellations made within 6 hours will incur a 50% fee. You can cancel directly from your 'Bookings' tab.";
      } else if (query.includes('coupon') || query.includes('promo') || query.includes('discount')) {
        replyText = "You're in luck! Here are our active promo codes:\n\n• **TURF50**: Get a massive 50% off your booking!\n• **TURF30**: Save 30% on your first pitch!\n\nSimply apply them on the payment summary page.";
      } else if (query.includes('owner') || query.includes('partner') || query.includes('register')) {
        replyText = "We love welcoming new turf owners! Go to your Profile, tap on 'Switch Role', select 'Turf Owner', and you'll be redirected to your manager panel where you can add your turf pitch.";
      } else if (query.includes('amenities') || query.includes('parking') || query.includes('washroom')) {
        replyText = "Most of our premium partners offer full amenities including secure parking spaces, clean washrooms, water filters, showers, and floodlights for late-night play. Check the 'Amenities' section under the turf details page.";
      } else if (query.includes('hello') || query.includes('hi') || query.includes('hey')) {
        replyText = "Hello! Ready to play some sports? Let me know which sport or area you are looking for, and I will recommend the perfect pitch.";
      }

      setMessages(prev => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          sender: 'assistant',
          text: replyText,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        }
      ]);
      setIsTyping(false);
    }, 1000);
  };

  const handleQuickQuestion = (q: string) => {
    setInputValue(q);
  };

  return (
    <div className="flex flex-col h-full bg-white rounded-t-3xl md:rounded-3xl overflow-hidden border border-outline-variant/20 shadow-2xl">
      {/* Header */}
      <div className="bg-primary px-6 py-4 flex items-center justify-between text-white">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center">
            <span className="material-symbols-outlined text-[24px]">support_agent</span>
          </div>
          <div>
            <h3 className="font-headline-sm text-headline-sm leading-none">TurfTime Support</h3>
            <p className="text-xs text-primary-fixed opacity-95 mt-1">Live Chat Assistant</p>
          </div>
        </div>
        <button
          onClick={onClose}
          className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors"
        >
          <span className="material-symbols-outlined text-[18px]">close</span>
        </button>
      </div>

      {/* Messages */}
      <div className="flex-grow overflow-y-auto p-4 space-y-4 bg-surface-container-low min-h-[300px] max-h-[500px]">
        {messages.map(msg => (
          <div
            key={msg.id}
            className={`flex flex-col max-w-[85%] ${
              msg.sender === 'user' ? 'ml-auto items-end' : 'mr-auto items-start'
            }`}
          >
            <div
              className={`px-4 py-3 rounded-2xl text-body-md shadow-sm whitespace-pre-line leading-relaxed ${
                msg.sender === 'user'
                  ? 'bg-primary text-white rounded-tr-none'
                  : 'bg-white text-on-background rounded-tl-none border border-outline-variant/10'
              }`}
            >
              {msg.text}
            </div>
            <span className="text-[10px] text-on-surface-variant/60 mt-1 px-1">
              {msg.timestamp}
            </span>
          </div>
        ))}

        {isTyping && (
          <div className="flex items-center gap-2 mr-auto bg-white px-4 py-3 rounded-2xl rounded-tl-none border border-outline-variant/10 max-w-[100px]">
            <span className="w-2 h-2 bg-primary/40 rounded-full animate-bounce"></span>
            <span className="w-2 h-2 bg-primary/70 rounded-full animate-bounce [animation-delay:0.2s]"></span>
            <span className="w-2 h-2 bg-primary rounded-full animate-bounce [animation-delay:0.4s]"></span>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Quick Questions */}
      <div className="px-4 py-2 bg-white flex gap-2 overflow-x-auto hide-scrollbar border-t border-outline-variant/10">
        <button
          onClick={() => handleQuickQuestion("Do you have active coupons?")}
          className="flex-shrink-0 px-3 py-1.5 rounded-full border border-primary/20 text-xs text-primary hover:bg-primary/5 transition-colors font-medium"
        >
          🏷️ Active Coupons?
        </button>
        <button
          onClick={() => handleQuickQuestion("What is the cancellation policy?")}
          className="flex-shrink-0 px-3 py-1.5 rounded-full border border-primary/20 text-xs text-primary hover:bg-primary/5 transition-colors font-medium"
        >
          🕒 Cancellation?
        </button>
        <button
          onClick={() => handleQuickQuestion("How do I register as a Turf Owner?")}
          className="flex-shrink-0 px-3 py-1.5 rounded-full border border-primary/20 text-xs text-primary hover:bg-primary/5 transition-colors font-medium"
        >
          🏟️ Register Owner?
        </button>
      </div>

      {/* Input */}
      <div className="p-4 bg-white border-t border-outline-variant/10 flex items-center gap-2">
        <input
          type="text"
          value={inputValue}
          onChange={e => setInputValue(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && handleSend()}
          placeholder="Ask a question..."
          className="flex-grow px-4 py-3 border border-outline-variant rounded-xl text-body-md focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-all"
        />
        <button
          onClick={handleSend}
          className="w-12 h-12 bg-primary hover:bg-primary-container text-white rounded-xl flex items-center justify-center shadow-md active:scale-95 transition-transform"
        >
          <span className="material-symbols-outlined">send</span>
        </button>
      </div>
    </div>
  );
}
