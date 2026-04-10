import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ReactNode } from 'react';

interface AdminGuardProps {
  children: ReactNode;
}

export const AdminGuard = ({ children }: AdminGuardProps) => {
  const navigate = useNavigate();
  
  useEffect(() => {
    const adminAuth = localStorage.getItem('adminAuth');
    
    if (!adminAuth) {
      navigate('/admin/login');
      return;
    }
    
    try {
      const auth = JSON.parse(adminAuth);
      // Check if session is still valid (24 hours)
      if (Date.now() - auth.timestamp > 24 * 60 * 60 * 1000) {
        localStorage.removeItem('adminAuth');
        navigate('/admin/login');
      }
    } catch {
      localStorage.removeItem('adminAuth');
      navigate('/admin/login');
    }
  }, [navigate]);
  
  return <>{children}</>;
};