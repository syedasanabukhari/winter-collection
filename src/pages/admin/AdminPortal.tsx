import { useEffect, useState } from 'react';
import { useStore } from '../../lib/storeContext';
import { AdminSidebar, AdminRouteKey } from '../../components/admin/AdminSidebar';
import { AdminHeader } from '../../components/admin/AdminHeader';
import { AdminLoginPage } from './AdminLoginPage';
import { AdminDashboardPage } from './AdminDashboardPage';
import { AdminProductsPage } from './AdminProductsPage';
import { AdminShawlsPage } from './AdminShawlsPage';
import { AdminCategoriesPage } from './AdminCategoriesPage';
import { AdminOrdersPage } from './AdminOrdersPage';
import { AdminCustomersPage } from './AdminCustomersPage';
import { AdminDiscountsPage } from './AdminDiscountsPage';
import { AdminSettingsPage } from './AdminSettingsPage';

interface AdminPortalProps {
  pathname: string;
  onNavigatePath: (path: string) => void;
}

function parseAdminSubRoute(pathname: string): AdminRouteKey | 'login' | 'root' {
  const clean = pathname.replace(/\/+$/, '');
  if (clean === '/admin') return 'root';
  if (clean === '/admin/login') return 'login';
  if (clean === '/admin/products') return 'products';
  if (clean === '/admin/shawls') return 'shawls';
  if (clean === '/admin/categories') return 'categories';
  if (clean === '/admin/orders') return 'orders';
  if (clean === '/admin/customers') return 'customers';
  if (clean === '/admin/discounts') return 'discounts';
  if (clean === '/admin/settings') return 'settings';
  return 'dashboard';
}

export function AdminPortal({ pathname, onNavigatePath }: AdminPortalProps) {
  const { adminSession, settings, signOutAdmin } = useStore();
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const parsedRoute = parseAdminSubRoute(pathname);

  // Route guard: redirect unauthenticated requests to /admin/login; redirect /admin or /admin/login when logged in
  useEffect(() => {
    if (!adminSession && parsedRoute !== 'login') {
      onNavigatePath('/admin/login');
    } else if (adminSession && (parsedRoute === 'login' || parsedRoute === 'root')) {
      onNavigatePath('/admin/dashboard');
    }
  }, [adminSession, parsedRoute, onNavigatePath]);

  if (!adminSession) {
    return (
      <AdminLoginPage
        onLoginSuccess={() => onNavigatePath('/admin/dashboard')}
        onBackToStorefront={() => onNavigatePath('/')}
      />
    );
  }

  const activeRoute: AdminRouteKey =
    parsedRoute === 'login' || parsedRoute === 'root' ? 'dashboard' : parsedRoute;

  const handleNavigateRoute = (route: AdminRouteKey) => {
    onNavigatePath(`/admin/${route}`);
  };

  const handleLogout = () => {
    signOutAdmin();
    onNavigatePath('/admin/login');
  };

  return (
    <div className="min-h-screen flex bg-surface text-on-surface">
      <AdminSidebar
        activeRoute={activeRoute}
        storeName={settings.storeName}
        session={adminSession}
        mobileOpen={mobileSidebarOpen}
        onCloseMobile={() => setMobileSidebarOpen(false)}
        onNavigate={handleNavigateRoute}
        onLogout={handleLogout}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        <AdminHeader
          activeRoute={activeRoute}
          session={adminSession}
          onOpenMobileSidebar={() => setMobileSidebarOpen(true)}
          onVisitStorefront={() => onNavigatePath('/')}
        />

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {activeRoute === 'dashboard' && (
            <AdminDashboardPage onNavigate={handleNavigateRoute} />
          )}
          {activeRoute === 'products' && <AdminProductsPage />}
          {activeRoute === 'shawls' && <AdminShawlsPage />}
          {activeRoute === 'categories' && <AdminCategoriesPage />}
          {activeRoute === 'orders' && <AdminOrdersPage />}
          {activeRoute === 'customers' && <AdminCustomersPage />}
          {activeRoute === 'discounts' && <AdminDiscountsPage />}
          {activeRoute === 'settings' && <AdminSettingsPage />}
        </main>
      </div>
    </div>
  );
}
