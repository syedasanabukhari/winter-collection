import { useState } from 'react';
import { Check, Eye, ShoppingBag } from 'lucide-react';
import { Product, formatRs } from '../../data/catalog';
import { ResilientImage } from '../ResilientImage';

interface ProductResultCardProps {
  product: Product;
  onViewProduct: (product: Product) => void;
  onAddToCart: (product: Product) => void;
}

export function ProductResultCard({
  product,
  onViewProduct,
  onAddToCart,
}: ProductResultCardProps) {
  const [justAdded, setJustAdded] = useState(false);

  const handleAdd = () => {
    onAddToCart(product);
    setJustAdded(true);
    window.setTimeout(() => setJustAdded(false), 1200);
  };

  return (
    <article className="bg-surface-container-lowest border border-outline-variant rounded overflow-hidden flex flex-col">
      <div className="flex gap-3 p-2.5">
        <button
          type="button"
          onClick={() => onViewProduct(product)}
          aria-label={`View ${product.name}`}
          className="relative w-20 h-24 rounded overflow-hidden bg-surface-container shrink-0 cursor-pointer"
        >
          <ResilientImage
            src={product.image}
            alt={product.name}
            className="w-full h-full object-cover object-top"
          />
        </button>

        <div className="min-w-0 flex-1 flex flex-col gap-1">
          <div className="flex items-center justify-between gap-2">
            <span className="font-label text-[10px] font-bold uppercase tracking-wider text-secondary truncate">
              {product.category}
            </span>
            <span className="px-1.5 py-0.5 rounded-sm bg-secondary-container text-on-secondary-container font-label text-[10px] font-bold uppercase whitespace-nowrap shrink-0">
              {product.discount}
            </span>
          </div>

          <button
            type="button"
            onClick={() => onViewProduct(product)}
            className="text-left font-title text-xs font-bold text-on-surface hover:text-primary leading-snug line-clamp-2 cursor-pointer"
          >
            {product.name}
          </button>

          <div className="mt-auto flex items-baseline gap-2 pt-0.5">
            {product.originalPrice && (
              <span className="font-body text-[11px] text-on-surface-variant line-through tabular-nums">
                {formatRs(product.originalPrice)}
              </span>
            )}
            <span className="font-title text-xs font-bold text-primary tabular-nums">
              {formatRs(product.price)}
            </span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 border-t border-outline-variant bg-surface-container-low">
        <button
          type="button"
          onClick={() => onViewProduct(product)}
          className="inline-flex items-center justify-center gap-1.5 py-2 px-2 font-label text-[11px] font-bold uppercase tracking-wider text-on-surface hover:bg-surface-container transition-colors border-r border-outline-variant whitespace-nowrap cursor-pointer"
        >
          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
          <span>View Product</span>
        </button>
        <button
          type="button"
          onClick={handleAdd}
          className="inline-flex items-center justify-center gap-1.5 py-2 px-2 font-label text-[11px] font-bold uppercase tracking-wider bg-primary text-on-primary hover:bg-primary-container transition-colors whitespace-nowrap cursor-pointer"
        >
          {justAdded ? (
            <>
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Added</span>
            </>
          ) : (
            <>
              <ShoppingBag className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Add to Cart</span>
            </>
          )}
        </button>
      </div>
    </article>
  );
}
