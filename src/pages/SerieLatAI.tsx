import { useTitle } from '../lib/hooks';
import { t } from '../lib/i18n';
import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Send, Bot, User, Loader2, Sparkles, Plus, MessageSquare, Trash2, Menu, X } from 'lucide-react';
import ShinyText from '../components/reactbits/ShinyText';
import { useAuth } from '../context/AuthContext';
import { Link } from 'react-router-dom';
import { mediaPath, type ChatMedia } from '../api/chat';
import { useAssistant, type ActionResult } from '../lib/assistant';
import { ActionResults } from '../components/ActionResults';

interface Message {
  id: string;
  text: string;
  sender: 'user' | 'ai';
  media?: ChatMedia[];
  suggestions?: string[];
  results?: ActionResult[];
  timestamp: Date;
}

interface ChatSession {
  id: string;
  title: string;
  messages: Message[];
  createdAt: Date;
  lastUpdated: Date;
}

const MAX_CHAT_SESSIONS = 20; // Maximum number of chats to keep

export function SerieLatAI() {
  useTitle(t('SerieLat AI'));
  const { isAuthenticated, user } = useAuth();
  const { ask, perform } = useAssistant();
  const [chatSessions, setChatSessions] = useState<ChatSession[]>([]);
  const [currentChatId, setCurrentChatId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(() => window.innerWidth >= 1024);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Get user-specific storage key for chat sessions
  const getStorageKey = () => {
    if (isAuthenticated && user) {
      return `serielat_ai_chats_${user.id}`;
    }
    return null;
  };

  // Generate chat title from first user message
  const generateChatTitle = (messages: Message[]): string => {
    const firstUserMessage = messages.find(m => m.sender === 'user');
    if (firstUserMessage) {
      const text = firstUserMessage.text;
      return text.length > 30 ? text.substring(0, 30) + '...' : text;
    }
    return t('New Chat');
  };

  // Load chat sessions from localStorage
  useEffect(() => {
    if (isAuthenticated && user) {
      const storageKey = getStorageKey();
      if (!storageKey) return;
      
      const savedSessions = localStorage.getItem(storageKey);
      if (savedSessions) {
        try {
          const parsed = JSON.parse(savedSessions);
          const sessionsWithDates = parsed.map((session: any) => ({
            ...session,
            createdAt: new Date(session.createdAt),
            lastUpdated: new Date(session.lastUpdated),
            messages: session.messages.map((msg: any) => ({
              ...msg,
              timestamp: new Date(msg.timestamp)
            }))
          }));
          setChatSessions(sessionsWithDates);
          
          // Load the most recent chat
          if (sessionsWithDates.length > 0) {
            const latestChat = sessionsWithDates[0];
            setCurrentChatId(latestChat.id);
            setMessages(latestChat.messages);
          } else {
            startNewChat();
          }
          return;
        } catch (error) {
          console.error('Error loading chat sessions:', error);
        }
      }
    }
    
    // Start new chat for guest users or first-time users
    startNewChat();
  }, [isAuthenticated, user?.id]);

  // Save current chat to sessions whenever messages change
  useEffect(() => {
    if (isAuthenticated && user && currentChatId && messages.length > 0) {
      const storageKey = getStorageKey();
      if (!storageKey) return;

      let updatedSessions = chatSessions.map(session => {
        if (session.id === currentChatId) {
          return {
            ...session,
            messages,
            title: generateChatTitle(messages),
            lastUpdated: new Date()
          };
        }
        return session;
      });

      // If current chat doesn't exist in sessions, add it
      if (!chatSessions.find(s => s.id === currentChatId)) {
        const newSession: ChatSession = {
          id: currentChatId,
          title: generateChatTitle(messages),
          messages,
          createdAt: new Date(),
          lastUpdated: new Date()
        };
        updatedSessions.unshift(newSession);
      }

      // Enforce maximum chat limit - keep only the most recent chats
      if (updatedSessions.length > MAX_CHAT_SESSIONS) {
        updatedSessions = updatedSessions.slice(0, MAX_CHAT_SESSIONS);
      }

      setChatSessions(updatedSessions);
      localStorage.setItem(storageKey, JSON.stringify(updatedSessions));
    }
  }, [messages, currentChatId, isAuthenticated, user]);

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [messages, isLoading]);

  const sendMessage = async (e?: React.FormEvent, text = inputValue) => {
    e?.preventDefault();

    if (!text.trim() || isLoading) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      text: text.trim(),
      sender: 'user',
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);
    setInputValue('');
    setIsLoading(true);

    try {
      const data = await ask(text.trim(), messages.map(m => ({ role: m.sender === 'user' ? 'user' : 'assistant', content: m.text, media: m.media })));

      const aiMessage: Message = {
        id: (Date.now() + 1).toString(),
        text: data.message,
        sender: 'ai',
        media: data.mediaResults,
        suggestions: data.suggestions,
        results: data.results,
        timestamp: new Date()
      };

      setMessages(prev => [...prev, aiMessage]);
    } catch (error) {
      console.error('Error sending message:', error);
      
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        text: t('Error communicating with the AI service.'),
        sender: 'ai',
        timestamp: new Date()
      };

      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
      inputRef.current?.focus();
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage(e as any);
    }
  };

  const startNewChat = () => {
    const newChatId = `chat_${Date.now()}`;
    const welcomeMessage: Message = {
      id: Date.now().toString(),
      text: t('Hello! I\'m SerieLat AI, your movie and TV series assistant. Ask me anything about movies, actors, recommendations, or anything else!'),
      sender: 'ai',
      timestamp: new Date()
    };
    
    setCurrentChatId(newChatId);
    setMessages([welcomeMessage]);
  };

  const switchChat = (chatId: string) => {
    const chat = chatSessions.find(s => s.id === chatId);
    if (chat) {
      setCurrentChatId(chatId);
      setMessages(chat.messages);
    }
  };

  const deleteChat = (chatId: string) => {
    const updatedSessions = chatSessions.filter(s => s.id !== chatId);
    setChatSessions(updatedSessions);
    
    if (isAuthenticated && user) {
      const storageKey = getStorageKey();
      if (storageKey) {
        localStorage.setItem(storageKey, JSON.stringify(updatedSessions));
      }
    }

    // If deleted chat was current, switch to another or create new
    if (chatId === currentChatId) {
      if (updatedSessions.length > 0) {
        switchChat(updatedSessions[0].id);
      } else {
        startNewChat();
      }
    }
  };

  return (
    <div className="relative flex h-[calc(100dvh-11rem)] min-h-[420px] lg:h-[calc(100dvh-7rem)]">
      {/* Mobile Overlay */}
      {sidebarOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <AnimatePresence>
        {sidebarOpen && (
          <motion.div
            initial={{ x: -300, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: -300, opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="w-64 sm:w-72 lg:w-80 bg-white dark:bg-gray-800 border-e border-gray-200 dark:border-gray-700 flex flex-col fixed bottom-16 top-16 z-50 lg:relative lg:inset-auto lg:z-auto"
          >
            {/* Sidebar Header */}
            <div className="p-3 sm:p-4 border-b border-gray-200 dark:border-gray-700">
              <div className="flex items-center justify-between mb-3 lg:hidden">
                <h2 className="text-lg font-bold text-gray-900 dark:text-white">{t('Chat History')}</h2>
                <button
                  onClick={() => setSidebarOpen(false)}
                  className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                >
                  <X className="w-5 h-5 text-gray-600 dark:text-gray-400" />
                </button>
              </div>
              <button
                onClick={() => {
                  startNewChat();
                  setSidebarOpen(false);
                }}
                className="w-full flex items-center justify-center gap-2 px-4 py-3 sm:py-3.5 rounded-xl bg-red-600 hover:bg-red-700 active:scale-95 text-white font-semibold transition-all duration-300 group touch-manipulation"
              >
                <Plus className="w-5 h-5 group-hover:rotate-90 transition-transform" />
                <span className="text-sm sm:text-base">{t('New Chat')}</span>
              </button>
            </div>

            {/* Chat List */}
            <div className="flex-1 overflow-y-auto p-2 sm:p-3">
              {chatSessions.length === 0 ? (
                <div className="text-center py-8 text-gray-500 dark:text-gray-400 text-sm">
                  {t('No chat history yet')}
                </div>
              ) : (
                <div className="space-y-1.5">
                  {chatSessions.map((session) => (
                    <div
                      key={session.id}
                      className={`group relative flex items-center gap-2 sm:gap-3 px-3 py-3 sm:py-3.5 rounded-lg cursor-pointer transition-all duration-200 touch-manipulation active:scale-98 ${
                        currentChatId === session.id
                          ? 'bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-700 shadow-sm'
                          : 'hover:bg-gray-50 dark:hover:bg-gray-700/50'
                      }`}
                      onClick={() => {
                        switchChat(session.id);
                        setSidebarOpen(false);
                      }}
                    >
                      <MessageSquare className="w-4 h-4 sm:w-5 sm:h-5 text-gray-500 dark:text-gray-400 flex-shrink-0" />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm sm:text-base font-medium text-gray-900 dark:text-gray-100 truncate">
                          {session.title}
                        </p>
                        <p className="text-xs text-gray-500 dark:text-gray-400">
                          {session.lastUpdated.toLocaleDateString()}
                        </p>
                      </div>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          deleteChat(session.id);
                        }}
                        className="opacity-100 lg:opacity-0 lg:group-hover:opacity-100 p-1.5 sm:p-2 hover:bg-red-100 dark:hover:bg-red-900/20 rounded-lg transition-all touch-manipulation active:scale-95"
                        title={t('Delete chat')}
                      >
                        <Trash2 className="w-4 h-4 text-red-600 dark:text-red-400" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Chat Area */}
      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        {/* Header */}
        <motion.div 
          className="py-4 sm:py-5 lg:py-6 px-3 sm:px-4 lg:px-6 bg-gray-100 dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700"
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <div className="flex items-center justify-between max-w-4xl mx-auto">
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="p-2 sm:p-2.5 rounded-lg hover:bg-white/50 dark:hover:bg-gray-800/50 active:scale-95 transition-all touch-manipulation"
              aria-label={t('Toggle sidebar')}
            >
              <Menu className="w-5 h-5 sm:w-6 sm:h-6 text-gray-700 dark:text-gray-300" />
            </button>
            
            <div className="flex items-center gap-2 sm:gap-3">
              <div className="relative">
                <div className="absolute inset-0 bg-red-600 blur-xl transition-all duration-500 rounded-full scale-150"></div>
                <div className="relative p-1.5 sm:p-2 rounded-lg sm:rounded-xl bg-red-600 ">
                  <Sparkles className="w-5 h-5 sm:w-6 sm:h-6 text-white" />
                </div>
              </div>
              <h1 className="text-lg sm:text-2xl lg:text-3xl font-display text-gray-900 dark:text-white ">
                {t('SerieLat AI')}
              </h1>
            </div>
            
            <div className="w-8 sm:w-10"></div>
          </div>
        </motion.div>

      {/* Chat Container */}
      <div className="flex-1 overflow-y-auto px-3 sm:px-4 lg:px-6 py-4 sm:py-6 space-y-3 sm:space-y-4 bg-gray-50 dark:bg-gray-900">
        <div className="max-w-4xl mx-auto space-y-3 sm:space-y-4">
          {messages.map((message, index) => (
            <motion.div
              key={message.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: index * 0.05 }}
              className={`flex ${message.sender === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div className={`flex gap-2 sm:gap-3 max-w-[90%] sm:max-w-[85%] lg:max-w-[75%] ${message.sender === 'user' ? 'flex-row-reverse' : 'flex-row'}`}>
                {/* Avatar */}
                <div className={`flex-shrink-0 w-8 h-8 sm:w-9 sm:h-9 lg:w-10 lg:h-10 rounded-full flex items-center justify-center ${
                  message.sender === 'user' 
                    ? 'bg-red-600 ' 
                    : 'bg-red-600 '
                }`}>
                  {message.sender === 'user' ? (
                    <User className="w-4 h-4 sm:w-5 sm:h-5 text-white" />
                  ) : (
                    <Bot className="w-4 h-4 sm:w-5 sm:h-5 text-white" />
                  )}
                </div>

                {/* Message Bubble */}
                <div className={`min-w-0 rounded-xl sm:rounded-2xl px-3 sm:px-4 py-2.5 sm:py-3 shadow-md ${
                  message.sender === 'user'
                    ? 'bg-red-600 text-white'
                    : 'bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 border border-gray-200 dark:border-gray-700'
                }`}>
                  <p className="text-sm sm:text-base whitespace-pre-wrap break-words leading-relaxed">
                    {message.text}
                  </p>
                  {!!message.media?.length && (
                    <div className="mt-3 flex gap-3 overflow-x-auto pb-1">
                      {message.media.map(m => (
                        <Link key={`${m.type}-${m.id}`} to={mediaPath(m)} className="group w-24 shrink-0 sm:w-28">
                          {m.image
                            ? <img src={m.image} alt="" loading="lazy" className="aspect-[2/3] w-full rounded-lg object-cover" />
                            : <span className="block aspect-[2/3] w-full rounded-lg bg-gray-500/20" />}
                          <span className="mt-1.5 line-clamp-2 text-xs font-semibold group-hover:text-red-600 dark:group-hover:text-red-400">{m.title}</span>
                          <span className="text-xs text-gray-500 dark:text-gray-400">{[m.year, m.rating && `★ ${m.rating}`].filter(Boolean).join(' · ')}</span>
                        </Link>
                      ))}
                    </div>
                  )}
                  <ActionResults
                    results={message.results}
                    perform={perform}
                    onChange={results => setMessages(prev => prev.map(m => (m.id === message.id ? { ...m, results } : m)))}
                  />
                  {index === messages.length - 1 && !isLoading && !!message.suggestions?.length && (
                    <div className="mt-3 flex flex-wrap gap-2">
                      {message.suggestions.map(s => (
                        <button key={s} onClick={() => sendMessage(undefined, s)} className="rounded-full border border-gray-300 px-3 py-1.5 text-start text-xs hover:border-red-500 dark:border-gray-600">{s}</button>
                      ))}
                    </div>
                  )}
                  <p className={`text-[10px] sm:text-xs mt-1.5 sm:mt-2 ${
                    message.sender === 'user' 
                      ? 'text-red-200' 
                      : 'text-gray-500 dark:text-gray-400'
                  }`}>
                    {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </p>
                </div>
              </div>
            </motion.div>
          ))}

          {/* Loading Indicator */}
          {isLoading && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex justify-start"
            >
              <div className="flex gap-2 sm:gap-3 max-w-[90%] sm:max-w-[85%] lg:max-w-[75%]">
                <div className="flex-shrink-0 w-8 h-8 sm:w-9 sm:h-9 lg:w-10 lg:h-10 rounded-full flex items-center justify-center bg-red-600 ">
                  <Bot className="w-4 h-4 sm:w-5 sm:h-5 text-white" />
                </div>
                <div className="rounded-xl sm:rounded-2xl px-3 sm:px-4 py-2.5 sm:py-3 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 shadow-md">
                  <div className="flex items-center gap-2">
                    <Loader2 className="w-5 h-5 text-red-600 dark:text-red-400 animate-spin" />
                    <span className="text-sm text-gray-600 dark:text-gray-400"><ShinyText text={t('AI is thinking...')} color="#a1958d" shineColor="#ff6f5b" speed={1.6} /></span>
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          <div ref={messagesEndRef} />
        </div>
      </div>

      {/* Input Area - Fixed at Bottom */}
      <div className="border-t border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 px-3 sm:px-4 lg:px-6 py-3 sm:py-4 ">
        <div className="max-w-4xl mx-auto">
          <form onSubmit={sendMessage} className="flex gap-2 sm:gap-3">
            <input
              ref={inputRef}
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder={t('Ask about movies, series...')}
              disabled={isLoading}
              className="flex-1 px-3 sm:px-4 py-2.5 sm:py-3 lg:py-3.5 rounded-lg sm:rounded-xl bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent text-sm sm:text-base placeholder:text-gray-400 dark:placeholder:text-gray-500 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 touch-manipulation"
            />
            <button
              type="submit"
              disabled={!inputValue.trim() || isLoading}
              className="px-4 sm:px-5 lg:px-6 py-2.5 sm:py-3 lg:py-3.5 rounded-lg sm:rounded-xl bg-red-600 hover:bg-red-700 active:scale-95 text-white font-semibold disabled:opacity-50 disabled:cursor-not-allowed disabled: transition-all duration-300 flex items-center gap-1.5 sm:gap-2 group touch-manipulation"
            >
              <span className="hidden sm:inline text-sm sm:text-base">{t('Send')}</span>
              <Send className="w-4 h-4 sm:w-5 sm:h-5 group-hover:translate-x-0.5 transition-transform" />
            </button>
          </form>
          <p className="text-[10px] sm:text-xs text-gray-500 dark:text-gray-400 mt-2 sm:mt-3 text-center px-2">
            <span className="hidden sm:inline">{t('Press Enter to send •')} </span>{t('Chat history saved locally')} • {t('Your messages and list titles are sent to Google Gemini to write the answers.')}
          </p>
        </div>
      </div>
      </div>
    </div>
  );
}
