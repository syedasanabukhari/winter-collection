import { FormEvent, useEffect, useRef, useState } from 'react';
import { Edit3, Percent, Plus, Trash2, X } from 'lucide-react';
import { DiscountOffer } from '../../data/catalog';
import { useStore } from '../../lib/storeContext';
import { ConfirmDialog } from '../../components/admin/ConfirmDialog';

export function AdminDiscountsPage() {
  const { discounts, rawProducts, upsertDiscount, deleteDiscount } = useStore();

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [code, setCode] = useState('');
  const [percentage, setPercentage] = useState('15');
  const [startDate, setStartDate] = useState('2026-11-01');
  const [expiryDate, setExpiryDate] = useState('2027-02-28');
  const [bannerText, setBannerText] = useState('');
  const [active, setActive] = useState(true);
  const [selectedProductIds, setSelectedProductIds] = useState<string[]>([]);
  const [pendingDelete, setPendingDelete] = useState<DiscountOffer | null>(null);
  const [toast, setToast] = useState<{ text: string; isError?: boolean } | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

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

  const openCreate = () => {
    setEditingId(null);
    setTitle('');
    setCode('WINTER15');
    setPercentage('15');
    setStartDate(new Date().toISOString().slice(0, 10));
    setExpiryDate('2027-02-28');
    setBannerText('Winter Atelier Offer · Limited Seasonal Markdowns Live');
    setActive(true);
    setSelectedProductIds([]);
    setFormError(null);
    setModalOpen(true);
  };

  const openEdit = (d: DiscountOffer) => {
    const validProductIds = new Set(rawProducts.map((p) => p.id));
    setEditingId(d.id);
    setTitle(d.title);
    setCode(d.code);
    setPercentage(String(d.percentage));
    setStartDate(d.startDate);
    setExpiryDate(d.expiryDate);
    setBannerText(d.bannerText);
    setActive(d.active);
    setSelectedProductIds(d.productIds.filter((id) => validProductIds.has(id)));
    setFormError(null);
    setModalOpen(true);
  };

  const toggleProduct = (id: string) => {
    setSelectedProductIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleanTitle = title.trim();
    const cleanCode = code.trim().toUpperCase();
    const rawPct = Number(percentage);

    if (!cleanTitle) {
      setFormError('Campaign title is required.');
      return;
    }
    if (!Number.isFinite(rawPct) || rawPct < 1 || rawPct > 90) {
      setFormError('Discount percentage must be between 1% and 90%.');
      return;
    }
    if (!cleanCode) {
      setFormError('Promo code is required.');
      return;
    }
    const dupCode = discounts.find(
      (d) => d.id !== editingId && d.code.trim().toUpperCase() === cleanCode,
    );
    if (dupCode) {
      setFormError(`Promo code "${cleanCode}" is already used by "${dupCode.title}".`);
      return;
    }
    if (!startDate || !expiryDate) {
      setFormError('Start date and expiry date are required.');
      return;
    }
    if (expiryDate < startDate) {
      setFormError('Expiry date cannot be earlier than the start date.');
      return;
    }

    const validProductIds = new Set(rawProducts.map((p) => p.id));
    const pct = Math.round(rawPct);
    const offer: DiscountOffer = {
      id: editingId || `disc-${Date.now()}`,
      title: cleanTitle,
      code: cleanCode,
      percentage: pct,
      startDate,
      expiryDate,
      productIds: selectedProductIds.filter((id) => validProductIds.has(id)),
      bannerText: bannerText.trim() || `${pct}% ${cleanTitle}`,
      active,
    };

    try {
      upsertDiscount(offer);
      setFormError(null);
      setModalOpen(false);
      showToast(`Saved "${offer.title}" (${offer.percentage}% OFF). Storefront prices updated.`);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to save discount campaign.');
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="font-body text-sm text-on-surface-variant">
          Create percentage markdowns and promotional campaigns. Active discounts automatically
          recalculate storefront pricing and badges.
        </p>

        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded bg-primary text-on-primary font-label text-xs font-bold uppercase tracking-wider hover:bg-primary-container cursor-pointer"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>New Discount Campaign</span>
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

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {discounts.map((d) => (
          <div
            key={d.id}
            className="bg-surface-container-lowest border border-outline-variant rounded-lg p-5 flex flex-col gap-3 justify-between"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-label text-xs font-bold uppercase tracking-wider text-secondary">
                    Code: {d.code}
                  </span>
                  <span
                    className={`font-label text-[10px] font-bold uppercase px-2 py-0.5 rounded ${
                      d.active
                        ? 'bg-primary text-on-primary'
                        : 'bg-surface-container text-on-surface-variant'
                    }`}
                  >
                    {d.active ? 'Active' : 'Paused'}
                  </span>
                </div>
                <h3 className="font-headline text-xl font-semibold text-on-surface mt-1">
                  {d.title}
                </h3>
                <p className="font-body text-xs text-on-surface-variant mt-1">{d.bannerText}</p>
              </div>

              <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded bg-secondary-container text-on-secondary-container font-headline text-xl font-bold tabular-nums shrink-0">
                <Percent className="h-4 w-4" aria-hidden="true" />
                {d.percentage}
              </span>
            </div>

            <div className="text-xs font-body text-on-surface-variant flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-outline-variant">
              <span className="tabular-nums">
                {d.startDate} → {d.expiryDate} · {d.productIds.length} product(s)
              </span>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    try {
                      upsertDiscount({ ...d, active: !d.active });
                      showToast(
                        `${!d.active ? 'Activated' : 'Paused'} "${d.title}". Storefront updated.`,
                      );
                    } catch (err) {
                      showToast(
                        err instanceof Error ? err.message : 'Unable to update discount.',
                        true,
                      );
                    }
                  }}
                  className="px-3 py-1.5 rounded border border-outline-variant font-label text-[11px] font-bold uppercase hover:border-primary cursor-pointer"
                >
                  {d.active ? 'Pause' : 'Activate'}
                </button>
                <button
                  type="button"
                  onClick={() => openEdit(d)}
                  aria-label={`Edit ${d.title}`}
                  className="p-1.5 rounded border border-outline-variant text-on-surface-variant hover:text-primary cursor-pointer"
                >
                  <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => setPendingDelete(d)}
                  aria-label={`Delete ${d.title}`}
                  className="p-1.5 rounded border border-outline-variant text-on-surface-variant hover:text-error cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Discount Editor Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-scrim/60"
          role="dialog"
          aria-modal="true"
          onClick={() => setModalOpen(false)}
        >
          <div
            className="w-full max-w-xl max-h-[90vh] overflow-y-auto bg-surface-container-lowest border border-outline-variant rounded-lg shadow-2xl p-6 flex flex-col gap-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-outline-variant pb-3">
              <h3 className="font-headline text-2xl font-semibold text-on-surface">
                {editingId ? 'Edit Discount Campaign' : 'Create Discount Campaign'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Close discount form"
                className="w-8 h-8 rounded-full border border-outline-variant inline-flex items-center justify-center cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            {formError && (
              <div className="rounded bg-error-container text-on-error-container px-3 py-2 text-xs">
                {formError}
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <label className="flex flex-col gap-1 sm:col-span-2">
                  <span className="font-label text-xs font-bold uppercase text-on-surface-variant">
                    Campaign Title *
                  </span>
                  <input
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Winter Pashmina Showcase"
                    className="rounded bg-surface-container-low border border-outline-variant px-3 py-2 text-sm"
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <span className="font-label text-xs font-bold uppercase text-on-surface-variant">
                    Discount % *
                  </span>
                  <input
                    type="number"
                    min={1}
                    max={90}
                    required
                    value={percentage}
                    onChange={(e) => setPercentage(e.target.value)}
                    className="rounded bg-surface-container-low border border-outline-variant px-3 py-2 text-sm tabular-nums"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <label className="flex flex-col gap-1">
                  <span className="font-label text-xs font-bold uppercase text-on-surface-variant">
                    Promo Code *
                  </span>
                  <input
                    type="text"
                    required
                    value={code}
                    onChange={(e) => setCode(e.target.value.toUpperCase())}
                    className="rounded bg-surface-container-low border border-outline-variant px-3 py-2 text-sm uppercase"
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <span className="font-label text-xs font-bold uppercase text-on-surface-variant">
                    Start Date *
                  </span>
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="rounded bg-surface-container-low border border-outline-variant px-3 py-2 text-sm"
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <span className="font-label text-xs font-bold uppercase text-on-surface-variant">
                    Expiry Date *
                  </span>
                  <input
                    type="date"
                    value={expiryDate}
                    onChange={(e) => setExpiryDate(e.target.value)}
                    className="rounded bg-surface-container-low border border-outline-variant px-3 py-2 text-sm"
                  />
                </label>
              </div>

              <label className="flex flex-col gap-1">
                <span className="font-label text-xs font-bold uppercase text-on-surface-variant">
                  Promotional Banner Copy
                </span>
                <input
                  type="text"
                  value={bannerText}
                  onChange={(e) => setBannerText(e.target.value)}
                  className="rounded bg-surface-container-low border border-outline-variant px-3 py-2 text-sm"
                />
              </label>

              <div className="flex flex-col gap-2">
                <span className="font-label text-xs font-bold uppercase text-on-surface-variant">
                  Apply Discount to Products ({selectedProductIds.length} selected)
                </span>
                <div className="max-h-44 overflow-y-auto rounded border border-outline-variant bg-surface-container-low p-2.5 grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {rawProducts.map((p) => (
                    <label
                      key={p.id}
                      className="flex items-center gap-2 text-xs text-on-surface p-1.5 rounded hover:bg-surface-container-lowest cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={selectedProductIds.includes(p.id)}
                        onChange={() => toggleProduct(p.id)}
                        className="accent-primary"
                      />
                      <span className="truncate">{p.name}</span>
                    </label>
                  ))}
                </div>
              </div>

              <label className="inline-flex items-center gap-2 text-sm cursor-pointer">
                <input
                  type="checkbox"
                  checked={active}
                  onChange={(e) => setActive(e.target.checked)}
                  className="accent-primary"
                />
                <span>Campaign Active Immediately</span>
              </label>

              <div className="flex justify-end gap-2 pt-3 border-t border-outline-variant">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded border border-outline-variant font-label text-xs font-bold uppercase cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded bg-primary text-on-primary font-label text-xs font-bold uppercase cursor-pointer"
                >
                  Save Discount
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title="Delete Discount Campaign"
        description={`Remove "${pendingDelete?.title}"? Product prices will revert to base prices.`}
        confirmLabel="Delete Discount"
        onCancel={() => setPendingDelete(null)}
        onConfirm={() => {
          if (pendingDelete) {
            try {
              deleteDiscount(pendingDelete.id);
              setPendingDelete(null);
              showToast('Discount campaign removed.');
            } catch (err) {
              setPendingDelete(null);
              showToast(err instanceof Error ? err.message : 'Unable to delete discount.', true);
            }
          }
        }}
      />
    </div>
  );
}
