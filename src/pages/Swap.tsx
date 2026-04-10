import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { SwapForm } from '@/components/swap/SwapForm';
import { motion } from 'framer-motion';
import { AuthGuard } from '@/components/guards/AuthGuard';
import { BottomNavigation } from '@/components/shared/BottomNavigation';
import { useIsMobile } from '@/hooks/use-mobile';

const Swap = () => {
  const navigate = useNavigate();
  const isMobile = useIsMobile();
  const [showTestnetModal, setShowTestnetModal] = useState(false);
  
  // Show testnet modal on component load
  useEffect(() => {
    const hasSeenSwapTestnetWarning = localStorage.getItem('hasSeenSwapTestnetWarning');
    if (!hasSeenSwapTestnetWarning) {
      setShowTestnetModal(true);
    }
  }, []);

  const handleTestnetConfirm = () => {
    localStorage.setItem('hasSeenSwapTestnetWarning', 'true');
    setShowTestnetModal(false);
  };
  
  return (
    <AuthGuard>
      <div className="min-h-screen bg-bg">
      {/* Testnet Modal */}
      <Dialog open={showTestnetModal} onOpenChange={setShowTestnetModal}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-center">⚠️ Swap Feature - Testnet Environment</DialogTitle>
            <DialogDescription className="text-center">
              This swap feature is <strong>not working yet</strong> and is for <strong>Test Purposes Only</strong>.
              <br /><br />
              The swap functionality is currently under development. You can explore the interface and select tokens, but no actual swaps will be executed.
              <br /><br />
              This is a testnet environment for development and testing purposes only.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="flex-col gap-2">
            <Button onClick={handleTestnetConfirm} className="w-full bg-brand hover:bg-brand-hover">
              I Understand - Continue
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Header */}
      <header className="sticky top-0 z-10 bg-surface/80 backdrop-blur-lg border-b border-border pt-[env(safe-area-inset-top,0px)]">
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: "easeOut" }}
          className="container mx-auto px-4 py-4 flex items-center justify-between"
        >
          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => navigate('/dashboard')}
            >
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <div>
              <h1 className="text-xl font-bold">Swap</h1>
              <p className="text-text-muted text-xs">Exchange your tokens instantly</p>
            </div>
          </div>
        </motion.div>
      </header>
      
      <main className="container mx-auto px-4 py-8">
        {/* Hero Section */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.1, ease: "easeOut" }}
          className="text-center mb-8"
        >
          <h1 className="text-4xl font-bold mb-2">Just A Click Away</h1>
          <p className="text-text-muted">Deposit - Swap Assets - Spend THB</p>
        </motion.div>
        
        {/* Swap Card with Glow */}
        <div className="relative max-w-md mx-auto">
          {/* Background Glow */}
          <div className="absolute inset-0 bg-gradient-glow opacity-30 blur-3xl" />
          
          {/* Swap Form */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, delay: 0.2, ease: "easeOut" }}
            className="relative z-10"
          >
            <SwapForm />
          </motion.div>
        </div>
      </main>
      
      {/* Bottom Navigation for Mobile */}
      {isMobile && <BottomNavigation />}
    </div>
    </AuthGuard>
  );
};

export default Swap;