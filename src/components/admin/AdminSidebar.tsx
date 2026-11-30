import {
  FolderTree,
  LayoutDashboard,
  LogOut,
  Package,
  Percent,
  Settings,
  ShoppingBag,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import { AdminSession } from '../../lib/auth';

export type AdminRouteKey =
  | 'dashboard'
  | 'products'
  | 'shawls'
  | 'categories'
  | 'orders'
  | 'customers'
  | 'discounts'
  | 'settings';

interface AdminSidebarProps {
  activeRoute: AdminRouteKey;
  storeName: string;
  session: AdminSession;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onNavigate: (route: AdminRouteKey) => void;
  onLogout: () => void;
}

const NAV_ITEMS: Array<{ key: AdminRouteKey; label: string; icon: typeof LayoutDashboard }> = [
  { key: 'dashboard', label: 'Overview', icon: LayoutDashboard },
  { key: 'products', label: 'Products', icon: Package },
  { key: 'shawls', label: 'Shawl Atelier', icon: Sparkles },
  { key: 'categories', label: 'Categories', icon: FolderTree },
  { key: 'orders', label: 'Orders', icon: ShoppingBag },
  { key: 'customers', label: 'Customers', icon: Users },
  { key: 'discounts', label: 'Discounts', icon: Percent },
  { key: 'settings', label: 'Settings & Backup', icon: Settings },
];

export function AdminSidebar({
  activeRoute,
  storeName,
  session,
  mobileOpen,
  onCloseMobile,
  onNavigate,
  onLogout,
}: AdminSidebarProps) {
  const sidebarContent = (
    <div className="flex flex-col h-full bg-primary text-on-primary">
      <div className="h-16 px-5 border-b border-primary-container flex items-center justify-between gap-3">
        <div className="min-w-0">
          <span className="font-headline text-2xl font-semibold text-on-primary block truncate">
            {storeName}
          </span>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close admin navigation"
          className="lg:hidden w-8 h-8 rounded-full hover:bg-primary-container inline-flex items-center justify-center text-on-primary cursor-pointer"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      <nav aria-label="Admin Navigation" className="flex-1 p-3 flex flex-col gap-1 overflow-y-auto">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeRoute === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => {
                onNavigate(item.key);
                onCloseMobile();
              }}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded font-label text-xs font-bold uppercase tracking-wider transition-colors whitespace-nowrap cursor-pointer ${
                isActive
                  ? 'bg-secondary-container text-on-secondary-container'
                  : 'text-on-primary-container hover:bg-primary-container hover:text-on-primary'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Admin Profile Section */}
      <div className="p-4 border-t border-primary-container flex flex-col gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-full bg-secondary-container text-on-secondary-container font-headline text-base font-bold inline-flex items-center justify-center shrink-0">
            {session.name.charAt(0).toUpperCase()}
          </div>
          <div className="min-w-0">
            <p className="font-title text-xs font-bold text-on-primary truncate">
              {session.name}
            </p>
            <p className="font-body text-[11px] text-on-primary-container truncate">
              {session.email}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onLogout}
          className="w-full inline-flex items-center justify-center gap-2 py-2 px-3 rounded border border-on-primary/25 text-on-primary font-label text-xs font-bold uppercase tracking-wider hover:bg-primary-container transition-colors cursor-pointer"
        >
          <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Fixed Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 border-r border-primary-container">
        <div className="sticky top-0 h-screen">{sidebarContent}</div>
      </aside>

      {/* Mobile Drawer Sidebar */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-scrim/55" onClick={onCloseMobile} />
          <aside className="relative z-10 w-64 h-full shadow-2xl">{sidebarContent}</aside>
        </div>
      )}
    </>
  );
}
