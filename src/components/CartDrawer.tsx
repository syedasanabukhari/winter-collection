import { FormEvent, useState } from 'react';
import { CheckCircle2, Minus, Plus, Send, Trash2, X } from 'lucide-react';
import { formatPKR } from '../data/catalog';
import { CartItem, useStore } from '../lib/storeContext';
import { ResilientImage } from './ResilientImage';

interface OrderConfirmation {
  orderNumber: string;
  status: string;
  total: number;
  customer: {
    name: string;
    phone: string;
    city: string;
    address: string;
  };
  items: CartItem[];
}

interface CartDrawerProps {
  open: boolean;
  items: CartItem[];
  onClose: () => void;
  onIncrement: (id: string, size?: string) => void;
  onDecrement: (id: string, size?: string) => void;
  onRemove: (id: string, size?: string) => void;
  onClearCart: () => void;
}

export function CartDrawer({
  open,
  items,
  onClose,
  onIncrement,
  onDecrement,
  onRemove,
  onClearCart,
}: CartDrawerProps) {
  const { activeStoreProducts, settings, recordCustomerOrder } = useStore();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('');
  const [address, setAddress] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmedOrder, setConfirmedOrder] = useState<OrderConfirmation | null>(null);

  if (!open) return null;

  const total = items.reduce((sum, item) => sum + item.price * item.qty, 0);
  const whatsappDigits = settings.whatsappNumber.replace(/\D/g, '') || '923001234567';

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (items.length === 0 || submitting) return;

    setSubmitting(true);
    setErrorMsg(null);

    try {
      const response = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customer: { name, phone, city, address },
          items: items.map((i) => ({ id: i.id, qty: i.qty, size: i.size })),
          catalogSnapshot: activeStoreProducts,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Could not confirm your order.');
      }

      const orderedItemsSnapshot = [...items];

      recordCustomerOrder({
        orderNumber: data.orderNumber,
        status: 'Pending',
        paymentMethod: data.paymentMethod || 'Cash on Delivery',
        total: data.total,
        items: orderedItemsSnapshot.map((i) => ({
          id: i.id,
          name: i.name,
          price: i.price,
          qty: i.qty,
          size: i.size,
          image: i.image,
        })),
        customer: {
          name: data.customer.name,
          phone: data.customer.phone,
          city: data.customer.city,
          address: data.customer.address,
        },
        createdAt: data.createdAt || new Date().toISOString(),
      });

      setConfirmedOrder({
        orderNumber: data.orderNumber,
        status: data.status,
        total: data.total,
        customer: data.customer,
        items: orderedItemsSnapshot,
      });
      onClearCart();
      setName('');
      setPhone('');
      setCity('');
      setAddress('');
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to place order right now.');
    } finally {
      setSubmitting(false);
    }
  };

  const whatsappHref = confirmedOrder
    ? `https://wa.me/${whatsappDigits}?text=` +
      encodeURIComponent(
        `Assalam-o-Alaikum ${settings.storeName}!\n\nOrder ${confirmedOrder.orderNumber} (${confirmedOrder.status}):\n` +
          confirmedOrder.items
            .map((i) => `• ${i.name} x${i.qty} — ${formatPKR(i.price * i.qty)}`)
            .join('\n') +
          `\n\nTotal: ${formatPKR(confirmedOrder.total)}\n\nCustomer: ${confirmedOrder.customer.name}\nPhone: ${confirmedOrder.customer.phone}\nCity: ${confirmedOrder.customer.city}\nAddress: ${confirmedOrder.customer.address}`,
      )
    : '#';

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label="Your Shopping Bag">
      <div className="fixed inset-0 bg-scrim/50" onClick={onClose} />
      <aside className="relative z-10 w-full max-w-md bg-surface-container-lowest h-full flex flex-col border-l border-outline-variant shadow-xl overflow-y-auto">
        <div className="p-6 border-b border-outline-variant flex items-center justify-between bg-surface-container-low">
          <div>
            <h2 className="font-headline text-[22px] leading-[28px] font-semibold text-on-surface">
              Your Shopping Bag
            </h2>
            <p className="font-body text-xs text-on-surface-variant">
              Cash on Delivery &amp; Instant WhatsApp Order
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close bag"
            className="w-9 h-9 inline-flex items-center justify-center rounded-full border border-outline-variant text-on-surface hover:border-primary cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="p-6 flex flex-col gap-4 flex-1">
          {confirmedOrder ? (
            <div className="bg-surface-container-low border border-outline-variant rounded p-5 flex flex-col gap-4">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="h-6 w-6 text-tertiary shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <span className="font-label text-[11px] font-bold uppercase tracking-wider text-tertiary">
                    Order Confirmed
                  </span>
                  <h3 className="font-headline text-xl font-semibold text-on-surface">
                    Order {confirmedOrder.orderNumber} — {confirmedOrder.status}
                  </h3>
                </div>
              </div>

              <div className="border-t border-outline-variant pt-3 flex flex-col gap-1.5 text-sm">
                {confirmedOrder.items.map((item) => (
                  <div key={`${item.id}-${item.size || 'std'}`} className="flex justify-between gap-2">
                    <span className="text-on-surface-variant">
                      {item.name} × {item.qty}
                    </span>
                    <span className="font-bold text-primary tabular-nums">
                      {formatPKR(item.price * item.qty)}
                    </span>
                  </div>
                ))}
                <div className="flex justify-between gap-2 pt-2 border-t border-outline-variant font-bold">
                  <span>Total (Cash on Delivery)</span>
                  <span className="text-primary tabular-nums">{formatPKR(confirmedOrder.total)}</span>
                </div>
              </div>

              <div className="text-xs text-on-surface-variant leading-relaxed">
                <p>
                  <strong className="text-on-surface">Delivering to:</strong>{' '}
                  {confirmedOrder.customer.name} · {confirmedOrder.customer.phone}
                </p>
                <p>
                  {confirmedOrder.customer.address}, {confirmedOrder.customer.city}
                </p>
              </div>

              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full inline-flex items-center justify-center gap-2 bg-primary text-on-primary py-3 px-4 rounded font-label text-xs font-bold uppercase tracking-wider hover:bg-primary-container transition-colors"
              >
                <Send className="h-4 w-4" aria-hidden="true" />
                <span>Send Receipt to WhatsApp Atelier</span>
              </a>

              <button
                type="button"
                onClick={() => setConfirmedOrder(null)}
                className="w-full py-2 font-label text-xs font-bold uppercase tracking-wider text-secondary hover:text-primary cursor-pointer"
              >
                Continue Shopping
              </button>
            </div>
          ) : items.length === 0 ? (
            <p className="font-body text-sm text-on-surface-variant py-8 text-center">
              Your shopping bag is currently empty.
            </p>
          ) : (
            items.map((item) => (
              <div
                key={`${item.id}-${item.size || 'std'}`}
                className="flex gap-4 border-b border-outline-variant pb-4"
              >
                <ResilientImage
                  src={item.image}
                  alt={item.name}
                  className="w-16 h-20 object-cover rounded border border-outline-variant shrink-0"
                />
                <div className="flex-1 flex flex-col justify-between">
                  <div className="flex justify-between gap-2">
                    <div>
                      <h4 className="font-title text-sm font-bold text-on-surface">{item.name}</h4>
                      {item.size && (
                        <span className="font-body text-xs text-on-surface-variant">{item.size}</span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => onRemove(item.id, item.size)}
                      aria-label={`Remove ${item.name}`}
                      className="text-on-surface-variant hover:text-error cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                  <div className="flex items-center justify-between mt-2">
                    <div className="inline-flex items-center border border-outline-variant rounded">
                      <button
                        type="button"
                        onClick={() => onDecrement(item.id, item.size)}
                        aria-label={`Decrease quantity for ${item.name}`}
                        className="px-2 py-1 text-on-surface hover:bg-surface-container cursor-pointer"
                      >
                        <Minus className="h-3 w-3" aria-hidden="true" />
                      </button>
                      <span className="px-2.5 font-label text-xs font-bold tabular-nums">
                        {item.qty}
                      </span>
                      <button
                        type="button"
                        onClick={() => onIncrement(item.id, item.size)}
                        aria-label={`Increase quantity for ${item.name}`}
                        className="px-2 py-1 text-on-surface hover:bg-surface-container cursor-pointer"
                      >
                        <Plus className="h-3 w-3" aria-hidden="true" />
                      </button>
                    </div>
                    <span className="font-title text-sm font-bold text-primary tabular-nums">
                      {formatPKR(item.price * item.qty)}
                    </span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {!confirmedOrder && (
          <div className="p-6 border-t border-outline-variant bg-surface-container-low flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <span className="font-body text-sm text-on-surface-variant">
                Total (Cash on Delivery)
              </span>
              <span className="font-title text-lg font-bold text-primary tabular-nums">
                {formatPKR(total)}
              </span>
            </div>

            {errorMsg && (
              <p className="text-xs text-error bg-error-container px-3 py-2 rounded">
                {errorMsg}
              </p>
            )}

            <form onSubmit={handleSubmit} className="flex flex-col gap-2.5">
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Full Name (e.g. Ayesha Khan)"
                className="w-full rounded bg-surface-container-lowest border border-outline-variant px-3 py-2 font-body text-sm text-on-surface placeholder:text-outline focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
              />
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Phone / WhatsApp (0300-1234567)"
                className="w-full rounded bg-surface-container-lowest border border-outline-variant px-3 py-2 font-body text-sm text-on-surface placeholder:text-outline focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="City (Lahore)"
                  className="w-full rounded bg-surface-container-lowest border border-outline-variant px-3 py-2 font-body text-sm text-on-surface placeholder:text-outline focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                />
                <div className="flex items-center gap-2 px-3 py-2 rounded bg-surface-container border border-outline-variant">
                  <input
                    type="radio"
                    checked
                    readOnly
                    aria-label="Cash on Delivery"
                    className="accent-primary"
                  />
                  <span className="font-label text-[11px] font-bold text-on-surface whitespace-nowrap">
                    Cash on Delivery
                  </span>
                </div>
              </div>
              <input
                type="text"
                required
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Complete Delivery Address"
                className="w-full rounded bg-surface-container-lowest border border-outline-variant px-3 py-2 font-body text-sm text-on-surface placeholder:text-outline focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
              />
              <button
                type="submit"
                disabled={items.length === 0 || submitting}
                className="w-full inline-flex items-center justify-center gap-2 bg-primary text-on-primary py-3.5 px-6 rounded font-label text-sm font-bold uppercase tracking-wider hover:bg-primary-container transition-colors disabled:opacity-50 cursor-pointer"
              >
                <Send className="h-4 w-4" aria-hidden="true" />
                <span>{submitting ? 'Confirming Order...' : 'Order via Cash on Delivery'}</span>
              </button>
            </form>
          </div>
        )}
      </aside>
    </div>
  );
}
