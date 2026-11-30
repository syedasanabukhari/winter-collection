import { useEffect, useMemo, useRef, useState } from 'react';
import { Box, Plus, Sparkles, X } from 'lucide-react';
import { Product, formatRs } from '../../data/catalog';
import { useStore } from '../../lib/storeContext';
import { ProductTable } from '../../components/admin/ProductTable';
import { ProductForm } from '../../components/admin/ProductForm';
import { ShawlWeavePreview3D } from '../../components/three/ShawlWeavePreview3D';

const SHAWL_SUBFILTERS = [
  { id: 'all', label: 'All Shawls' },
  { id: 'pashmina', label: 'Pashmina' },
  { id: 'kashmiri', label: 'Kashmiri' },
  { id: 'embroidered', label: 'Embroidered' },
  { id: 'printed', label: 'Printed' },
  { id: 'wool', label: 'Pure Wool' },
  { id: 'luxury', label: 'Luxury Winter' },
];

export function AdminShawlsPage() {
  const {
    rawProducts,
    categories,
    createProduct,
    updateProduct,
    deleteProduct,
    bulkDeleteProducts,
  } = useStore();

  const [subFilter, setSubFilter] = useState('all');
  const [formOpen, setFormOpen] = useState(false);
  const [editingShawl, setEditingShawl] = useState<Product | null>(null);
  const [preview3DShawlId, setPreview3DShawlId] = useState<string | null>(null);
  const [toast, setToast] = useState<{ text: string; isError?: boolean } | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const preview3DShawl = useMemo(
    () => (preview3DShawlId ? rawProducts.find((p) => p.id === preview3DShawlId) ?? null : null),
    [rawProducts, preview3DShawlId],
  );

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  const shawlProducts = useMemo(() => {
    const base = rawProducts.filter(
      (p) => p.wardrobeGroup === 'shawls' || p.category.toLowerCase().includes('shawl'),
    );
    if (subFilter === 'all') return base;
    return base.filter((p) => {
      const hay = `${p.name} ${p.category} ${p.material} ${p.embroideryType || ''} ${p.description}`.toLowerCase();
      return hay.includes(subFilter);
    });
  }, [rawProducts, subFilter]);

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
      showToast(`Updated shawl "${payload.name}".`);
    } else {
      createProduct({ ...payload, wardrobeGroup: 'shawls' });
      showToast(`Added new shawl "${payload.name}" to the Winter Shawl Collection.`);
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="bg-surface-container-lowest border border-outline-variant rounded-lg p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-col gap-1 max-w-2xl">
          <div className="inline-flex items-center gap-2 font-label text-xs font-bold uppercase tracking-widest text-secondary">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Signature Heritage Shawls</span>
          </div>
          <h2 className="font-headline text-2xl font-semibold text-on-surface">
            Special Shawl Atelier Management
          </h2>
          <p className="font-body text-sm text-on-surface-variant">
            Curate Pashmina, Kashmiri, Sozni Embroidered, Printed Merino, and Luxury Winter Shawls
            with weave origin, embroidery specifications, and 3D textile previews.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setEditingShawl(null);
            setFormOpen(true);
          }}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded bg-primary text-on-primary font-label text-xs font-bold uppercase tracking-wider hover:bg-primary-container transition-colors cursor-pointer"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Add New Shawl</span>
        </button>
      </div>

      {/* Shawl Craft Filter Chips */}
      <div className="flex flex-wrap gap-2">
        {SHAWL_SUBFILTERS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setSubFilter(tab.id)}
            className={`px-3.5 py-1.5 rounded border font-label text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer ${
              subFilter === tab.id
                ? 'bg-primary text-on-primary border-primary'
                : 'bg-surface-container-lowest text-on-surface border-outline-variant hover:border-primary'
            }`}
          >
            {tab.label}
          </button>
        ))}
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
        products={shawlProducts}
        categories={categories}
        title="Shawl Collection Inventory"
        onEdit={(p) => {
          setEditingShawl(p);
          setFormOpen(true);
        }}
        onView={(p) => setPreview3DShawlId(p.id)}
        onDelete={(id) => {
          try {
            deleteProduct(id);
            showToast('Shawl removed from collection.');
          } catch (err) {
            showToast(err instanceof Error ? err.message : 'Failed to delete shawl.', true);
          }
        }}
        onBulkDelete={(ids) => {
          try {
            bulkDeleteProducts(ids);
            showToast(`Removed ${ids.length} selected shawl(s).`);
          } catch (err) {
            showToast(
              err instanceof Error ? err.message : 'Failed to delete selected shawls.',
              true,
            );
          }
        }}
      />

      <ProductForm
        open={formOpen}
        initialProduct={editingShawl}
        categories={categories}
        shawlMode={true}
        onClose={() => {
          setFormOpen(false);
          setEditingShawl(null);
        }}
        onSave={handleSave}
      />

      {/* Interactive 3D Weave & Craft Inspection Modal */}
      {preview3DShawl && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-scrim/60"
          role="dialog"
          aria-modal="true"
          onClick={() => setPreview3DShawlId(null)}
        >
          <div
            className="w-full max-w-2xl bg-surface-container-lowest border border-outline-variant rounded-lg shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-outline-variant">
              <div className="flex items-center gap-2">
                <Box className="h-4 w-4 text-primary" aria-hidden="true" />
                <h3 className="font-headline text-xl font-semibold text-on-surface">
                  3D Textile Preview · {preview3DShawl.name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setPreview3DShawlId(null)}
                aria-label="Close 3D preview"
                className="w-8 h-8 rounded-full border border-outline-variant inline-flex items-center justify-center cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <div className="p-5 grid grid-cols-1 md:grid-cols-2 gap-5 items-center">
              <div className="h-64 rounded border border-outline-variant overflow-hidden bg-surface-container-low">
                <ShawlWeavePreview3D
                  colorHex={
                    preview3DShawl.color.toLowerCase().includes('black')
                      ? '#1C1715'
                      : preview3DShawl.color.toLowerCase().includes('cream') ||
                          preview3DShawl.color.toLowerCase().includes('ivory')
                        ? '#DFD3C3'
                        : '#3E2217'
                  }
                  accentHex="#C6A378"
                />
              </div>
              <div className="flex flex-col gap-3">
                <span className="font-label text-xs font-bold uppercase tracking-widest text-secondary">
                  {preview3DShawl.category}
                </span>
                <p className="font-title text-lg font-bold text-primary tabular-nums">
                  {formatRs(preview3DShawl.price)}
                </p>
                <p className="font-body text-sm text-on-surface-variant leading-relaxed">
                  {preview3DShawl.description}
                </p>
                <div className="border-t border-outline-variant pt-3 text-xs font-body text-on-surface flex flex-col gap-1.5">
                  <div>
                    <strong>Embroidery:</strong> {preview3DShawl.embroideryType || 'Heritage Handwork'}
                  </div>
                  <div>
                    <strong>Border Design:</strong> {preview3DShawl.borderDesign || 'Artisan Woven Border'}
                  </div>
                  <div>
                    <strong>Fabric:</strong> {preview3DShawl.material}
                  </div>
                  <div>
                    <strong>Origin:</strong> {preview3DShawl.origin}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
