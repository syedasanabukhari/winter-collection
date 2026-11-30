import { useEffect, useMemo, useRef } from 'react';
import {
  CheckCircle2,
  Clock,
  FolderTree,
  Package,
  Percent,
  ShoppingBag,
  Sparkles,
  TrendingUp,
  Users,
} from 'lucide-react';
import { OrderStatus, formatRs } from '../../data/catalog';
import { useStore } from '../../lib/storeContext';
import { animateStaggerReveal } from '../../lib/gsapAnimations';
import { StatsCard } from '../../components/admin/StatsCard';
import { AdminRouteKey } from '../../components/admin/AdminSidebar';
import { ResilientImage } from '../../components/ResilientImage';

interface AdminDashboardPageProps {
  onNavigate: (route: AdminRouteKey) => void;
}

const STATUS_ORDER: OrderStatus[] = ['Pending', 'Confirmed', 'Shipped', 'Delivered', 'Cancelled'];

const STATUS_BAR_COLOR: Record<OrderStatus, string> = {
  Pending: '#77583C',
  Confirmed: '#8D6E63',
  Shipped: '#5D4037',
  Delivered: '#2E7D32',
  Cancelled: '#BA1A1A',
};

export function AdminDashboardPage({ onNavigate }: AdminDashboardPageProps) {
  const { products, categories, orders, customers, discounts } = useStore();
  const rootRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const ctx = animateStaggerReveal(rootRef.current, '.admin-stat-card', {
      y: 14,
      duration: 0.45,
      stagger: 0.04,
    });
    return () => ctx?.revert();
  }, []);

  const stats = useMemo(() => {
    const totalShawls = products.filter(
      (p) => p.wardrobeGroup === 'shawls' || p.category.toLowerCase().includes('shawl'),
    ).length;

    const validOrders = orders.filter((o) => o.status !== 'Cancelled');
    const totalRevenue = validOrders.reduce((sum, o) => sum + o.total, 0);
    const pendingOrders = orders.filter((o) => o.status === 'Pending').length;
    const deliveredOrders = orders.filter((o) => o.status === 'Delivered').length;
    const activeDiscounts = discounts.filter((d) => d.active).length;

    return {
      totalProducts: products.length,
      totalShawls,
      totalCategories: categories.length,
      totalOrders: orders.length,
      totalCustomers: customers.length,
      totalRevenue,
      pendingOrders,
      deliveredOrders,
      activeDiscounts,
    };
  }, [products, categories, orders, customers, discounts]);

  // Compute monthly revenue buckets from orders
  const monthlySeries = useMemo(() => {
    const buckets = new Map<string, { label: string; revenue: number; count: number; sortKey: number }>();

    for (const order of orders) {
      if (order.status === 'Cancelled') continue;
      const d = new Date(order.createdAt);
      const validDate = !Number.isNaN(d.getTime()) ? d : new Date();
      const key = `${validDate.getFullYear()}-${String(validDate.getMonth() + 1).padStart(2, '0')}`;
      const label = validDate.toLocaleDateString('en-US', { month: 'short', year: '2-digit' });
      const existing = buckets.get(key);
      if (existing) {
        existing.revenue += order.total;
        existing.count += 1;
      } else {
        buckets.set(key, {
          label,
          revenue: order.total,
          count: 1,
          sortKey: validDate.getFullYear() * 100 + validDate.getMonth(),
        });
      }
    }

    const list = Array.from(buckets.values()).sort((a, b) => a.sortKey - b.sortKey);
    const maxRevenue = Math.max(1, ...list.map((m) => m.revenue));
    return { list, maxRevenue };
  }, [orders]);

  // Compute order status distribution
  const statusDistribution = useMemo(() => {
    const total = Math.max(1, orders.length);
    return STATUS_ORDER.map((status) => {
      const count = orders.filter((o) => o.status === status).length;
      return {
        status,
        count,
        pct: Math.round((count / total) * 100),
      };
    });
  }, [orders]);

  // Compute best-selling products by order quantity + catalog reviews
  const bestSellingProducts = useMemo(() => {
    const qtyMap = new Map<string, number>();
    for (const order of orders) {
      if (order.status === 'Cancelled') continue;
      for (const item of order.items) {
        qtyMap.set(item.id, (qtyMap.get(item.id) || 0) + item.qty);
      }
    }

    return [...products]
      .map((p) => ({
        product: p,
        orderedQty: qtyMap.get(p.id) || 0,
      }))
      .sort((a, b) => {
        if (b.orderedQty !== a.orderedQty) return b.orderedQty - a.orderedQty;
        return b.product.reviews - a.product.reviews;
      })
      .slice(0, 5);
  }, [products, orders]);

  const recentOrders = useMemo(
    () =>
      [...orders]
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
        .slice(0, 6),
    [orders],
  );

  return (
    <div ref={rootRef} className="flex flex-col gap-6">
      {/* KPI Statistics Cards */}
      <section aria-label="Store metrics">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <StatsCard
            label="Total Revenue"
            value={formatRs(stats.totalRevenue)}
            helper="Excludes cancelled orders"
            icon={TrendingUp}
          />
          <StatsCard
            label="Total Orders"
            value={stats.totalOrders}
            helper={`${stats.pendingOrders} awaiting confirmation`}
            icon={ShoppingBag}
          />
          <StatsCard
            label="Total Products"
            value={stats.totalProducts}
            helper={`${stats.totalShawls} specialty shawls`}
            icon={Package}
          />
          <StatsCard
            label="Special Shawls"
            value={stats.totalShawls}
            helper="Pashmina, Kashmiri, Wool & Luxury"
            icon={Sparkles}
          />
          <StatsCard
            label="Active Categories"
            value={stats.totalCategories}
            helper="Storefront wardrobe sections"
            icon={FolderTree}
          />
          <StatsCard
            label="Total Customers"
            value={stats.totalCustomers}
            helper="Unique buyer profiles"
            icon={Users}
          />
          <StatsCard
            label="Pending Orders"
            value={stats.pendingOrders}
            helper="Needs atelier dispatch review"
            icon={Clock}
          />
          <StatsCard
            label="Delivered Orders"
            value={stats.deliveredOrders}
            helper="Completed winter deliveries"
            icon={CheckCircle2}
          />
          <StatsCard
            label="Active Discounts"
            value={stats.activeDiscounts}
            helper="Seasonal promotional campaigns"
            icon={Percent}
          />
        </div>
      </section>

      {/* Analytics Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Monthly Revenue SVG Bar Chart */}
        <section className="lg:col-span-7 bg-surface-container-lowest border border-outline-variant rounded-lg p-5 flex flex-col gap-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <span className="font-label text-[11px] font-bold uppercase tracking-widest text-secondary">
                Sales Analytics
              </span>
              <h2 className="font-headline text-xl font-semibold text-on-surface">
                Revenue by Month
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('orders')}
              className="font-label text-xs font-bold uppercase tracking-wider text-primary hover:underline cursor-pointer"
            >
              Inspect Orders
            </button>
          </div>

          {monthlySeries.list.length === 0 ? (
            <div className="h-52 flex items-center justify-center text-sm text-on-surface-variant">
              No non-cancelled orders recorded yet.
            </div>
          ) : (
            <div className="w-full overflow-x-auto">
              <svg
                viewBox={`0 0 ${Math.max(380, monthlySeries.list.length * 88)} 210`}
                className="w-full h-56"
                role="img"
                aria-label="Monthly Revenue Chart"
              >
                {/* Horizontal gridlines */}
                {[0.25, 0.5, 0.75, 1].map((ratio) => {
                  const y = 165 - ratio * 130;
                  return (
                    <line
                      key={ratio}
                      x1="12"
                      y1={y}
                      x2={Math.max(368, monthlySeries.list.length * 88 - 12)}
                      y2={y}
                      stroke="#D3C4B8"
                      strokeDasharray="3 3"
                      strokeWidth="1"
                    />
                  );
                })}

                {monthlySeries.list.map((bucket, idx) => {
                  const barWidth = 42;
                  const gap = 82;
                  const x = 32 + idx * gap;
                  const height = Math.max(10, Math.round((bucket.revenue / monthlySeries.maxRevenue) * 130));
                  const y = 165 - height;
                  return (
                    <g key={bucket.label}>
                      <rect
                        x={x}
                        y={y}
                        width={barWidth}
                        height={height}
                        rx="4"
                        fill="#3E2217"
                      />
                      <text
                        x={x + barWidth / 2}
                        y={y - 6}
                        textAnchor="middle"
                        fontSize="10"
                        fontWeight="700"
                        fill="#77583C"
                      >
                        {Math.round(bucket.revenue / 1000)}k
                      </text>
                      <text
                        x={x + barWidth / 2}
                        y={184}
                        textAnchor="middle"
                        fontSize="11"
                        fontWeight="600"
                        fill="#1F1B16"
                      >
                        {bucket.label}
                      </text>
                      <text
                        x={x + barWidth / 2}
                        y={199}
                        textAnchor="middle"
                        fontSize="9"
                        fill="#7A6E65"
                      >
                        {bucket.count} ord
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
          )}
        </section>

        {/* Order Status Breakdown */}
        <section className="lg:col-span-5 bg-surface-container-lowest border border-outline-variant rounded-lg p-5 flex flex-col gap-4">
          <div>
            <span className="font-label text-[11px] font-bold uppercase tracking-widest text-secondary">
              Fulfillment Pipeline
            </span>
            <h2 className="font-headline text-xl font-semibold text-on-surface">
              Order Status Breakdown
            </h2>
          </div>

          <div className="flex flex-col gap-3 flex-1 justify-center">
            {statusDistribution.map((row) => (
              <div key={row.status} className="flex flex-col gap-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-title font-bold text-on-surface">{row.status}</span>
                  <span className="font-body text-on-surface-variant tabular-nums">
                    {row.count} ({row.pct}%)
                  </span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-surface-container overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{
                      width: `${row.pct}%`,
                      backgroundColor: STATUS_BAR_COLOR[row.status],
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Best-Sellers & Recent Orders */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <section className="bg-surface-container-lowest border border-outline-variant rounded-lg p-5 flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <div>
              <span className="font-label text-[11px] font-bold uppercase tracking-widest text-secondary">
                Top Demand
              </span>
              <h2 className="font-headline text-xl font-semibold text-on-surface">
                Best-Selling Products
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('products')}
              className="font-label text-xs font-bold uppercase tracking-wider text-primary hover:underline cursor-pointer"
            >
              All Products
            </button>
          </div>

          <div className="divide-y divide-outline-variant">
            {bestSellingProducts.map(({ product, orderedQty }) => (
              <div key={product.id} className="py-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-12 rounded overflow-hidden border border-outline-variant bg-surface-container shrink-0">
                    <ResilientImage
                      src={product.image}
                      alt={product.name}
                      className="w-full h-full object-cover object-top"
                    />
                  </div>
                  <div className="min-w-0">
                    <p className="font-title text-sm font-bold text-on-surface truncate">
                      {product.name}
                    </p>
                    <p className="font-body text-xs text-on-surface-variant truncate">
                      {product.category} · Stock: {product.stock}
                    </p>
                  </div>
                </div>
                <div className="text-right shrink-0 tabular-nums">
                  <span className="font-title text-sm font-bold text-primary block">
                    {formatRs(product.price)}
                  </span>
                  <span className="font-body text-xs text-on-surface-variant">
                    {orderedQty > 0 ? `${orderedQty} sold` : `${product.reviews} reviews`}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="bg-surface-container-lowest border border-outline-variant rounded-lg p-5 flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <div>
              <span className="font-label text-[11px] font-bold uppercase tracking-widest text-secondary">
                Recent Activity
              </span>
              <h2 className="font-headline text-xl font-semibold text-on-surface">
                Latest Customer Orders
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('orders')}
              className="font-label text-xs font-bold uppercase tracking-wider text-primary hover:underline cursor-pointer"
            >
              Manage Orders
            </button>
          </div>

          <div className="divide-y divide-outline-variant">
            {recentOrders.map((order) => (
              <div key={order.orderNumber} className="py-3 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-title text-sm font-bold text-on-surface truncate">
                    #{order.orderNumber} · {order.customer.name}
                  </p>
                  <p className="font-body text-xs text-on-surface-variant truncate">
                    {order.customer.city} · {new Date(order.createdAt).toLocaleDateString()}
                  </p>
                </div>
                <div className="text-right shrink-0 tabular-nums">
                  <span className="font-title text-sm font-bold text-primary block">
                    {formatRs(order.total)}
                  </span>
                  <span className="font-label text-[10px] font-bold uppercase tracking-wider text-secondary">
                    {order.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
