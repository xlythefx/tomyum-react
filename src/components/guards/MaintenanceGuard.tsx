import { useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { fetchPublicSystemSettings } from '@/lib/publicSystemSettings';

interface MaintenanceGuardProps {
  children: React.ReactNode;
}

/**
 * Redirects the whole SPA to `/maintenance` when API reports maintenance_mode (system_settings).
 * Runs on load and whenever the route changes so logged-in users are covered, not only the login page.
 */
export const MaintenanceGuard = ({ children }: MaintenanceGuardProps) => {
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const check = async () => {
      try {
        if (location.pathname === '/maintenance' || location.pathname.startsWith('/admin')) {
          return;
        }

        const data = await fetchPublicSystemSettings();

        if (data.maintenance_mode && location.pathname !== '/maintenance') {
          navigate('/maintenance', { replace: true });
        }
      } catch (error) {
        console.error('Error checking maintenance mode:', error);
      }
    };

    void check();
  }, [navigate, location.pathname]);

  return <>{children}</>;
};
