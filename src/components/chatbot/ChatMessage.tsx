import { motion } from 'motion/react';
import { Product } from '../../data/catalog';
import { ProductResultCard } from './ProductResultCard';

export interface ChatMessageItem {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  products?: Product[];
  isError?: boolean;
}

interface ChatMessageProps {
  message: ChatMessageItem;
  onViewProduct: (product: Product) => void;
  onAddToCart: (product: Product) => void;
  onSwitchToLocal: () => void;
}

export function ChatMessage({
  message,
  onViewProduct,
  onAddToCart,
  onSwitchToLocal,
}: ChatMessageProps) {
  const isUser = message.role === 'user';

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
      className={`flex flex-col gap-2 ${isUser ? 'items-end' : 'items-start'}`}
    >
      <div
        className={`max-w-[88%] rounded-lg px-3.5 py-2.5 font-body text-sm leading-relaxed ${
          isUser
            ? 'bg-primary text-on-primary'
            : message.isError
              ? 'bg-error-container text-on-error-container border border-error/25'
              : 'bg-surface-container-lowest border border-outline-variant text-on-surface'
        }`}
      >
        <p className="whitespace-pre-wrap">{message.text}</p>
        {message.isError && (
          <button
            type="button"
            onClick={onSwitchToLocal}
            className="mt-2 inline-flex items-center px-2.5 py-1 rounded bg-primary text-on-primary font-label text-[11px] font-bold uppercase tracking-wider hover:bg-primary-container transition-colors cursor-pointer"
          >
            Switch to Free Local Mode
          </button>
        )}
      </div>

      {message.products && message.products.length > 0 && (
        <div className="w-full flex flex-col gap-2 max-h-72 overflow-y-auto pr-0.5">
          {message.products.map((product) => (
            <ProductResultCard
              key={product.id}
              product={product}
              onViewProduct={onViewProduct}
              onAddToCart={onAddToCart}
            />
          ))}
        </div>
      )}
    </motion.div>
  );
}
