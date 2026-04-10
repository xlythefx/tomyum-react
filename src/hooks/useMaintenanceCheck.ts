import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { fetchPublicSystemSettings, type PublicSystemSettings } from '@/lib/publicSystemSettings';

export const useMaintenanceCheck = () => {
  const [isMaintenanceMode, setIsMaintenanceMode] = useState<boolean>(false);
  const [maintenanceData, setMaintenanceData] = useState<PublicSystemSettings | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const navigate = useNavigate();

  useEffect(() => {
    const checkMaintenanceMode = async () => {
      try {
        setIsLoading(true);
        const data = await fetchPublicSystemSettings();
        setMaintenanceData(data);
        setIsMaintenanceMode(data.maintenance_mode);

        if (data.maintenance_mode) {
          navigate('/maintenance');
        }
      } catch (error) {
        console.error('Error checking maintenance mode:', error);
        setIsMaintenanceMode(false);
      } finally {
        setIsLoading(false);
      }
    };

    void checkMaintenanceMode();
  }, [navigate]);

  return {
    isMaintenanceMode,
    maintenanceData,
    isLoading,
  };
};
