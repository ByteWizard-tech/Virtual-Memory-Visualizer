import React, { useState, useRef, useEffect } from 'react';
import { MessageCircle, X, Send, Bot, User, Sparkles } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { getChatSession } from '../services/geminiService';
import { AlgorithmType, SimulationStep } from '../types';
import { GenerateContentResponse, Chat } from "@google/genai";

interface ChatAssistantProps {
  algorithm: AlgorithmType;
  currentStep: SimulationStep | null;
  referenceString: number[];
  frameCount: number;
}

interface Message {
  id: string;
  role: 'user' | 'model';
  text: string;
}

const ChatAssistant: React.FC<ChatAssistantProps> = ({ 
  algorithm, 
  currentStep, 
  referenceString, 
  frameCount 
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    { id: 'init', role: 'model', text: "Hi! I'm your OS Tutor. Ask me about the current simulation, or why a specific page was evicted!" }
  ]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const chatSessionRef = useRef<Chat | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Initialize chat session once
    try {
      if (!chatSessionRef.current) {
        chatSessionRef.current = getChatSession();
      }
    } catch (e) {
      console.error("Chat init failed", e);
    }
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const constructContext = () => {
    if (!currentStep) return "Simulation hasn't started yet.";
    
    return `
      [CURRENT SIMULATION CONTEXT - HIDDEN FROM USER]
      Algorithm: ${algorithm}
      Total Frames (RAM): ${frameCount}
      Current Step Index: ${currentStep.stepIndex}
      Page Requested: ${currentStep.pageRequest}
      Current Memory Frames: [${currentStep.frames.map(f => f === null ? 'Empty' : f).join(', ')}]
      Result: ${currentStep.isHit ? 'HIT' : 'FAULT/MISS'}
      Evicted Victim Index: ${currentStep.victimFrameIndex !== null ? currentStep.victimFrameIndex : 'None'}
      Total Faults So Far: ${currentStep.faultCount}
      Upcoming Pages in Trace: ${referenceString.slice(currentStep.stepIndex + 1, currentStep.stepIndex + 6).join(', ')}...
      -----------------------------------------------
    `;
  };

  const handleSend = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!input.trim() || isLoading) return;

    const userMsg: Message = { id: Date.now().toString(), role: 'user', text: input };
    setMessages(prev => [...prev, userMsg]);
    setInput("");
    setIsLoading(true);

    try {
      if (!chatSessionRef.current) {
         chatSessionRef.current = getChatSession();
      }

      const context = constructContext();
      const fullPrompt = `${context}\nUser Question: ${userMsg.text}`;

      const resultStream = await chatSessionRef.current.sendMessageStream({ message: fullPrompt });
      
      let fullResponseText = "";
      const botMsgId = (Date.now() + 1).toString();
      
      // Add placeholder for streaming
      setMessages(prev => [...prev, { id: botMsgId, role: 'model', text: "" }]);

      for await (const chunk of resultStream) {
        const c = chunk as GenerateContentResponse;
        if (c.text) {
          fullResponseText += c.text;
          setMessages(prev => 
            prev.map(msg => msg.id === botMsgId ? { ...msg, text: fullResponseText } : msg)
          );
        }
      }

    } catch (error) {
      console.error("Chat Error", error);
      setMessages(prev => [...prev, { id: Date.now().toString(), role: 'model', text: "I'm having trouble connecting to the neural network. Please check your API key." }]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <>
      <AnimatePresence>
        {isOpen && (
          <motion.div 
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            className="fixed bottom-20 right-6 w-80 md:w-96 h-[500px] bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl flex flex-col z-50 overflow-hidden"
          >
            {/* Header */}
            <div className="p-4 bg-slate-800 border-b border-slate-700 flex justify-between items-center">
               <div className="flex items-center gap-2">
                  <div className="p-1.5 bg-indigo-500/20 rounded-lg">
                    <Sparkles size={16} className="text-indigo-400" />
                  </div>
                  <div>
                    <h3 className="font-bold text-sm text-slate-200">OS Tutor AI</h3>
                    <p className="text-[10px] text-slate-500 flex items-center gap-1">
                      <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse"></span>
                      Online & Watching Sim
                    </p>
                  </div>
               </div>
               <button onClick={() => setIsOpen(false)} className="text-slate-400 hover:text-white transition-colors">
                  <X size={18} />
               </button>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-950/50">
               {messages.map((msg) => (
                 <div key={msg.id} className={`flex gap-3 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}>
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${msg.role === 'user' ? 'bg-slate-700' : 'bg-indigo-600'}`}>
                       {msg.role === 'user' ? <User size={14} /> : <Bot size={14} />}
                    </div>
                    <div className={`p-3 rounded-2xl text-xs leading-relaxed max-w-[80%] ${msg.role === 'user' ? 'bg-slate-800 text-slate-200 rounded-tr-none' : 'bg-indigo-900/40 text-indigo-100 border border-indigo-500/20 rounded-tl-none'}`}>
                       {msg.text}
                    </div>
                 </div>
               ))}
               {isLoading && (
                 <div className="flex gap-3">
                    <div className="w-8 h-8 rounded-full bg-indigo-600 flex items-center justify-center shrink-0">
                       <Bot size={14} />
                    </div>
                    <div className="p-3 bg-indigo-900/40 rounded-2xl rounded-tl-none border border-indigo-500/20 flex items-center gap-1">
                       <span className="w-1 h-1 bg-indigo-400 rounded-full animate-bounce"></span>
                       <span className="w-1 h-1 bg-indigo-400 rounded-full animate-bounce delay-100"></span>
                       <span className="w-1 h-1 bg-indigo-400 rounded-full animate-bounce delay-200"></span>
                    </div>
                 </div>
               )}
               <div ref={messagesEndRef} />
            </div>

            {/* Input */}
            <form onSubmit={handleSend} className="p-3 bg-slate-800 border-t border-slate-700 flex gap-2">
               <input 
                 type="text" 
                 value={input}
                 onChange={(e) => setInput(e.target.value)}
                 placeholder="Ask about pages, faults, or algos..."
                 className="flex-1 bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs focus:border-indigo-500 outline-none text-slate-200"
               />
               <button 
                 type="submit" 
                 disabled={isLoading || !input.trim()}
                 className="p-2 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed rounded-xl text-white transition-colors"
               >
                 <Send size={16} />
               </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      <motion.button
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        onClick={() => setIsOpen(!isOpen)}
        className="fixed bottom-6 right-6 p-4 bg-indigo-600 hover:bg-indigo-500 text-white rounded-full shadow-lg shadow-indigo-500/30 z-50 flex items-center gap-2 group transition-all"
      >
        <MessageCircle size={24} />
        <span className="max-w-0 overflow-hidden group-hover:max-w-xs transition-all duration-300 ease-in-out whitespace-nowrap text-sm font-bold">
          Ask Tutor AI
        </span>
      </motion.button>
    </>
  );
};

export default ChatAssistant;