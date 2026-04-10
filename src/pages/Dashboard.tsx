import { useEffect } from 'react';
import { Header } from '@/components/shared/Header';
import { BottomNavigation } from '@/components/shared/BottomNavigation';
import { WalletCard } from '@/components/dashboard/WalletCard';
import { RatesCard } from '@/components/dashboard/RatesCard';
import { RecentTransactions } from '@/components/dashboard/RecentTransactions';
import { AuthGuard } from '@/components/guards/AuthGuard';
import { useIsMobile } from '@/hooks/use-mobile';
import AOS from 'aos';
import 'aos/dist/aos.css';

const Dashboard = () => {
  const isMobile = useIsMobile();

  useEffect(() => {
    AOS.init({
      duration: 600,
      once: true,
      easing: 'ease-out',
    });
  }, []);
  
  return (
    <AuthGuard>
      <div className="min-h-screen bg-bg text-text">
        <Header />
        
        <main className={`relative z-0 container mx-auto px-4 py-8 ${isMobile ? 'pb-20' : ''}`}>
          <div className="space-y-6">
            {/* Wallet Summary with Tabs */}
            <div data-aos="fade-up">
              <WalletCard />
            </div>
            
            {/* Exchange Rates */}
            <div data-aos="fade-up" data-aos-delay="50">
              <RatesCard />
            </div>
            
            {/* Recent Transactions */}
            <div data-aos="fade-up" data-aos-delay="100">
              <RecentTransactions />
            </div>
          </div>
        </main>
        
        {/* Bottom Navigation for Mobile */}
        {isMobile && <BottomNavigation />}
      </div>
    </AuthGuard>
  );
};

export default Dashboard;