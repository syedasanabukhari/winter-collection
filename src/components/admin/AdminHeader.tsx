import { ExternalLink, Menu } from 'lucide-react';
import { AdminSession } from '../../lib/auth';
import { AdminRouteKey } from './AdminSidebar';

interface AdminHeaderProps {
  activeRoute: AdminRouteKey;
  session: AdminSession;
  onOpenMobileSidebar: () => void;
  onVisitStorefront: () => void;
}

const ROUTE_LABELS: Record<AdminRouteKey, string> = {
  dashboard: 'Dashboard Overview',
  products: 'Product Management',
  shawls: 'Special Shawl Atelier',
  categories: 'Category Management',
  orders: 'Order Management',
  customers: 'Customer Directory',
  discounts: 'Discounts & Winter Offers',
  settings: 'Website Settings & Backup',
};

export function AdminHeader({
  activeRoute,
  session,
  onOpenMobileSidebar,
  onVisitStorefront,
}: AdminHeaderProps) {
  return (
    <header className="sticky top-0 z-30 h-16 bg-surface-container-lowest border-b border-outline-variant px-4 lg:px-8 flex items-center justify-between gap-4">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileSidebar}
          aria-label="Open admin menu"
          className="lg:hidden w-9 h-9 rounded border border-outline-variant inline-flex items-center justify-center text-on-surface hover:border-primary cursor-pointer"
        >
          <Menu className="h-4 w-4" aria-hidden="true" />
        </button>

        <div className="flex items-center gap-2 text-sm min-w-0">
          <span className="font-body text-on-surface-variant hidden sm:inline">Admin</span>
          <span className="text-outline-variant hidden sm:inline">/</span>
          <h1 className="font-headline text-xl font-semibold text-on-surface truncate">
            {ROUTE_LABELS[activeRoute]}
          </h1>
        </div>
      </div>

      <div className="flex items-center gap-3 shrink-0">
        <span className="hidden md:inline font-body text-xs text-on-surface-variant">
          {session.role} · {session.email}
        </span>
        <button
          type="button"
          onClick={onVisitStorefront}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded border border-outline-variant bg-surface-container-low text-on-surface font-label text-xs font-bold uppercase tracking-wider hover:border-primary hover:text-primary transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <span>View Storefront</span>
          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
    </header>
  );
}
