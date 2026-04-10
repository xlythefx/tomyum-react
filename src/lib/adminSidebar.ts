import type { LucideIcon } from 'lucide-react';
import {
  Activity,
  BarChart3,
  FileText,
  Server,
  Settings,
  UserCog,
  Users,
} from 'lucide-react';

export type AdminSidebarItem = {
  icon: LucideIcon;
  label: string;
  path: string;
  active: boolean;
};

/**
 * Single source for admin panel nav. Super-admins (role `admin`) see Management.
 */
export function buildAdminSidebar(pathname: string): AdminSidebarItem[] {
  let isSuperAdmin = false;
  try {
    const raw = localStorage.getItem('adminAuth');
    if (raw) {
      const parsed = JSON.parse(raw) as { admin?: { role?: string } };
      isSuperAdmin = parsed.admin?.role === 'admin';
    }
  } catch {
    /* ignore */
  }

  const items: AdminSidebarItem[] = [
    { icon: BarChart3, label: 'Dashboard', path: '/admin/dashboard', active: pathname === '/admin/dashboard' },
    { icon: FileText, label: 'Transactions', path: '/admin/transactions', active: pathname === '/admin/transactions' },
    { icon: Users, label: 'Users', path: '/admin/users', active: pathname === '/admin/users' },
    { icon: Settings, label: 'Settings', path: '/admin/settings', active: pathname === '/admin/settings' },
  ];

  if (isSuperAdmin) {
    items.push({
      icon: UserCog,
      label: 'Management',
      path: '/admin/management',
      active: pathname === '/admin/management',
    });
  }

  items.push({
    icon: Activity,
    label: 'API Usage',
    path: '/admin/api-usage',
    active: pathname === '/admin/api-usage',
  });

  items.push({
    icon: Server,
    label: 'Sandbox5X',
    path: '/admin/sandbox5x',
    active: pathname === '/admin/sandbox5x',
  });

  return items;
}
