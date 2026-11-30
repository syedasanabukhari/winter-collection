import { FormEvent, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { MessageSquare, Minus, RotateCcw, Send, Sparkles, X } from 'lucide-react';
import { Product } from '../../data/catalog';
import { runLocalChatbot } from '../../lib/chatbotEngine';
import { SearchFilterContext } from '../../lib/productSearch';
import { useStore } from '../../lib/storeContext';
import { ChatMessage, ChatMessageItem } from './ChatMessage';
import { ChatbotModeSelector } from './ChatbotModeSelector';

interface ChatbotProps {
  onAddToCart: (product: Product) => void;
  onSelectProduct: (product: Product) => void;
}

const WELCOME_MESSAGE: ChatMessageItem = {
  id: 'welcome',
  role: 'assistant',
  text: 'Hello! Welcome to our Winter Fashion Store. ❄️ How can I help you find your perfect winter outfit today?',
};

const SUGGESTED_QUESTIONS = [
  'Show me winter shawls.',
  'Find black shawls.',
  'Show me sweaters under Rs. 3000.',
  'What are your best-selling products?',
  'Show me discounted items.',
];

const MODE_STORAGE_KEY = 'zp_chat_mode_v1';
const HISTORY_STORAGE_KEY = 'zp_chat_history_v1';
const CONTEXT_STORAGE_KEY = 'zp_chat_context_v1';

interface StoredMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  productIds?: string[];
  isError?: boolean;
}

