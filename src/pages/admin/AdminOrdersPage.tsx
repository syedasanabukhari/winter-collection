import { FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import { Edit3, Eye, Search, X } from 'lucide-react';
import { OrderStatus, formatRs } from '../../data/catalog';
import { useStore } from '../../lib/storeContext';
import { ResilientImage } from '../../components/ResilientImage';

const ORDER_STATUSES: OrderStatus[] = ['Pending', 'Confirmed', 'Shipped', 'Delivered', 'Cancelled'];

export function AdminOrdersPage() {
  const { orders, updateOrderStatus, updateOrderDetails } = useStore();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | OrderStatus>('All');
  const [dateFilter, setDateFilter] = useState<'all' | '7d' | '30d'>('all');
  const [inspectingOrderNumber, setInspectingOrderNumber] = useState<string | null>(null);
  const [editingDelivery, setEditingDelivery] = useState(false);
  const [custName, setCustName] = useState('');
  const [custPhone, setCustPhone] = useState('');
  const [custEmail, setCustEmail] = useState('');
  const [custCity, setCustCity] = useState('');
  const [custAddress, setCustAddress] = useState('');
  const [deliveryError, setDeliveryError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ text: string; isError?: boolean } | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const inspecting = useMemo(
    () =>
      inspectingOrderNumber
        ? orders.find((o) => o.orderNumber === inspectingOrderNumber) ?? null
        : null,
    [orders, inspectingOrderNumber],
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

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const now = Date.now();
    return [...orders]
      .filter((order) => {
        if (statusFilter !== 'All' && order.status !== statusFilter) return false;
        if (dateFilter !== 'all') {
          const days = dateFilter === '7d' ? 7 : 30;
          const age = now - new Date(order.createdAt).getTime();
          if (age > days * 24 * 60 * 60 * 1000) return false;
        }
        if (q) {
          const hay = `${order.orderNumber} ${order.customer.name} ${order.customer.city} ${order.customer.phone}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [orders, search, statusFilter, dateFilter]);

  const handleStatusChange = (orderNumber: string, status: OrderStatus) => {
    try {
      updateOrderStatus(orderNumber, status);
      showToast(`Order #${orderNumber} marked as ${status}.`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to update order status.', true);
    }
  };

  const openInspectModal = (orderNumber: string) => {
    const target = orders.find((o) => o.orderNumber === orderNumber);
    if (!target) return;
    setInspectingOrderNumber(orderNumber);
    setEditingDelivery(false);
    setDeliveryError(null);
    setCustName(target.customer.name);
    setCustPhone(target.customer.phone);
    setCustEmail(target.customer.email || '');
    setCustCity(target.customer.city);
    setCustAddress(target.customer.address);
  };

  const startDeliveryEdit = () => {
    if (!inspecting) return;
    setCustName(inspecting.customer.name);
    setCustPhone(inspecting.customer.phone);
    setCustEmail(inspecting.customer.email || '');
    setCustCity(inspecting.customer.city);
    setCustAddress(inspecting.customer.address);
    setDeliveryError(null);
    setEditingDelivery(true);
  };

  const handleSaveDelivery = (e: FormEvent) => {
    e.preventDefault();
    if (!inspecting) return;

    const cleanName = custName.trim();
    const cleanPhone = custPhone.trim();
    const cleanEmail = custEmail.trim();
    const cleanCity = custCity.trim();
    const cleanAddress = custAddress.trim();

    if (!cleanName) {
      setDeliveryError('Customer name is required.');
      return;
    }
    if (!cleanPhone || cleanPhone.replace(/\D/g, '').length < 7) {
      setDeliveryError('Enter a valid contact phone number.');
      return;
    }
    if (cleanEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setDeliveryError('Enter a valid customer email address or leave it blank.');
      return;
    }
    if (!cleanCity || !cleanAddress) {
      setDeliveryError('Delivery city and address are required.');
      return;
    }

    try {
      updateOrderDetails(inspecting.orderNumber, {
        name: cleanName,
        phone: cleanPhone,
        city: cleanCity,
        address: cleanAddress,
        ...(cleanEmail ? { email: cleanEmail } : {}),
      });
      setEditingDelivery(false);
      setDeliveryError(null);
      showToast(`Delivery details updated for Order #${inspecting.orderNumber}.`);
    } catch (err) {
      setDeliveryError(err instanceof Error ? err.message : 'Unable to save delivery details.');
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="bg-surface-container-lowest border border-outline-variant rounded-lg p-4 flex flex-col gap-3">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <div className="relative md:col-span-2">
            <Search
              className="h-4 w-4 text-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search order #, customer name, phone, city..."
              className="w-full rounded bg-surface-container-low border border-outline-variant pl-9 pr-3 py-2 font-body text-sm text-on-surface focus:outline-none focus:border-primary"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'All' | OrderStatus)}
            aria-label="Filter by order status"
            className="rounded bg-surface-container-low border border-outline-variant px-3 py-2 font-body text-sm text-on-surface focus:outline-none focus:border-primary"
          >
            <option value="All">All Order Statuses</option>
            {ORDER_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          <select
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value as typeof dateFilter)}
            aria-label="Filter by date"
            className="rounded bg-surface-container-low border border-outline-variant px-3 py-2 font-body text-sm text-on-surface focus:outline-none focus:border-primary"
          >
            <option value="all">All Dates</option>
            <option value="7d">Last 7 Days</option>
            <option value="30d">Last 30 Days</option>
          </select>
        </div>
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

      <div className="bg-surface-container-lowest border border-outline-variant rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-outline-variant bg-surface-container-low font-label text-[11px] font-bold uppercase tracking-wider text-on-surface-variant">
                <th className="py-3 px-4">Order #</th>
                <th className="py-3 px-4">Customer</th>
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4">Items</th>
                <th className="py-3 px-4 text-right">Total</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Inspect</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant text-sm">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-on-surface-variant">
                    No matching orders found.
                  </td>
                </tr>
              ) : (
                filtered.map((order) => (
                  <tr key={order.orderNumber} className="hover:bg-surface-container-low/60">
                    <td className="py-3 px-4 font-title font-bold text-on-surface whitespace-nowrap">
                      #{order.orderNumber}
                    </td>
                    <td className="py-3 px-4">
                      <p className="font-title font-bold text-on-surface">{order.customer.name}</p>
                      <p className="font-body text-xs text-on-surface-variant">
                        {order.customer.city} · {order.customer.phone}
                      </p>
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap font-body text-xs text-on-surface-variant tabular-nums">
                      {new Date(order.createdAt).toLocaleDateString()}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap font-body text-xs tabular-nums">
                      {order.items.reduce((sum, i) => sum + i.qty, 0)} item(s)
                    </td>
                    <td className="py-3 px-4 text-right font-title font-bold text-primary whitespace-nowrap tabular-nums">
                      {formatRs(order.total)}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <select
                        value={order.status}
                        onChange={(e) =>
                          handleStatusChange(order.orderNumber, e.target.value as OrderStatus)
                        }
                        aria-label={`Status for order ${order.orderNumber}`}
                        className="rounded bg-surface-container-low border border-outline-variant px-2.5 py-1.5 font-label text-xs font-bold uppercase text-on-surface focus:outline-none focus:border-primary"
                      >
                        {ORDER_STATUSES.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => openInspectModal(order.orderNumber)}
                        aria-label={`View order ${order.orderNumber}`}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded border border-outline-variant text-xs font-label font-bold uppercase tracking-wider hover:border-primary hover:text-primary cursor-pointer"
                      >
                        <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Details</span>
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Order Detail Modal */}
      {inspecting && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-scrim/60"
          role="dialog"
          aria-modal="true"
          onClick={() => setInspectingOrderNumber(null)}
        >
          <div
            className="w-full max-w-xl max-h-[90vh] overflow-y-auto bg-surface-container-lowest border border-outline-variant rounded-lg shadow-2xl p-6 flex flex-col gap-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-outline-variant pb-3">
              <div>
                <span className="font-label text-[11px] font-bold uppercase tracking-widest text-secondary">
                  {inspecting.paymentMethod}
                </span>
                <h3 className="font-headline text-2xl font-semibold text-on-surface">
                  Order #{inspecting.orderNumber}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setInspectingOrderNumber(null)}
                aria-label="Close order details"
                className="w-8 h-8 rounded-full border border-outline-variant inline-flex items-center justify-center cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            {editingDelivery ? (
              <form
                onSubmit={handleSaveDelivery}
                noValidate
                className="bg-surface-container-low border border-outline-variant rounded p-4 flex flex-col gap-3 text-xs"
              >
                <div className="flex items-center justify-between">
                  <span className="font-label font-bold uppercase text-secondary">
                    Edit Customer &amp; Delivery Info
                  </span>
                </div>

                {deliveryError && (
                  <div className="rounded bg-error-container text-on-error-container px-3 py-2 text-xs">
                    {deliveryError}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <label className="flex flex-col gap-1">
                    <span className="font-label text-[11px] font-bold uppercase text-on-surface-variant">
                      Customer Name *
                    </span>
                    <input
                      type="text"
                      value={custName}
                      onChange={(e) => setCustName(e.target.value)}
                      className="rounded bg-surface-container-lowest border border-outline-variant px-2.5 py-1.5 text-sm"
                    />
                  </label>
                  <label className="flex flex-col gap-1">
                    <span className="font-label text-[11px] font-bold uppercase text-on-surface-variant">
                      Phone *
                    </span>
                    <input
                      type="text"
                      value={custPhone}
                      onChange={(e) => setCustPhone(e.target.value)}
                      className="rounded bg-surface-container-lowest border border-outline-variant px-2.5 py-1.5 text-sm"
                    />
                  </label>
                  <label className="flex flex-col gap-1">
                    <span className="font-label text-[11px] font-bold uppercase text-on-surface-variant">
                      Email
                    </span>
                    <input
                      type="email"
                      value={custEmail}
                      onChange={(e) => setCustEmail(e.target.value)}
                      className="rounded bg-surface-container-lowest border border-outline-variant px-2.5 py-1.5 text-sm"
                    />
                  </label>
                  <label className="flex flex-col gap-1">
                    <span className="font-label text-[11px] font-bold uppercase text-on-surface-variant">
                      City *
                    </span>
                    <input
                      type="text"
                      value={custCity}
                      onChange={(e) => setCustCity(e.target.value)}
                      className="rounded bg-surface-container-lowest border border-outline-variant px-2.5 py-1.5 text-sm"
                    />
                  </label>
                </div>

                <label className="flex flex-col gap-1">
                  <span className="font-label text-[11px] font-bold uppercase text-on-surface-variant">
                    Delivery Address *
                  </span>
                  <textarea
                    rows={2}
                    value={custAddress}
                    onChange={(e) => setCustAddress(e.target.value)}
                    className="rounded bg-surface-container-lowest border border-outline-variant px-2.5 py-1.5 text-sm"
                  />
                </label>

                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingDelivery(false);
                      setDeliveryError(null);
                    }}
                    className="px-3 py-1.5 rounded border border-outline-variant font-label text-[11px] font-bold uppercase cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-3.5 py-1.5 rounded bg-primary text-on-primary font-label text-[11px] font-bold uppercase cursor-pointer"
                  >
                    Save Details
                  </button>
                </div>
              </form>
            ) : (
              <div className="bg-surface-container-low border border-outline-variant rounded p-4 flex flex-col gap-3 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <span className="font-label font-bold uppercase text-secondary block">Customer</span>
                    <p className="font-title font-bold text-sm text-on-surface mt-0.5">
                      {inspecting.customer.name}
                    </p>
                    <p className="text-on-surface-variant">{inspecting.customer.phone}</p>
                    {inspecting.customer.email && (
                      <p className="text-on-surface-variant">{inspecting.customer.email}</p>
                    )}
                  </div>
                  <div>
                    <span className="font-label font-bold uppercase text-secondary block">
                      Delivery Address
                    </span>
                    <p className="text-on-surface mt-0.5">{inspecting.customer.address}</p>
                    <p className="text-on-surface-variant font-bold">{inspecting.customer.city}</p>
                  </div>
                </div>
                <div className="flex justify-end border-t border-outline-variant/60 pt-2">
                  <button
                    type="button"
                    onClick={startDeliveryEdit}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-outline-variant font-label text-[11px] font-bold uppercase text-on-surface-variant hover:text-primary hover:border-primary cursor-pointer"
                  >
                    <Edit3 className="h-3 w-3" aria-hidden="true" />
                    <span>Edit Delivery Info</span>
                  </button>
                </div>
              </div>
            )}

            <div className="flex flex-col gap-2">
              <span className="font-label text-xs font-bold uppercase tracking-wider text-secondary">
                Ordered Items
              </span>
              <div className="divide-y divide-outline-variant border border-outline-variant rounded">
                {inspecting.items.map((item, idx) => (
                  <div key={`${item.id}-${idx}`} className="p-3 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      {item.image && (
                        <div className="w-10 h-12 rounded overflow-hidden border border-outline-variant shrink-0">
                          <ResilientImage
                            src={item.image}
                            alt={item.name}
                            className="w-full h-full object-cover object-top"
                          />
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="font-title text-sm font-bold text-on-surface truncate">
                          {item.name}
                        </p>
                        <p className="font-body text-xs text-on-surface-variant">
                          Qty: {item.qty} {item.size ? `· ${item.size}` : ''}
                        </p>
                      </div>
                    </div>
                    <span className="font-title text-sm font-bold text-primary tabular-nums shrink-0">
                      {formatRs(item.price * item.qty)}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-outline-variant">
              <div className="flex items-center gap-2">
                <span className="font-label text-xs font-bold uppercase text-secondary">Status:</span>
                <select
                  value={inspecting.status}
                  onChange={(e) =>
                    handleStatusChange(inspecting.orderNumber, e.target.value as OrderStatus)
                  }
                  className="rounded bg-surface-container-low border border-outline-variant px-2.5 py-1.5 font-label text-xs font-bold uppercase"
                >
                  {ORDER_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>

              <div className="text-right tabular-nums">
                <span className="font-label text-xs uppercase text-on-surface-variant mr-2">
                  Total
                </span>
                <span className="font-headline text-2xl font-bold text-primary">
                  {formatRs(inspecting.total)}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
