import { FormEvent, useMemo, useState } from 'react';
import { Edit3, Eye, Search, Trash2, X } from 'lucide-react';
import { CustomerRecord, formatRs } from '../../data/catalog';
import { useStore } from '../../lib/storeContext';
import { ConfirmDialog } from '../../components/admin/ConfirmDialog';

export function AdminCustomersPage() {
  const { customers, orders, updateCustomer, deleteCustomer } = useStore();
  const [search, setSearch] = useState('');
  const [inspecting, setInspecting] = useState<CustomerRecord | null>(null);
  const [editing, setEditing] = useState<CustomerRecord | null>(null);
  const [pendingDelete, setPendingDelete] = useState<CustomerRecord | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const [editName, setEditName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editCity, setEditCity] = useState('');
  const [editAddress, setEditAddress] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return customers;
    return customers.filter((c) =>
      `${c.name} ${c.phone} ${c.email} ${c.city}`.toLowerCase().includes(q),
    );
  }, [customers, search]);

  const customerOrders = useMemo(() => {
    if (!inspecting) return [];
    const normPhone = inspecting.phone.replace(/\s+/g, '').toLowerCase();
    return orders.filter(
      (o) =>
        o.customer.phone.replace(/\s+/g, '').toLowerCase() === normPhone ||
        o.customer.name.toLowerCase() === inspecting.name.toLowerCase(),
    );
  }, [inspecting, orders]);

  const startEdit = (c: CustomerRecord) => {
    setEditing(c);
    setEditName(c.name);
    setEditPhone(c.phone);
    setEditEmail(c.email || '');
    setEditCity(c.city);
    setEditAddress(c.address);
  };

  const handleSaveEdit = (e: FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    updateCustomer(editing.id, {
      name: editName.trim(),
      phone: editPhone.trim(),
      email: editEmail.trim(),
      city: editCity.trim(),
      address: editAddress.trim(),
    });
    setToast(`Updated profile for ${editName.trim()}.`);
    window.setTimeout(() => setToast(null), 3000);
    setEditing(null);
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="bg-surface-container-lowest border border-outline-variant rounded-lg p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 min-w-[240px]">
          <Search
            className="h-4 w-4 text-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search customers by name, phone, email, or city..."
            className="w-full rounded bg-surface-container-low border border-outline-variant pl-9 pr-3 py-2 font-body text-sm text-on-surface focus:outline-none focus:border-primary"
          />
        </div>
        <span className="font-body text-xs text-on-surface-variant tabular-nums">
          {filtered.length} customer record(s)
        </span>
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
                <th className="py-3 px-4">Customer</th>
                <th className="py-3 px-4">Contact</th>
                <th className="py-3 px-4">City</th>
                <th className="py-3 px-4 text-right">Orders</th>
                <th className="py-3 px-4 text-right">Total Purchases</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant text-sm">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-on-surface-variant">
                    No customer records match your search.
                  </td>
                </tr>
              ) : (
                filtered.map((customer) => (
                  <tr key={customer.id} className="hover:bg-surface-container-low/60">
                    <td className="py-3 px-4">
                      <p className="font-title font-bold text-on-surface">{customer.name}</p>
                      <p className="font-body text-xs text-on-surface-variant truncate max-w-[220px]">
                        {customer.address}
                      </p>
                    </td>
                    <td className="py-3 px-4">
                      <p className="font-body text-xs text-on-surface">{customer.phone}</p>
                      {customer.email && (
                        <p className="font-body text-xs text-on-surface-variant">{customer.email}</p>
                      )}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap font-body text-xs">
                      {customer.city}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap tabular-nums">
                      {customer.orderCount}
                    </td>
                    <td className="py-3 px-4 text-right font-title font-bold text-primary whitespace-nowrap tabular-nums">
                      {formatRs(customer.totalSpent)}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setInspecting(customer)}
                          aria-label={`Inspect ${customer.name}`}
                          className="p-1.5 rounded border border-outline-variant text-on-surface-variant hover:text-primary hover:border-primary cursor-pointer"
                        >
                          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => startEdit(customer)}
                          aria-label={`Edit ${customer.name}`}
                          className="p-1.5 rounded border border-outline-variant text-on-surface-variant hover:text-primary hover:border-primary cursor-pointer"
                        >
                          <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setPendingDelete(customer)}
                          aria-label={`Delete ${customer.name}`}
                          className="p-1.5 rounded border border-outline-variant text-on-surface-variant hover:text-error hover:border-error cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Inspect Customer Order History Modal */}
      {inspecting && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-scrim/60"
          role="dialog"
          aria-modal="true"
          onClick={() => setInspecting(null)}
        >
          <div
            className="w-full max-w-lg bg-surface-container-lowest border border-outline-variant rounded-lg shadow-2xl p-6 flex flex-col gap-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-outline-variant pb-3">
              <div>
                <h3 className="font-headline text-2xl font-semibold text-on-surface">
                  {inspecting.name}
                </h3>
                <p className="font-body text-xs text-on-surface-variant">
                  {inspecting.phone} · {inspecting.city}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setInspecting(null)}
                aria-label="Close customer profile"
                className="w-8 h-8 rounded-full border border-outline-variant inline-flex items-center justify-center cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="flex flex-col gap-2 max-h-72 overflow-y-auto">
              <span className="font-label text-xs font-bold uppercase tracking-wider text-secondary">
                Order History ({customerOrders.length})
              </span>
              {customerOrders.length === 0 ? (
                <p className="text-xs text-on-surface-variant py-4">No orders matched to this record.</p>
              ) : (
                customerOrders.map((o) => (
                  <div
                    key={o.orderNumber}
                    className="rounded border border-outline-variant bg-surface-container-low p-3 flex items-center justify-between text-xs"
                  >
                    <div>
                      <p className="font-title font-bold text-on-surface">#{o.orderNumber}</p>
                      <p className="text-on-surface-variant">
                        {new Date(o.createdAt).toLocaleDateString()} · {o.status}
                      </p>
                    </div>
                    <span className="font-title font-bold text-primary tabular-nums">
                      {formatRs(o.total)}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Edit Customer Modal */}
      {editing && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-scrim/60"
          role="dialog"
          aria-modal="true"
          onClick={() => setEditing(null)}
        >
          <div
            className="w-full max-w-md bg-surface-container-lowest border border-outline-variant rounded-lg shadow-2xl p-6 flex flex-col gap-4"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="font-headline text-2xl font-semibold text-on-surface border-b border-outline-variant pb-3">
              Edit Customer Record
            </h3>
            <form onSubmit={handleSaveEdit} className="flex flex-col gap-3">
              <input
                type="text"
                required
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                placeholder="Customer Name"
                className="rounded bg-surface-container-low border border-outline-variant px-3 py-2 text-sm"
              />
              <input
                type="text"
                required
                value={editPhone}
                onChange={(e) => setEditPhone(e.target.value)}
                placeholder="Phone"
                className="rounded bg-surface-container-low border border-outline-variant px-3 py-2 text-sm"
              />
              <input
                type="email"
                value={editEmail}
                onChange={(e) => setEditEmail(e.target.value)}
                placeholder="Email"
                className="rounded bg-surface-container-low border border-outline-variant px-3 py-2 text-sm"
              />
              <input
                type="text"
                required
                value={editCity}
                onChange={(e) => setEditCity(e.target.value)}
                placeholder="City"
                className="rounded bg-surface-container-low border border-outline-variant px-3 py-2 text-sm"
              />
              <textarea
                rows={2}
                value={editAddress}
                onChange={(e) => setEditAddress(e.target.value)}
                placeholder="Address"
                className="rounded bg-surface-container-low border border-outline-variant px-3 py-2 text-sm"
              />
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  className="px-4 py-2 rounded border border-outline-variant font-label text-xs font-bold uppercase cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded bg-primary text-on-primary font-label text-xs font-bold uppercase cursor-pointer"
                >
                  Save
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title="Delete Customer Record"
        description={`Remove ${pendingDelete?.name} from the customer directory?`}
        confirmLabel="Delete Customer"
        onCancel={() => setPendingDelete(null)}
        onConfirm={() => {
          if (pendingDelete) {
            deleteCustomer(pendingDelete.id);
            setPendingDelete(null);
            setToast('Customer record removed.');
            window.setTimeout(() => setToast(null), 3000);
          }
        }}
      />
    </div>
  );
}