export function Chatbot({ onAddToCart, onSelectProduct }: ChatbotProps) {
  const { activeStoreProducts, settings } = useStore();
  const [isOpen, setIsOpen] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [mode, setMode] = useState<'local' | 'gemini'>(() => {
    try {
      const saved = sessionStorage.getItem(MODE_STORAGE_KEY);
      if (saved === 'local' || saved === 'gemini') return saved;
    } catch {
      // Ignore storage error
    }
    return 'local';
  });
  const [geminiConfigured, setGeminiConfigured] = useState<boolean | null>(null);
  const [input, setInput] = useState('');
  const [typing, setTyping] = useState(false);

  const [messages, setMessages] = useState<ChatMessageItem[]>(() => {
    try {
      const saved = sessionStorage.getItem(HISTORY_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as unknown;
        if (Array.isArray(parsed)) {
          const valid = parsed.filter(
            (m): m is StoredMessage =>
              Boolean(
                m &&
                  typeof m === 'object' &&
                  typeof (m as StoredMessage).id === 'string' &&
                  ((m as StoredMessage).role === 'user' ||
                    (m as StoredMessage).role === 'assistant') &&
                  typeof (m as StoredMessage).text === 'string',
              ),
          );
          if (valid.length > 0) {
            return valid.map((m) => ({
              id: m.id,
              role: m.role,
              text: m.text,
              isError: m.isError,
              products: Array.isArray(m.productIds)
                ? m.productIds
                    .map((id) => activeStoreProducts.find((p) => p.id === id))
                    .filter((p): p is Product => Boolean(p))
                : undefined,
            }));
          }
        }
      }
    } catch {
      // Ignore storage error
    }
    return [WELCOME_MESSAGE];
  });

  const [searchContext, setSearchContext] = useState<SearchFilterContext>(() => {
    try {
      const saved = sessionStorage.getItem(CONTEXT_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as Partial<SearchFilterContext>;
        if (parsed && typeof parsed === 'object') {
          return {
            filters: parsed.filters && typeof parsed.filters === 'object' ? parsed.filters : {},
            lastProductIds: Array.isArray(parsed.lastProductIds)
              ? parsed.lastProductIds.filter((id): id is string => typeof id === 'string')
              : [],
          };
        }
      }
    } catch {
      // Ignore storage error
    }
    return { filters: {}, lastProductIds: [] };
  });

  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    try {
      sessionStorage.setItem(MODE_STORAGE_KEY, mode);
    } catch {
      // Ignore storage error
    }
  }, [mode]);

  useEffect(() => {
    try {
      const serializable: StoredMessage[] = messages.map((m) => ({
        id: m.id,
        role: m.role,
        text: m.text,
        isError: m.isError,
        productIds: m.products?.map((p) => p.id),
      }));
      sessionStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(serializable));
    } catch {
      // Ignore storage error
    }
  }, [messages]);

  useEffect(() => {
    try {
      sessionStorage.setItem(CONTEXT_STORAGE_KEY, JSON.stringify(searchContext));
    } catch {
      // Ignore storage error
    }
  }, [searchContext]);

  useEffect(() => {
    if (isOpen && geminiConfigured === null) {
      fetch('/api/chat/status')
        .then((res) => res.json())
        .then((data) => {
          if (typeof data?.geminiConfigured === 'boolean') {
            setGeminiConfigured(data.geminiConfigured);
          }
        })
        .catch(() => {
          setGeminiConfigured(false);
        });
    }
  }, [isOpen, geminiConfigured]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, typing, isOpen, isMinimized]);

  const handleResetChat = () => {
    setMessages([WELCOME_MESSAGE]);
    setSearchContext({ filters: {}, lastProductIds: [] });
  };

  const sendMessage = async (rawText: string) => {
    const trimmed = rawText.trim();
    if (!trimmed || typing) return;

    const userMsg: ChatMessageItem = {
      id: 'u-' + Date.now(),
      role: 'user',
      text: trimmed,
    };

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');
    setTyping(true);

    if (mode === 'local') {
      window.setTimeout(() => {
        const result = runLocalChatbot(trimmed, searchContext, activeStoreProducts);
        setSearchContext(result.updatedContext);
        setMessages((prev) => [
          ...prev,
          {
            id: 'a-' + Date.now(),
            role: 'assistant',
            text: result.reply,
            products: result.products,
          },
        ]);
        setTyping(false);
      }, 160);
      return;
    }

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          history: nextHistory.slice(-6).map((m) => ({ role: m.role, text: m.text })),
          activeProductIds: searchContext.lastProductIds,
          catalog: activeStoreProducts,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        if (data?.code === 'MISSING_API_KEY') {
          setGeminiConfigured(false);
        }
        throw new Error(data?.error || 'Unable to reach Gemini AI mode.');
      }

      const matchedIds: string[] = Array.isArray(data?.productIds) ? data.productIds : [];
      const resolvedProducts = matchedIds
        .map((id) => activeStoreProducts.find((p) => p.id === id))
        .filter((p): p is Product => Boolean(p));

      if (resolvedProducts.length > 0) {
        setSearchContext({
          filters: {},
          lastProductIds: resolvedProducts.map((p) => p.id),
        });
      }

      setMessages((prev) => [
        ...prev,
        {
          id: 'a-' + Date.now(),
          role: 'assistant',
          text: data.reply,
          products: resolvedProducts,
        },
      ]);
    } catch (err: unknown) {
      setMessages((prev) => [
        ...prev,
        {
          id: 'err-' + Date.now(),
          role: 'assistant',
          text:
            err instanceof Error
              ? err.message
              : 'Network error reaching Gemini AI. You can switch to Free Local Mode.',
          isError: true,
        },
      ]);
    } finally {
      setTyping(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void sendMessage(input);
  };

  return (
    <>
      {/* Floating Circular Launcher Button */}
      <button
        type="button"
        aria-label={isOpen ? 'Close Winter Fashion Assistant' : 'Open Winter Fashion Assistant'}
        aria-expanded={isOpen}
        onClick={() => {
          setIsOpen((prev) => !prev);
          setIsMinimized(false);
        }}
        className="fixed bottom-6 right-6 z-40 w-14 h-14 rounded-full bg-primary text-on-primary shadow-xl border border-primary-container inline-flex items-center justify-center transition-transform hover:scale-105 hover:bg-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer"
      >
        {isOpen ? (
          <X className="h-6 w-6" aria-hidden="true" />
        ) : (
          <MessageSquare className="h-6 w-6" aria-hidden="true" />
        )}
      </button>

      {/* Animated Chatbot Popup Window */}
      <AnimatePresence>
        {isOpen && (
          <motion.section
            initial={{ opacity: 0, y: 16, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.97 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            aria-label="Winter Fashion AI Assistant"
            className="fixed bottom-24 right-4 sm:right-6 z-40 w-[385px] max-w-[calc(100vw-2rem)] bg-surface-container-lowest border border-outline-variant rounded-xl shadow-2xl flex flex-col overflow-hidden"
          >
            {/* Chatbot Header */}
            <div className="bg-primary text-on-primary p-4 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="w-8 h-8 rounded-full bg-secondary-container text-on-secondary-container inline-flex items-center justify-center shrink-0">
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <h2 className="font-title text-sm font-bold text-on-primary truncate">
                    {settings.storeName} Stylist
                  </h2>
                  <p className="font-body text-xs text-on-primary-container truncate">
                    {mode === 'local'
                      ? 'Free Local Mode · Instant Catalog Search'
                      : 'Gemini AI Mode · Conversational Search'}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  aria-label="Reset conversation"
                  title="Reset conversation"
                  onClick={handleResetChat}
                  className="w-8 h-8 rounded-full hover:bg-primary-container inline-flex items-center justify-center text-on-primary cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  aria-label="Minimize chat"
                  onClick={() => setIsMinimized((prev) => !prev)}
                  className="w-8 h-8 rounded-full hover:bg-primary-container inline-flex items-center justify-center text-on-primary cursor-pointer"
                >
                  <Minus className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  aria-label="Close chat"
                  onClick={() => setIsOpen(false)}
                  className="w-8 h-8 rounded-full hover:bg-primary-container inline-flex items-center justify-center text-on-primary cursor-pointer"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            {!isMinimized && (
              <div className="flex flex-col">
                <ChatbotModeSelector
                  mode={mode}
                  geminiConfigured={geminiConfigured}
                  onSelectMode={setMode}
                />

                {/* Scrollable Messages Area */}
                <div
                  ref={scrollRef}
                  className="h-80 sm:h-96 overflow-y-auto p-4 flex flex-col gap-3 bg-surface"
                >
                  {messages.map((msg) => (
                    <ChatMessage
                      key={msg.id}
                      message={msg}
                      onViewProduct={onSelectProduct}
                      onAddToCart={onAddToCart}
                      onSwitchToLocal={() => setMode('local')}
                    />
                  ))}

                  {typing && (
                    <div
                      aria-label="Assistant is typing"
                      className="self-start bg-surface-container-lowest border border-outline-variant rounded-lg px-3.5 py-2.5 flex items-center gap-1.5"
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-secondary animate-bounce [animation-delay:-0.2s]" />
                      <span className="w-1.5 h-1.5 rounded-full bg-secondary animate-bounce [animation-delay:-0.1s]" />
                      <span className="w-1.5 h-1.5 rounded-full bg-secondary animate-bounce" />
                    </div>
                  )}
                </div>

                {/* Suggested Questions */}
                <div className="px-4 py-2 bg-surface-container-low border-t border-outline-variant flex gap-1.5 overflow-x-auto">
                  {SUGGESTED_QUESTIONS.map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => void sendMessage(q)}
                      className="shrink-0 px-2.5 py-1 rounded-full bg-surface-container-lowest border border-outline-variant text-on-surface font-body text-xs hover:border-primary whitespace-nowrap cursor-pointer"
                    >
                      {q}
                    </button>
                  ))}
                </div>

                {/* Input Bar */}
                <form
                  onSubmit={handleSubmit}
                  className="p-2.5 bg-surface-container-lowest border-t border-outline-variant flex items-center gap-2"
                >
                  <input
                    type="text"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    placeholder="Ask for shawls, sweaters, colors, PKR prices..."
                    aria-label="Ask the winter fashion assistant"
                    className="flex-1 rounded bg-surface-container-low border border-outline-variant px-3 py-2 font-body text-sm text-on-surface placeholder:text-outline focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                  />
                  <button
                    type="submit"
                    disabled={typing || !input.trim()}
                    aria-label="Send message"
                    className="w-10 h-10 rounded bg-primary text-on-primary inline-flex items-center justify-center hover:bg-primary-container transition-colors shrink-0 disabled:opacity-50 cursor-pointer"
                  >
                    <Send className="h-4 w-4" aria-hidden="true" />
                  </button>
                </form>
              </div>
            )}
          </motion.section>
        )}
      </AnimatePresence>
    </>
  );
}
