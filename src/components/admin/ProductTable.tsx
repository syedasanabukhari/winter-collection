import { useMemo, useState } from 'react';
import { Edit3, Eye, Search, Trash2 } from 'lucide-react';
import { CategoryItem, Product, formatRs } from '../../data/catalog';
import { ResilientImage } from '../ResilientImage';
import { ConfirmDialog } from './ConfirmDialog';

interface ProductTableProps {
  products: Product[];
  categories: CategoryItem[];
  title?: string;
  onEdit: (product: Product) => void;
  onView: (product: Product) => void;
  onDelete: (id: string) => void;
  onBulkDelete: (ids: string[]) => void;
}

export function ProductTable({
  products,
  categories,
  title = 'Catalog Inventory',
  onEdit,
  onView,
  onDelete,
  onBulkDelete,
}: ProductTableProps) {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [priceFilter, setPriceFilter] = useState<'all' | 'under5k' | '5kto25k' | 'over25k'>('all');
  const [availabilityFilter, setAvailabilityFilter] = useState<'all' | 'in_stock' | 'out_of_stock' | 'draft'>('all');
  const [sortBy, setSortBy] = useState<'latest' | 'price_asc' | 'price_desc' | 'name'>('latest');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
  const [pendingBulkDelete, setPendingBulkDelete] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products
      .filter((p) => {
        if (q) {
          const hay = `${p.name} ${p.category} ${p.color} ${p.material}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        if (categoryFilter !== 'all' && p.wardrobeGroup !== categoryFilter && p.category !== categoryFilter) {
          return false;
        }
        if (priceFilter === 'under5k' && p.price >= 5000) return false;
        if (priceFilter === '5kto25k' && (p.price < 5000 || p.price > 25000)) return false;
        if (priceFilter === 'over25k' && p.price <= 25000) return false;

        if (availabilityFilter === 'in_stock' && (p.stock <= 0 || p.status !== 'active')) return false;
        if (availabilityFilter === 'out_of_stock' && p.stock > 0 && p.status !== 'out_of_stock') return false;
        if (availabilityFilter === 'draft' && p.status !== 'draft') return false;

        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'price_asc') return a.price - b.price;
        if (sortBy === 'price_desc') return b.price - a.price;
        if (sortBy === 'name') return a.name.localeCompare(b.name);
        return new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime();
      });
  }, [products, search, categoryFilter, priceFilter, availabilityFilter, sortBy]);

  const allVisibleSelected =
    filtered.length > 0 && filtered.every((p) => selectedIds.includes(p.id));

  const toggleSelectAll = () => {
    if (allVisibleSelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filtered.map((p) => p.id));
    }
  };

  const toggleSelectOne = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  return (
    <div className="bg-surface-container-lowest border border-outline-variant rounded-lg overflow-hidden flex flex-col">
      {/* Table Controls Bar */}
      <div className="p-4 border-b border-outline-variant bg-surface-container-low flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <h2 className="font-headline text-xl font-semibold text-on-surface">{title}</h2>
            <span className="font-body text-xs text-on-surface-variant tabular-nums">
              · {filtered.length} shown
            </span>
          </div>

          {selectedIds.length > 0 && (
            <button
              type="button"
              onClick={() => setPendingBulkDelete(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded bg-error text-on-error font-label text-xs font-bold uppercase tracking-wider hover:opacity-90 cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Delete Selected ({selectedIds.length})</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
          <div className="relative lg:col-span-2">
            <Search
              className="h-4 w-4 text-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search title, fabric, color..."
              className="w-full rounded bg-surface-container-lowest border border-outline-variant pl-9 pr-3 py-2 font-body text-sm text-on-surface focus:outline-none focus:border-primary"
            />
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            aria-label="Filter by category"
            className="rounded bg-surface-container-lowest border border-outline-variant px-3 py-2 font-body text-sm text-on-surface focus:outline-none focus:border-primary"
          >
            <option value="all">All Categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.wardrobeGroup}>
                {c.name}
              </option>
            ))}
          </select>

          <select
            value={priceFilter}
            onChange={(e) => setPriceFilter(e.target.value as typeof priceFilter)}
            aria-label="Filter by price"
            className="rounded bg-surface-container-lowest border border-outline-variant px-3 py-2 font-body text-sm text-on-surface focus:outline-none focus:border-primary"
          >
            <option value="all">All Prices</option>
            <option value="under5k">Under Rs. 5,000</option>
            <option value="5kto25k">Rs. 5,000 – 25,000</option>
            <option value="over25k">Above Rs. 25,000</option>
          </select>

          <div className="grid grid-cols-2 gap-2">
            <select
              value={availabilityFilter}
              onChange={(e) => setAvailabilityFilter(e.target.value as typeof availabilityFilter)}
              aria-label="Filter by availability"
              className="rounded bg-surface-container-lowest border border-outline-variant px-2.5 py-2 font-body text-xs text-on-surface focus:outline-none focus:border-primary"
            >
              <option value="all">All Status</option>
              <option value="in_stock">In Stock</option>
              <option value="out_of_stock">Out of Stock</option>
              <option value="draft">Draft</option>
            </select>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
              aria-label="Sort products"
              className="rounded bg-surface-container-lowest border border-outline-variant px-2.5 py-2 font-body text-xs text-on-surface focus:outline-none focus:border-primary"
            >
              <option value="latest">Latest</option>
              <option value="price_asc">Price: Low</option>
              <option value="price_desc">Price: High</option>
              <option value="name">Name A–Z</option>
            </select>
          </div>
        </div>
      </div>

      {/* Data Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-outline-variant bg-surface-container-low/60 font-label text-[11px] font-bold uppercase tracking-wider text-on-surface-variant">
              <th className="py-3 px-4 w-10">
                <input
                  type="checkbox"
                  checked={allVisibleSelected}
                  onChange={toggleSelectAll}
                  aria-label="Select all visible products"
                  className="accent-primary cursor-pointer"
                />
              </th>
              <th className="py-3 px-3">Product</th>
              <th className="py-3 px-3">Category</th>
              <th className="py-3 px-3 text-right">Price</th>
              <th className="py-3 px-3 text-right">Stock</th>
              <th className="py-3 px-3">Status</th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-outline-variant text-sm">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-12 px-4 text-center text-on-surface-variant">
                  No products match your current search or filter criteria.
                </td>
              </tr>
            ) : (
              filtered.map((product) => {
                const isSelected = selectedIds.includes(product.id);
                return (
                  <tr
                    key={product.id}
                    className={`hover:bg-surface-container-low/70 transition-colors ${
                      isSelected ? 'bg-secondary-container/25' : ''
                    }`}
                  >
                    <td className="py-3 px-4">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => toggleSelectOne(product.id)}
                        aria-label={`Select ${product.name}`}
                        className="accent-primary cursor-pointer"
                      />
                    </td>
                    <td className="py-3 px-3">
                      <div className="flex items-center gap-3 min-w-[220px]">
                        <div className="w-11 h-14 rounded overflow-hidden border border-outline-variant bg-surface-container shrink-0">
                          <ResilientImage
                            src={product.image}
                            alt={product.name}
                            className="w-full h-full object-cover object-top"
                          />
                        </div>
                        <div className="min-w-0">
                          <p className="font-title font-bold text-on-surface truncate">
                            {product.name}
                          </p>
                          <p className="font-body text-xs text-on-surface-variant truncate">
                            {product.color} · {product.material}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap">
                      <span className="font-body text-xs text-on-surface">{product.category}</span>
                      {product.featured && (
                        <span className="block font-label text-[10px] font-bold uppercase text-secondary">
                          Featured
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-3 text-right whitespace-nowrap tabular-nums">
                      <span className="font-title font-bold text-primary block">
                        {formatRs(product.price)}
                      </span>
                      {product.originalPrice && (
                        <span className="font-body text-xs text-on-surface-variant line-through">
                          {formatRs(product.originalPrice)}
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-3 text-right whitespace-nowrap tabular-nums font-body">
                      {product.stock}
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap">
                      <span
                        className={`font-label text-[11px] font-bold uppercase ${
                          product.status === 'active' && product.stock > 0
                            ? 'text-tertiary'
                            : product.status === 'draft'
                              ? 'text-secondary'
                              : 'text-error'
                        }`}
                      >
                        {product.status === 'draft'
                          ? 'Draft'
                          : product.stock <= 0 || product.status === 'out_of_stock'
                            ? 'Out of Stock'
                            : 'Active'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onView(product)}
                          aria-label={`View ${product.name}`}
                          className="p-1.5 rounded border border-outline-variant text-on-surface-variant hover:text-primary hover:border-primary cursor-pointer"
                        >
                          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onEdit(product)}
                          aria-label={`Edit ${product.name}`}
                          className="p-1.5 rounded border border-outline-variant text-on-surface-variant hover:text-primary hover:border-primary cursor-pointer"
                        >
                          <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setPendingDeleteId(product.id)}
                          aria-label={`Delete ${product.name}`}
                          className="p-1.5 rounded border border-outline-variant text-on-surface-variant hover:text-error hover:border-error cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      <ConfirmDialog
        open={Boolean(pendingDeleteId)}
        title="Delete Product"
        description="Are you sure you want to remove this product? It will immediately disappear from the storefront and AI chatbot catalog."
        confirmLabel="Delete Product"
        onCancel={() => setPendingDeleteId(null)}
        onConfirm={() => {
          if (pendingDeleteId) {
            const targetId = pendingDeleteId;
            setPendingDeleteId(null);
            onDelete(targetId);
            setSelectedIds((prev) => prev.filter((id) => id !== targetId));
          }
        }}
      />

      <ConfirmDialog
        open={pendingBulkDelete}
        title={`Delete ${selectedIds.length} Selected Products`}
        description="These products will be permanently removed from your local catalog, storefront, and chatbot search."
        confirmLabel="Delete All Selected"
        onCancel={() => setPendingBulkDelete(false)}
        onConfirm={() => {
          const idsToRemove = selectedIds.filter((id) => products.some((p) => p.id === id));
          setPendingBulkDelete(false);
          if (idsToRemove.length > 0) {
            onBulkDelete(idsToRemove);
          }
          setSelectedIds([]);
        }}
      />
    </div>
  );
}
