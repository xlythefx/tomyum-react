import { type ReactNode, useCallback, useEffect, useState } from 'react';
import { useNavigate, useLocation, NavLink } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  BarChart3,
  FileText,
  LogOut,
  Menu,
  Settings,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { buildAdminSidebar } from '@/lib/adminSidebar';
import tomyumLogo from '@/assets/tomyum-logo.png';

const MOBILE_BREAKPOINT = 1024;

const MOBILE_TAB_NAV = [
  { to: '/admin/dashboard', label: 'Dashboard', icon: BarChart3 },
  { to: '/admin/transactions', label: 'Transactions', icon: FileText },
  { to: '/admin/settings', label: 'Settings', icon: Settings },
] as const;

export type AdminLayoutProps = {
  title: string;
  subtitle?: string;
  /** Right side of header (actions, filters, etc.) */
  headerRight?: ReactNode;
  children: ReactNode;
};

function isDesktop(): boolean {
  if (typeof window === 'undefined') return true;
  return window.matchMedia(`(min-width: ${MOBILE_BREAKPOINT}px)`).matches;
}

export function AdminLayout({ title, subtitle, headerRight, children }: AdminLayoutProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(isDesktop);

  const sidebarItems = buildAdminSidebar(location.pathname);

  useEffect(() => {
    if (!isDesktop()) setSidebarOpen(false);
  }, [location.pathname]);

  const handleLogout = () => {
    localStorage.removeItem('adminAuth');
    navigate('/admin/login');
  };

  const closeSidebarMobile = useCallback(() => {
    if (!isDesktop()) setSidebarOpen(false);
  }, []);

  const toggleSidebar = () => setSidebarOpen((o) => !o);

  const onNavItemClick = (path: string) => {
    navigate(path);
    closeSidebarMobile();
  };

  return (
    <div className="min-h-screen bg-bg flex">
      {/* Mobile overlay when sidebar open */}
      {sidebarOpen && (
        <button
          type="button"
          aria-label="Close menu"
          className="fixed inset-0 z-40 bg-black/60 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <motion.div
        initial={false}
        animate={{ x: sidebarOpen ? 0 : -300 }}
        transition={{ type: 'tween', duration: 0.2 }}
        className={cn(
          'fixed left-0 top-0 z-50 h-full w-64 border-r border-border/50 bg-surface',
          'lg:z-40',
        )}
      >
        <div className="flex h-full flex-col p-6">
          <div className="mb-8 flex items-center justify-between">
            <div className="flex min-w-0 items-center gap-3">
              <img src={tomyumLogo} alt="" className="h-8 w-8 shrink-0" />
              <span className="truncate text-xl font-bold text-text">TomYum Panel</span>
            </div>
            <Button
              variant="ghost"
              size="icon"
              className="shrink-0 lg:hidden"
              onClick={() => setSidebarOpen(false)}
              aria-label="Close sidebar"
            >
              <X className="h-5 w-5" />
            </Button>
          </div>

          <nav className="flex-1 space-y-2 overflow-y-auto">
            {sidebarItems.map((item) => (
              <Button
                key={item.path}
                variant={item.active ? 'secondary' : 'ghost'}
                className={cn(
                  'w-full justify-start',
                  item.active && 'bg-brand/10 text-brand',
                )}
                onClick={() => onNavItemClick(item.path)}
              >
                <item.icon className="mr-3 h-4 w-4" />
                {item.label}
              </Button>
            ))}
          </nav>

          <div className="pt-4">
            <Button variant="outline" className="w-full" onClick={handleLogout}>
              <LogOut className="mr-2 h-4 w-4" />
              Logout
            </Button>
          </div>
        </div>
      </motion.div>

      <div
        className={cn(
          'flex min-h-screen min-w-0 flex-1 flex-col',
          sidebarOpen && 'lg:ml-64',
        )}
      >
        <header className="border-b border-border/50 bg-surface px-4 py-4 pt-[max(1rem,env(safe-area-inset-top,0px))] sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex min-w-0 items-center gap-3 sm:gap-4">
              <Button
                variant="ghost"
                size="icon"
                className="shrink-0"
                onClick={toggleSidebar}
                aria-label={sidebarOpen ? 'Hide menu' : 'Show menu'}
              >
                <Menu className="h-5 w-5" />
              </Button>
              <div className="min-w-0">
                <h1 className="truncate text-xl font-bold text-text sm:text-2xl">{title}</h1>
                {subtitle ? (
                  <p className="truncate text-sm text-text-muted">{subtitle}</p>
                ) : null}
              </div>
            </div>
            {headerRight ? (
              <div className="flex w-full flex-wrap items-center justify-end gap-2 sm:w-auto">{headerRight}</div>
            ) : null}
          </div>
        </header>

        <div
          className={cn(
            'flex-1',
            'pb-[calc(5rem+env(safe-area-inset-bottom,0px))] lg:pb-0',
          )}
        >
          {children}
        </div>
      </div>

      {/* Mobile / PWA bottom navigation */}
      <nav
        className={cn(
          'fixed bottom-0 left-0 right-0 z-40 border-t border-border/50 bg-surface/95 backdrop-blur-md lg:hidden',
          'pb-[env(safe-area-inset-bottom,0px)]',
        )}
        aria-label="Admin quick navigation"
      >
        <div className="mx-auto flex max-w-lg items-stretch justify-around">
          {MOBILE_TAB_NAV.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              onClick={closeSidebarMobile}
              className={({ isActive }) =>
                cn(
                  'flex min-h-[3.25rem] flex-1 flex-col items-center justify-center gap-0.5 px-2 py-2 text-[10px] font-medium transition-colors sm:text-xs',
                  isActive
                    ? 'text-brand'
                    : 'text-text-muted hover:text-text',
                )
              }
            >
              <Icon className="h-5 w-5 shrink-0" aria-hidden />
              <span className="max-w-[5rem] truncate text-center leading-tight">{label}</span>
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  );
}
