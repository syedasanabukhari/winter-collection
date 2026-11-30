import { useEffect, useMemo, useRef, useState } from 'react';
import { Plus, X } from 'lucide-react';
import { Product, formatRs } from '../../data/catalog';
import { useStore } from '../../lib/storeContext';
import { ProductTable } from '../../components/admin/ProductTable';
import { ProductForm } from '../../components/admin/ProductForm';
import { ResilientImage } from '../../components/ResilientImage';

export function AdminProductsPage() {
  const {
    rawProducts,
    categories,
    createProduct,
    updateProduct,
    deleteProduct,
    bulkDeleteProducts,
  } = useStore();

  const [formOpen, setFormOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [previewProductId, setPreviewProductId] = useState<string | null>(null);
  const [toast, setToast] = useState<{ text: string; isError?: boolean } | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const previewProduct = useMemo(
    () => (previewProductId ? rawProducts.find((p) => p.id === previewProductId) ?? null : null),
    [rawProducts, previewProductId],
  );

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  const showToast = (text: string, isError = false) => {
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    setToast({ text, isError });
    toastTimerRef.current = window.setTimeout(() => setToast(null), 3500);
  };

  const handleSave = (
    payload: Omit<Product, 'id' | 'rating' | 'reviews' | 'createdAt'>,
    existingId?: string,
  ) => {
    if (existingId) {
      updateProduct(existingId, payload);
      showToast(`Updated "${payload.name}" in catalog and AI chatbot.`);
    } else {
      createProduct(payload);
      showToast(`Created "${payload.name}" and published to storefront.`);
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-body text-sm text-on-surface-variant">
            Manage winter inventory, multi-image galleries, pricing, and stock status. Changes sync
            live across the storefront and AI chatbot.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setEditingProduct(null);
            setFormOpen(true);
          }}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded bg-primary text-on-primary font-label text-xs font-bold uppercase tracking-wider hover:bg-primary-container transition-colors cursor-pointer"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Add New Product</span>
        </button>
      </div>

      {toast && (
        <div
          role="status"
          className={`rounded border px-4 py-2.5 text-sm font-body ${
            toast.isError
              ? 'bg-error-container text-on-error-container border-error/30'
              : 'bg-secondary-container text-on-secondary-container border-outline-variant'
          }`}
        >
          {toast.text}
        </div>
      )}

      <ProductTable
        products={rawProducts}
        categories={categories}
        title="All Winter Products"
        onEdit={(p) => {
          setEditingProduct(p);
          setFormOpen(true);
        }}
        onView={(p) => setPreviewProductId(p.id)}
        onDelete={(id) => {
          try {
            deleteProduct(id);
            showToast('Product removed from catalog.');
          } catch (err) {
            showToast(err instanceof Error ? err.message : 'Failed to delete product.', true);
          }
        }}
        onBulkDelete={(ids) => {
          try {
            bulkDeleteProducts(ids);
            showToast(`Removed ${ids.length} selected product(s).`);
          } catch (err) {
            showToast(
              err instanceof Error ? err.message : 'Failed to delete selected products.',
              true,
            );
          }
        }}
      />

      <ProductForm
        open={formOpen}
        initialProduct={editingProduct}
        categories={categories}
        onClose={() => {
          setFormOpen(false);
          setEditingProduct(null);
        }}
        onSave={handleSave}
      />

      {/* Quick Preview Modal */}
      {previewProduct && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-scrim/60"
          role="dialog"
          aria-modal="true"
          onClick={() => setPreviewProductId(null)}
        >
          <div
            className="w-full max-w-lg bg-surface-container-lowest border border-outline-variant rounded-lg shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-outline-variant">
              <h3 className="font-headline text-xl font-semibold text-on-surface">
                {previewProduct.name}
              </h3>
              <button
                type="button"
                onClick={() => setPreviewProductId(null)}
                aria-label="Close preview"
                className="w-8 h-8 rounded-full border border-outline-variant inline-flex items-center justify-center cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <div className="p-5 flex flex-col gap-4">
              <div className="aspect-[4/3] rounded overflow-hidden border border-outline-variant bg-surface-container">
                <ResilientImage
                  src={previewProduct.image}
                  alt={previewProduct.name}
                  className="w-full h-full object-cover object-top"
                />
              </div>
              <div className="flex items-center justify-between">
                <span className="font-label text-xs font-bold uppercase text-secondary">
                  {previewProduct.category} · {previewProduct.origin}
                </span>
                <span className="font-title text-lg font-bold text-primary tabular-nums">
                  {formatRs(previewProduct.price)}
                </span>
              </div>
              <p className="font-body text-sm text-on-surface-variant leading-relaxed">
                {previewProduct.description}
              </p>
              <div className="text-xs font-body text-on-surface-variant grid grid-cols-2 gap-2 pt-2 border-t border-outline-variant">
                <div>Color: {previewProduct.color}</div>
                <div>Material: {previewProduct.material}</div>
                <div>Stock: {previewProduct.stock} units</div>
                <div>Sizes: {previewProduct.sizes.join(', ')}</div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
