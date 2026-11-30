import { useMemo, useState } from 'react';
import { Eye, Search, X } from 'lucide-react';
import { AdminOrder, OrderStatus, formatRs } from '../../data/catalog';
import { useStore } from '../../lib/storeContext';
import { ResilientImage } from '../../components/ResilientImage';

const ORDER_STATUSES: OrderStatus[] = ['Pending', 'Confirmed', 'Shipped', 'Delivered', 'Cancelled'];

export function AdminOrdersPage() {
  const { orders, updateOrderStatus } = useStore();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | OrderStatus>('All');
  const [dateFilter, setDateFilter] = useState<'all' | '7d' | '30d'>('all');
  const [inspecting, setInspecting] = useState<AdminOrder | null>(null);
  const [toast, setToast] = useState<string | null>(null);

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
    updateOrderStatus(orderNumber, status);
    if (inspecting?.orderNumber === orderNumber) {
      setInspecting((prev) => (prev ? { ...prev, status } : null));
    }
    setToast(`Order #${orderNumber} marked as ${status}.`);
    window.setTimeout(() => setToast(null), 3000);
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
          className="rounded bg-secondary-container text-on-secondary-container border border-outline-variant px-4 py-2.5 text-sm font-body"
        >
          {toast}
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
                        onClick={() => setInspecting(order)}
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
          onClick={() => setInspecting(null)}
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
                onClick={() => setInspecting(null)}
                aria-label="Close order details"
                className="w-8 h-8 rounded-full border border-outline-variant inline-flex items-center justify-center cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-surface-container-low border border-outline-variant rounded p-4 text-xs">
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
