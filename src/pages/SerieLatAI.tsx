import { useAsync, useTitle } from '../lib/hooks';
import { formatDate, isArabic, t } from '../lib/i18n';
import { image, tmdbList } from '../lib/tmdb';
import { cn } from '../lib/utils';
import React, { useState, useEffect, useRef } from 'react';
import { ArrowUp, History, Plus, Sparkles, Trash2, X } from 'lucide-react';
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

const PROMPTS = ['Where can I watch {title}?', 'Play the trailer of {title}', 'Suggest something like {title}', 'Open the page of {title}', 'Who stars in {title}?'];

/** A strip of this week's titles; each frame is a request the assistant can carry out. */
function PromptStrip({ onPick }: { onPick: (text: string) => void }) {
  const { data, error } = useAsync(async () => (await tmdbList('/trending/all/week')).filter(m => m.backdrop && m.title).slice(0, PROMPTS.length), []);
  if (error) return null;
  return (
    <div className="film-strip" dir="ltr">
      <ul className="no-scrollbar flex snap-x gap-2 overflow-x-auto px-2" dir={isArabic ? 'rtl' : 'ltr'}>
        {PROMPTS.map((prompt, i) => {
          const media = data?.[i];
          const text = media && t(prompt, { title: media.title });
          return (
            <li key={prompt} className="w-60 shrink-0 snap-start sm:w-64">
              {media && text ? (
                <button onClick={() => onPick(text)} className="group relative block aspect-video w-full overflow-hidden rounded-sm text-start focus-visible:ring-inset focus-visible:ring-offset-0">
                  <img src={image(media.backdrop, 'w780')} alt="" className="h-full w-full object-cover" />
                  <span className="absolute inset-0 bg-gradient-to-t from-gray-950 via-gray-950/50 to-transparent transition-opacity group-hover:opacity-80" />
                  <span dir="auto" className="absolute inset-x-0 bottom-0 line-clamp-3 p-3 font-medium leading-snug text-white">{text}</span>
                </button>
              ) : <div className="aspect-video w-full rounded-sm bg-gray-800" />}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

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
  // Read when a reply lands, which can be long after the question was asked
  const openChat = useRef(currentChatId);
  openChat.current = currentChatId;
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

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
          // Chats where nothing was asked are not worth listing
          const sessionsWithDates = parsed.filter((session: any) => session.messages.some((m: any) => m.sender === 'user')).map((session: any) => ({
            ...session,
            createdAt: new Date(session.createdAt),
            lastUpdated: new Date(session.lastUpdated),
            messages: session.messages.map((msg: any) => ({
              ...msg,
              timestamp: new Date(msg.timestamp)
            }))
          }));
          setChatSessions(sessionsWithDates);

          // Asked before the session was confirmed: stay in that chat
          if (messages.length > 0) return;
          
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
    if (!isAuthenticated || messages.length === 0) startNewChat();
  }, [isAuthenticated, user?.id]);

  /** Changes the saved chats on screen and in storage together. */
  const updateSessions = (change: (sessions: ChatSession[]) => ChatSession[]) => {
    const storageKey = getStorageKey();
    setChatSessions(prev => {
      const next = change(prev);
      if (storageKey) localStorage.setItem(storageKey, JSON.stringify(next));
      return next;
    });
  };

  // Save current chat to sessions whenever messages change
  useEffect(() => {
    if (isAuthenticated && user && currentChatId && messages.length > 0) {
      updateSessions(sessions => {
        const now = new Date();
        const saved = { messages, title: generateChatTitle(messages), lastUpdated: now };
        return sessions.some(s => s.id === currentChatId)
          ? sessions.map(s => (s.id === currentChatId ? { ...s, ...saved } : s))
          : [{ id: currentChatId, createdAt: now, ...saved }, ...sessions].slice(0, MAX_CHAT_SESSIONS);
      });
    }
  }, [messages, currentChatId, isAuthenticated, user]);

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    if (messages.length) scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages, isLoading]);

  const sendMessage = async (e?: React.SyntheticEvent, text = inputValue) => {
    e?.preventDefault();

    if (!text.trim() || isLoading) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      text: text.trim(),
      sender: 'user',
      timestamp: new Date()
    };

    const askedIn = currentChatId;
    const deliver = (reply: Message) => {
      if (openChat.current === askedIn) setMessages(prev => [...prev, reply]);
      else updateSessions(sessions => sessions.map(s => (s.id === askedIn ? { ...s, messages: [...s.messages, reply] } : s)));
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

      deliver(aiMessage);
    } catch (error) {
      console.error('Error sending message:', error);
      
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        text: t('Error communicating with the AI service.'),
        sender: 'ai',
        timestamp: new Date()
      };

      deliver(errorMessage);
    } finally {
      setIsLoading(false);
      inputRef.current?.focus();
    }
  };

  const startNewChat = () => {
    setCurrentChatId(`chat_${Date.now()}`);
    setMessages([]);
  };

  /** The history covers the page on small screens, so close it after a choice there. */
  const closeOnSmall = () => window.innerWidth < 1024 && setSidebarOpen(false);

  const switchChat = (chatId: string) => {
    const chat = chatSessions.find(s => s.id === chatId);
    if (chat) {
      setCurrentChatId(chatId);
      setMessages(chat.messages);
    }
  };

  const deleteChat = (chatId: string) => {
    const updatedSessions = chatSessions.filter(s => s.id !== chatId);
    updateSessions(sessions => sessions.filter(s => s.id !== chatId));

    // If deleted chat was current, switch to another or create new
    if (chatId === currentChatId) {
      if (updatedSessions.length > 0) {
        switchChat(updatedSessions[0].id);
      } else {
        startNewChat();
      }
    }
  };

  const iconButton = 'flex h-11 w-11 shrink-0 items-center justify-center rounded-md hover:bg-gray-500/15';
  const mark = <span aria-hidden="true" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-red-600 text-white"><Sparkles className="h-5 w-5" /></span>;

  return (
    <div className="full-bleed -mb-16 -mt-6 flex h-[calc(100dvh-8rem)] min-h-[420px] lg:h-[calc(100dvh-4rem)]">
      {sidebarOpen && (
        <>
          <div className="fixed inset-0 z-40 bg-black/60 lg:hidden" onClick={() => setSidebarOpen(false)} />
          <aside aria-label={t('Chat History')} className="fixed bottom-16 start-0 top-16 z-40 flex w-72 flex-col bg-gray-100 dark:bg-gray-950 lg:static">
            <div className="flex h-14 shrink-0 items-center justify-between pe-2 ps-5">
              <h2 className="font-semibold">{t('Chat History')}</h2>
              <button onClick={() => setSidebarOpen(false)} aria-label={t('Close')} className={iconButton}><X className="h-5 w-5" /></button>
            </div>
            {chatSessions.length === 0 ? (
              <p className="muted px-5 py-2 text-sm">
                {isAuthenticated ? t('Your chats will appear here.') : <><Link to="/login" className="font-semibold text-red-600 hover:underline dark:text-red-400">{t('Sign in')}</Link> {t('to keep your chats on this device.')}</>}
              </p>
            ) : (
              <ul className="flex-1 space-y-1 overflow-y-auto px-2 pb-4">
                {chatSessions.map(session => (
                  <li key={session.id} className={cn('group flex items-center rounded-md hover:bg-gray-500/10', currentChatId === session.id && 'bg-gray-500/20 hover:bg-gray-500/20')}>
                    <button onClick={() => { switchChat(session.id); closeOnSmall(); }} aria-current={currentChatId === session.id || undefined} className="min-w-0 flex-1 rounded-md px-3 py-2.5 text-start">
                      <span dir="auto" className="block truncate text-sm font-medium">{session.title}</span>
                      <span className="muted text-xs">{formatDate(session.lastUpdated.toISOString(), { month: 'long', day: 'numeric' })}</span>
                    </button>
                    <button onClick={() => deleteChat(session.id)} aria-label={t('Delete chat')} title={t('Delete chat')} className={cn(iconButton, 'muted hover:text-red-600 focus-visible:opacity-100 dark:hover:text-red-400 lg:opacity-0 lg:group-hover:opacity-100')}>
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </aside>
        </>
      )}

      <section className="flex min-w-0 flex-1 flex-col">
        <div className="flex h-14 shrink-0 items-center gap-2 px-2 sm:px-4">
          <button onClick={() => setSidebarOpen(!sidebarOpen)} aria-label={t('Chat History')} aria-expanded={sidebarOpen} className={cn(iconButton, sidebarOpen && 'lg:hidden')}><History className="h-5 w-5" /></button>
          <h1 className="flex-1 pt-1 font-display text-2xl leading-none">{t('SerieLat AI')}</h1>
          {messages.length > 0 && <button onClick={() => { startNewChat(); inputRef.current?.focus(); }} className="btn-ghost h-10 px-3 text-sm"><Plus className="h-4 w-4" />{t('New Chat')}</button>}
        </div>

        <div ref={scrollRef} className="flex flex-1 flex-col overflow-y-auto">
          {messages.length === 0 ? (
            <div className="my-auto w-full py-6">
              <div className="mx-auto mb-8 max-w-3xl px-4 sm:px-6">
                <p className="font-display text-4xl leading-tight sm:text-6xl">{t('What do you want to watch?')}</p>
                <p className="muted mt-2 max-w-[60ch] sm:text-lg">{t('Describe it in your own words, or pick a request from this week\'s titles.')}</p>
              </div>
              <PromptStrip onPick={text => sendMessage(undefined, text)} />
            </div>
          ) : (
            <div role="log" className="mx-auto w-full max-w-3xl space-y-8 px-4 py-6 sm:px-6">
              {messages.map((message, index) => message.sender === 'user' ? (
                <p key={message.id} dir="auto" className="ms-auto w-fit max-w-[85%] whitespace-pre-wrap break-words rounded-xl rounded-ee-none bg-red-600 px-4 py-2.5 text-white">{message.text}</p>
              ) : (
                <div key={message.id} className="flex gap-3 sm:gap-4">
                  {mark}
                  <div className="min-w-0 flex-1">
                    <p dir="auto" className="whitespace-pre-wrap break-words pt-1 leading-relaxed">{message.text}</p>
                    {!!message.media?.length && (
                      <div className="mt-4 flex gap-4 overflow-x-auto pb-2">
                        {message.media.map(m => (
                          <Link key={`${m.type}-${m.id}`} to={mediaPath(m)} className="group w-28 shrink-0 rounded-md sm:w-36">
                            {m.image
                              ? <img src={m.image} alt="" loading="lazy" className="aspect-[2/3] w-full rounded-md bg-gray-500/20 object-cover" />
                              : <span className="block aspect-[2/3] w-full rounded-md bg-gray-500/20" />}
                            <span dir="auto" className="mt-2 line-clamp-2 text-sm font-semibold group-hover:text-red-600 dark:group-hover:text-red-400">{m.title}</span>
                            <span className="muted flex gap-3 text-sm">{m.year && <span>{m.year}</span>}{m.rating && <span>★ {m.rating}</span>}</span>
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
                      <div className="mt-4 flex flex-wrap gap-2">
                        {message.suggestions.map(s => (
                          <button key={s} onClick={() => sendMessage(undefined, s)} className="chip h-auto min-h-10 whitespace-normal py-2 text-start">{s}</button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ))}
              {isLoading && (
                <div role="status" className="flex items-center gap-3 sm:gap-4">
                  {mark}
                  <ShinyText text={t('AI is thinking...')} color="#8a7e76" shineColor="#ff6f5b" speed={1.6} />
                </div>
              )}
            </div>
          )}
        </div>

        <div className="mx-auto w-full max-w-3xl shrink-0 px-4 pb-3 pt-2 sm:px-6">
          <form onSubmit={sendMessage} className="flex items-end gap-2 rounded-xl border border-gray-300 bg-white p-2 focus-within:border-red-500 dark:border-gray-700 dark:bg-gray-800">
            <textarea
              ref={inputRef}
              rows={1}
              dir={inputValue ? 'auto' : undefined}
              value={inputValue}
              onChange={e => setInputValue(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing && sendMessage(e)}
              aria-label={t('Ask about movies, series...')}
              placeholder={t('Ask about movies, series...')}
              className="max-h-36 min-h-11 flex-1 resize-none bg-transparent px-3 py-2.5 placeholder-gray-500 [field-sizing:content] focus-visible:ring-0 focus-visible:ring-offset-0 dark:placeholder-gray-400"
            />
            <button type="submit" aria-label={t('Send')} disabled={!inputValue.trim() || isLoading} className="btn-primary h-11 w-11 shrink-0 px-0"><ArrowUp className="h-5 w-5" /></button>
          </form>
          <p className="muted mt-2 text-center text-xs">{t('Your messages and list titles are sent to Google Gemini to write the answers.')}</p>
        </div>
      </section>
    </div>
  );
}
